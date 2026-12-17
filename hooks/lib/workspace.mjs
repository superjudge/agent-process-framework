/**
 * Read-only workspace marker, isolation mode, and git state detection for
 * popperpowers Antigravity lifecycle hooks (CR-0006 Contract §5).
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const DEFAULT_STATE = {
  marked: false,
  rootDir: null,
  isolationMode: "branch",
  rawIsolationMode: null,
  invalidMode: false,
  isGitRepo: false,
  branch: null,
  isWorktree: false,
};

function runGit(baseDir, args) {
  try {
    return execFileSync("git", ["-C", baseDir, ...args], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trimEnd();
  } catch {
    return null;
  }
}

function resolveIsolationMode(raw) {
  if (raw === null) {
    return { isolationMode: "branch", invalidMode: false };
  }
  if (raw === "direct") {
    return { isolationMode: "direct", invalidMode: false };
  }
  if (raw === "branch" || raw === "single") {
    return { isolationMode: "branch", invalidMode: false };
  }
  if (raw === "worktree") {
    return { isolationMode: "worktree", invalidMode: false };
  }
  return { isolationMode: "branch", invalidMode: true };
}

function parseAgentsFile(rootDir) {
  const agentsPath = path.join(rootDir, "AGENTS.md");
  try {
    if (!fs.existsSync(agentsPath) || !fs.statSync(agentsPath).isFile()) {
      return {
        marked: false,
        rawIsolationMode: null,
        isolationMode: "branch",
        invalidMode: false,
      };
    }
    const content = fs.readFileSync(agentsPath, "utf8").replace(/\r\n?/g, "\n");
    const marked = /^[ \t]*Process:[ \t]*popperpowers[ \t]*$/m.test(content);
    const modeMatch = content.match(/^[ \t]*Isolation mode:[ \t]*(.*)$/m);
    const rawIsolationMode = modeMatch ? modeMatch[1].trim() : null;
    const { isolationMode, invalidMode } =
      resolveIsolationMode(rawIsolationMode);
    return { marked, rawIsolationMode, isolationMode, invalidMode };
  } catch {
    return {
      marked: false,
      rawIsolationMode: null,
      isolationMode: "branch",
      invalidMode: false,
    };
  }
}

/**
 * Inspect workspace marker, isolation mode, and git branch/worktree state.
 * Strictly read-only and fail-open on IO/git errors.
 *
 * @param {object | null | undefined} payload
 * @param {string | null} [targetDirOverride]
 */
export function detectWorkspace(payload, targetDirOverride = null) {
  try {
    const candidate =
      targetDirOverride ??
      payload?.cwd ??
      (Array.isArray(payload?.workspacePaths)
        ? payload.workspacePaths[0]
        : null) ??
      null;
    if (typeof candidate !== "string" || candidate.trim() === "") {
      return { ...DEFAULT_STATE };
    }

    const baseDir = path.resolve(candidate);
    if (!fs.existsSync(baseDir) || !fs.statSync(baseDir).isDirectory()) {
      return { ...DEFAULT_STATE };
    }

    const toplevel = runGit(baseDir, ["rev-parse", "--show-toplevel"]);
    let isGitRepo = false;
    let rootDir = baseDir;
    let branch = null;
    let isWorktree = false;

    if (toplevel) {
      isGitRepo = true;
      rootDir = path.resolve(toplevel);
      const symRef = runGit(baseDir, ["symbolic-ref", "--short", "HEAD"]);
      branch = symRef && symRef.length > 0 ? symRef : null;

      const gitDirRaw = runGit(baseDir, ["rev-parse", "--git-dir"]);
      const gitCommonRaw = runGit(baseDir, ["rev-parse", "--git-common-dir"]);
      const superproject = runGit(baseDir, [
        "rev-parse",
        "--show-superproject-working-tree",
      ]);
      if (gitDirRaw && gitCommonRaw && !superproject) {
        try {
          const gitDirReal = fs.realpathSync(path.resolve(baseDir, gitDirRaw));
          const gitCommonReal = fs.realpathSync(
            path.resolve(baseDir, gitCommonRaw),
          );
          isWorktree = gitDirReal !== gitCommonReal;
        } catch {
          isWorktree = false;
        }
      }
    }

    const { marked, rawIsolationMode, isolationMode, invalidMode } =
      parseAgentsFile(rootDir);

    return {
      marked,
      rootDir,
      isolationMode,
      rawIsolationMode,
      invalidMode,
      isGitRepo,
      branch,
      isWorktree,
    };
  } catch {
    return { ...DEFAULT_STATE };
  }
}
