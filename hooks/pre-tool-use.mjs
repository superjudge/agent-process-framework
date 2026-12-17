#!/usr/bin/env node
/**
 * Antigravity PreToolUse hook for popperpowers (CR-0006 Contract §5).
 * Guards main/master commits in branch/worktree modes and destructive git ops
 * in any marked repository, emitting "decision": "force_ask" (never "deny").
 */

import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { detectWorkspace } from "./lib/workspace.mjs";

const GLOBAL_VALUE_FLAGS = new Set([
  "-C",
  "-c",
  "--git-dir",
  "--work-tree",
  "--namespace",
  "--super-prefix",
  "--config-env",
  "--exec-path",
]);

const GLOBAL_ZERO_FLAGS = new Set([
  "-p",
  "--paginate",
  "-P",
  "--no-pager",
  "--no-replace-objects",
  "--bare",
  "--literal-pathspecs",
  "--glob-pathspecs",
  "--noglob-pathspecs",
  "--icase-pathspecs",
  "--no-optional-locks",
  "--no-advice",
]);

const SUBCOMMAND_VALUE_FLAGS = {
  commit: new Set([
    "-m",
    "--message",
    "-F",
    "--file",
    "-C",
    "--reuse-message",
    "-c",
    "--reedit-message",
    "--fixup",
    "--squash",
    "--author",
    "--date",
    "--cleanup",
    "--pathspec-from-file",
    "-t",
    "--template",
    "-S",
    "--gpg-sign",
    "--trailer",
  ]),
  push: new Set(["-o", "--push-option", "--receive-pack", "--exec", "--repo"]),
  clean: new Set(["-e", "--exclude"]),
};

function findClosingParen(str, startIdx) {
  let depth = 1;
  let inSingle = false;
  let inDouble = false;
  let escape = false;
  for (let i = startIdx; i < str.length; i++) {
    const ch = str[i];
    if (escape) {
      escape = false;
      continue;
    }
    if (inSingle) {
      if (ch === "'") inSingle = false;
      continue;
    }
    if (ch === "\\") {
      escape = true;
      continue;
    }
    if (inDouble) {
      if (ch === '"') inDouble = false;
      continue;
    }
    if (ch === "'") {
      inSingle = true;
    } else if (ch === '"') {
      inDouble = true;
    } else if (ch === "(") {
      depth++;
    } else if (ch === ")") {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function findClosingBacktick(str, startIdx) {
  let escape = false;
  for (let i = startIdx; i < str.length; i++) {
    const ch = str[i];
    if (escape) {
      escape = false;
      continue;
    }
    if (ch === "\\") {
      escape = true;
      continue;
    }
    if (ch === "`") return i;
  }
  return -1;
}

function splitShellSegments(commandLine) {
  const segments = [];
  const nestedSnippets = [];
  let tokens = [];
  let curText = "";
  let curHasContent = false;
  let curQuoted = false;

  let inSingle = false;
  let inDouble = false;
  let escape = false;

  function flushToken() {
    if (curHasContent) {
      tokens.push({ text: curText, quoted: curQuoted });
      curText = "";
      curHasContent = false;
      curQuoted = false;
    }
  }

  function flushSegment() {
    flushToken();
    if (tokens.length > 0) {
      segments.push(tokens);
      tokens = [];
    }
  }

  for (let i = 0; i < commandLine.length; i++) {
    const ch = commandLine[i];

    if (escape) {
      curText += ch;
      curHasContent = true;
      escape = false;
      continue;
    }

    if (inSingle) {
      if (ch === "'") {
        inSingle = false;
      } else {
        curText += ch;
      }
      curHasContent = true;
      continue;
    }

    if (ch === "\\") {
      escape = true;
      curHasContent = true;
      continue;
    }

    if (!inDouble && ch === "#" && !curHasContent) {
      while (i < commandLine.length && commandLine[i] !== "\n") {
        i++;
      }
      flushSegment();
      continue;
    }

    if (ch === "$" && commandLine[i + 1] === "(") {
      const end = findClosingParen(commandLine, i + 2);
      if (end !== -1) {
        nestedSnippets.push(commandLine.slice(i + 2, end));
        curText += "$()";
        curHasContent = true;
        i = end;
        continue;
      }
    }

    if (ch === "`") {
      const end = findClosingBacktick(commandLine, i + 1);
      if (end !== -1) {
        nestedSnippets.push(commandLine.slice(i + 1, end));
        curText += "``";
        curHasContent = true;
        i = end;
        continue;
      }
    }

    if (inDouble) {
      if (ch === '"') {
        inDouble = false;
      } else {
        curText += ch;
      }
      curHasContent = true;
      continue;
    }

    if (ch === "'") {
      inSingle = true;
      curHasContent = true;
      curQuoted = true;
      continue;
    }
    if (ch === '"') {
      inDouble = true;
      curHasContent = true;
      curQuoted = true;
      continue;
    }

    if (ch === " " || ch === "\t") {
      flushToken();
      continue;
    }

    if (ch === ";" || ch === "\n" || ch === "(" || ch === ")") {
      flushSegment();
      continue;
    }

    if ((ch === "{" || ch === "}") && !curHasContent) {
      flushSegment();
      continue;
    }

    if (ch === "&" && commandLine[i + 1] === "&") {
      flushSegment();
      i++;
      continue;
    }
    if (ch === "|") {
      if (commandLine[i + 1] === "|") {
        flushSegment();
        i++;
      } else {
        flushSegment();
      }
      continue;
    }

    curText += ch;
    curHasContent = true;
  }

  flushSegment();
  return { segments, nestedSnippets };
}

function parseGitSegment(tokens, baseDir) {
  let idx = 0;
  while (
    idx < tokens.length &&
    !tokens[idx].quoted &&
    /^[A-Za-z_][A-Za-z0-9_]*=/.test(tokens[idx].text)
  ) {
    idx++;
  }
  if (idx >= tokens.length) return null;
  if (path.basename(tokens[idx].text) !== "git") return null;
  idx++;

  let gitCArg = null;
  let subcommand = null;

  while (idx < tokens.length) {
    const t = tokens[idx].text;
    if (t === "--") {
      idx++;
      break;
    }
    if (!t.startsWith("-") || t === "-") {
      subcommand = t;
      idx++;
      break;
    }

    if (GLOBAL_ZERO_FLAGS.has(t)) {
      idx++;
      continue;
    }

    if (GLOBAL_VALUE_FLAGS.has(t)) {
      const next = tokens[idx + 1]?.text ?? null;
      if (t === "-C" && next !== null) {
        gitCArg = path.resolve(gitCArg ?? baseDir ?? process.cwd(), next);
      }
      idx += next !== null ? 2 : 1;
      continue;
    }

    const eqIdx = t.indexOf("=");
    if (eqIdx !== -1 && GLOBAL_VALUE_FLAGS.has(t.slice(0, eqIdx))) {
      if (t.slice(0, eqIdx) === "-C") {
        gitCArg = path.resolve(
          gitCArg ?? baseDir ?? process.cwd(),
          t.slice(eqIdx + 1),
        );
      }
      idx++;
      continue;
    }

    if (t.startsWith("-C") && t.length > 2) {
      gitCArg = path.resolve(gitCArg ?? baseDir ?? process.cwd(), t.slice(2));
      idx++;
      continue;
    }
    if (t.startsWith("-c") && t.length > 2) {
      idx++;
      continue;
    }

    idx++;
  }

  const valueFlags = SUBCOMMAND_VALUE_FLAGS[subcommand] ?? new Set();
  const flags = new Set();
  const positionals = [];
  let endOfOptions = false;

  while (idx < tokens.length) {
    const t = tokens[idx].text;
    if (endOfOptions) {
      positionals.push(t);
      idx++;
      continue;
    }
    if (t === "--") {
      endOfOptions = true;
      idx++;
      continue;
    }
    if (!t.startsWith("-") || t === "-") {
      positionals.push(t);
      idx++;
      continue;
    }

    if (t.startsWith("--")) {
      const eqIdx = t.indexOf("=");
      const flagName = eqIdx === -1 ? t : t.slice(0, eqIdx);
      flags.add(flagName);
      if (eqIdx === -1 && valueFlags.has(flagName) && idx + 1 < tokens.length) {
        idx += 2;
      } else {
        idx++;
      }
      continue;
    }

    // Short flag or short-flag cluster (e.g. -fu, -nf, -m"val", -am "msg")
    let consumedNext = false;
    for (let j = 1; j < t.length; j++) {
      const sf = `-${t[j]}`;
      flags.add(sf);
      if (valueFlags.has(sf)) {
        if (j === t.length - 1 && idx + 1 < tokens.length) {
          consumedNext = true;
        }
        break; // remaining chars (if any) are the attached option value
      }
    }
    idx += consumedNext ? 2 : 1;
  }

  let isDryRun = false;
  if (subcommand === "commit") {
    isDryRun = flags.has("--dry-run");
  } else if (subcommand === "push" || subcommand === "clean") {
    isDryRun = flags.has("--dry-run") || flags.has("-n");
  }

  let destructiveKind = null;
  if (subcommand === "push" && !isDryRun) {
    if (
      flags.has("-f") ||
      flags.has("--force") ||
      flags.has("--force-with-lease") ||
      positionals.some((p) => p.startsWith("+"))
    ) {
      destructiveKind = "git push --force";
    }
  } else if (subcommand === "worktree") {
    if (
      positionals[0] === "remove" &&
      (flags.has("-f") || flags.has("--force"))
    ) {
      destructiveKind = "git worktree remove --force";
    }
  } else if (subcommand === "reset" && flags.has("--hard")) {
    destructiveKind = "git reset --hard";
  } else if (
    subcommand === "clean" &&
    !isDryRun &&
    (flags.has("-f") || flags.has("--force"))
  ) {
    destructiveKind = "git clean -f";
  }

  return { subcommand, isDryRun, destructiveKind, gitCArg };
}

/**
 * Extract every git invocation across shell segments and command substitutions.
 * @param {string} commandLine
 * @param {string | null} [baseDir]
 */
export function extractGitInvocations(commandLine, baseDir = null) {
  if (typeof commandLine !== "string" || commandLine.trim() === "") {
    return [];
  }
  const { segments, nestedSnippets } = splitShellSegments(commandLine);
  const invocations = [];
  for (const seg of segments) {
    const parsed = parseGitSegment(seg, baseDir);
    if (parsed) invocations.push(parsed);
  }
  for (const snippet of nestedSnippets) {
    invocations.push(...extractGitInvocations(snippet, baseDir));
  }
  return invocations;
}

/**
 * Evaluate a PreToolUse hook payload and return {} or { decision: "force_ask", reason }.
 * @param {object | null | undefined} payload
 * @returns {object}
 */
export function evaluatePreToolUse(payload) {
  try {
    if (payload?.toolCall?.name !== "run_command") {
      return {};
    }
    const commandLine = payload?.toolCall?.args?.CommandLine;
    if (typeof commandLine !== "string" || commandLine.trim() === "") {
      return {};
    }

    const baseDir =
      payload?.cwd ??
      (Array.isArray(payload?.workspacePaths)
        ? payload.workspacePaths[0]
        : null) ??
      null;
    const invocations = extractGitInvocations(commandLine, baseDir);

    for (const inv of invocations) {
      const ws = detectWorkspace(payload, inv.gitCArg);
      if (!ws.marked) continue;

      if (inv.destructiveKind !== null) {
        return {
          decision: "force_ask",
          reason: `[popperpowers] Destructive git operation (${inv.destructiveKind}) in marked repository. Confirm before proceeding.`,
        };
      }

      if (
        inv.subcommand === "commit" &&
        !inv.isDryRun &&
        ws.isolationMode !== "direct" &&
        (ws.branch === "main" || ws.branch === "master")
      ) {
        return {
          decision: "force_ask",
          reason: `[popperpowers] Direct commit to ${ws.branch} while Isolation mode is "${ws.isolationMode}". Create a branch or confirm to proceed.`,
        };
      }
    }

    return {};
  } catch {
    return {};
  }
}

function main() {
  let out = {};
  try {
    const raw = fs.readFileSync(0, "utf8").trim();
    if (raw) {
      const payload = JSON.parse(raw);
      out = evaluatePreToolUse(payload);
    }
  } catch {
    out = {};
  }
  process.stdout.write(`${JSON.stringify(out)}\n`);
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  main();
}
