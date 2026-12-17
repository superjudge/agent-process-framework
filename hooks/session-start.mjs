#!/usr/bin/env node
/**
 * Antigravity SessionStart hook for popperpowers (CR-0006 Contract §5).
 * Emits concise startup orientation for marked repositories and fails open ({})
 * on unmarked repositories or malformed input.
 */

import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { detectWorkspace } from "./lib/workspace.mjs";

const MAX_DISPLAY_CRS = 3;

function scanOpenCrs(rootDir) {
  const specsDir = path.join(rootDir, "docs", "specs");
  try {
    if (!fs.existsSync(specsDir) || !fs.statSync(specsDir).isDirectory()) {
      return [];
    }
    const files = fs
      .readdirSync(specsDir)
      .filter((f) => f.endsWith(".md"))
      .sort();
    const open = [];
    for (const file of files) {
      const content = fs.readFileSync(path.join(specsDir, file), "utf8");
      const m = content.match(/^Status:[ \t]*(draft|approved)\b/im);
      if (m) {
        open.push(`${file} (${m[1].toLowerCase()})`);
      }
    }
    return open;
  } catch {
    return [];
  }
}

/**
 * Build the SessionStart hook JSON response for a payload.
 * @param {object | null | undefined} payload
 * @returns {object}
 */
export function buildSessionStartResponse(payload) {
  try {
    const ws = detectWorkspace(payload);
    if (!ws.marked || !ws.rootDir) {
      return {};
    }

    const modeNote =
      ws.rawIsolationMode === "single" ? ", aliased from single" : "";
    const gitLine = !ws.isGitRepo
      ? "(not a git repo)"
      : `${ws.branch ?? "(detached HEAD)"}${ws.isWorktree ? " [worktree]" : ""}`;

    const openCrs = scanOpenCrs(ws.rootDir);
    let crSummary = "none";
    if (openCrs.length > 0) {
      const shown = openCrs.slice(0, MAX_DISPLAY_CRS).join(", ");
      const extra =
        openCrs.length > MAX_DISPLAY_CRS
          ? ` (+${openCrs.length - MAX_DISPLAY_CRS} more)`
          : "";
      crSummary = `${shown}${extra}`;
    }

    const lines = [
      `[popperpowers] Active (isolation mode: ${ws.isolationMode}${modeNote})`,
      `Git: ${gitLine}`,
      `Open CRs: ${crSummary}`,
    ];
    if (ws.invalidMode) {
      lines.push(
        `Warning: unrecognized Isolation mode "${ws.rawIsolationMode ?? ""}" in AGENTS.md; defaulting to branch.`,
      );
    }

    return {
      injectSteps: [
        {
          systemMessage: {
            systemMessage: lines.join("\n"),
          },
        },
      ],
    };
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
      out = buildSessionStartResponse(payload);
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
