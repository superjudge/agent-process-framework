import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { detectWorkspace } from "../hooks/lib/workspace.mjs";
import {
  evaluatePreToolUse,
  extractGitInvocations,
} from "../hooks/pre-tool-use.mjs";
import { buildSessionStartResponse } from "../hooks/session-start.mjs";

const REPO_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);

function git(cwd, args) {
  return execFileSync("git", ["-C", cwd, ...args], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
}

function makeTempDir(prefix = "popperpowers-hooks-") {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function initGitRepo(
  dir,
  { defaultBranch = "main", agentsContent = null } = {},
) {
  execFileSync("git", ["init", "-b", defaultBranch, dir], {
    stdio: "ignore",
  });
  git(dir, ["config", "user.email", "test@example.com"]);
  git(dir, ["config", "user.name", "Test User"]);
  if (agentsContent !== null) {
    fs.writeFileSync(path.join(dir, "AGENTS.md"), agentsContent, "utf8");
  } else {
    fs.writeFileSync(path.join(dir, "README.md"), "# temp\n", "utf8");
  }
  git(dir, ["add", "-A"]);
  git(dir, ["commit", "-m", "initial"]);
}

function runCmdPayload(cwd, CommandLine) {
  return {
    cwd,
    workspacePaths: [cwd],
    toolCall: {
      name: "run_command",
      args: { CommandLine },
    },
  };
}

function runHookCli(scriptRelPath, stdinText) {
  const stdout = execFileSync("node", [path.join(REPO_ROOT, scriptRelPath)], {
    input: stdinText,
    encoding: "utf8",
  });
  return JSON.parse(stdout);
}

test("CR-0006 happy path: marked branch repo on feature branch allows git commit and emits orientation", (t) => {
  const dir = makeTempDir();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  initGitRepo(dir, {
    agentsContent: "Process: popperpowers\nIsolation mode: branch\n",
  });
  git(dir, ["checkout", "-b", "cr/0006-foo"]);

  const startRes = buildSessionStartResponse({ cwd: dir });
  assert.equal(startRes.injectSteps.length, 1);
  const msg = startRes.injectSteps[0].systemMessage.systemMessage;
  assert.match(msg, /isolation mode: branch/);
  assert.match(msg, /Git: cr\/0006-foo/);

  const toolRes = evaluatePreToolUse(runCmdPayload(dir, 'git commit -m "wip"'));
  assert.deepEqual(toolRes, {});
});

test("CR-0006 INV-3/EDGE-1: unmarked repo fails open ({}) on both hooks even for main commit and force push", (t) => {
  const dir = makeTempDir();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  initGitRepo(dir, {
    agentsContent: "# Unmarked Project\n\nNo process marker here.\n",
  });

  assert.deepEqual(buildSessionStartResponse({ cwd: dir }), {});
  assert.deepEqual(
    evaluatePreToolUse(runCmdPayload(dir, 'git commit -m "direct"')),
    {},
  );
  assert.deepEqual(
    evaluatePreToolUse(runCmdPayload(dir, "git push --force origin main")),
    {},
  );
});

test("CR-0006 INV-5/EDGE-2: marked direct mode allows git commit on main and master", (t) => {
  for (const branch of ["main", "master"]) {
    const dir = makeTempDir();
    t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
    initGitRepo(dir, {
      defaultBranch: branch,
      agentsContent: "Process: popperpowers\nIsolation mode: direct\n",
    });

    const startRes = buildSessionStartResponse({ cwd: dir });
    assert.match(
      startRes.injectSteps[0].systemMessage.systemMessage,
      /isolation mode: direct/,
    );
    assert.deepEqual(
      evaluatePreToolUse(runCmdPayload(dir, 'git commit -m "ok"')),
      {},
    );
  }
});

test("CR-0006 INV-5/EDGE-3/EDGE-4: branch, single alias, and master trigger force_ask on main/master commits", (t) => {
  for (const [mode, branch] of [
    ["branch", "main"],
    ["branch", "master"],
    ["single", "main"],
  ]) {
    const dir = makeTempDir();
    t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
    initGitRepo(dir, {
      defaultBranch: branch,
      agentsContent: `Process: popperpowers\nIsolation mode: ${mode}\n`,
    });

    const startMsg = buildSessionStartResponse({ cwd: dir }).injectSteps[0]
      .systemMessage.systemMessage;
    assert.match(startMsg, /isolation mode: branch/);
    if (mode === "single") {
      assert.match(startMsg, /aliased from single/);
    }

    const res = evaluatePreToolUse(runCmdPayload(dir, 'git commit -m "oops"'));
    assert.equal(res.decision, "force_ask");
    assert.match(res.reason, new RegExp(branch));
  }
});

test("CR-0006 INV-5/EDGE-5: worktree mode guards main checkout and detects linked worktree orientation", (t) => {
  const base = makeTempDir();
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  const mainRepo = path.join(base, "proj");
  const wtDir = path.join(base, "proj-wt-0006");
  fs.mkdirSync(mainRepo);

  initGitRepo(mainRepo, {
    agentsContent: "Process: popperpowers\nIsolation mode: worktree\n",
  });
  git(mainRepo, ["worktree", "add", wtDir, "-b", "cr/0006-wt"]);

  assert.equal(
    evaluatePreToolUse(runCmdPayload(mainRepo, 'git commit -m "on main"'))
      .decision,
    "force_ask",
  );

  const wtStart = buildSessionStartResponse({ cwd: wtDir }).injectSteps[0]
    .systemMessage.systemMessage;
  assert.match(wtStart, /\[worktree\]/);
  assert.match(wtStart, /cr\/0006-wt/);
  assert.deepEqual(
    evaluatePreToolUse(runCmdPayload(wtDir, 'git commit -m "in worktree"')),
    {},
  );
});

test("CR-0006 INV-4/EDGE-6: destructive git ops trigger force_ask even in direct mode", (t) => {
  const dir = makeTempDir();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  initGitRepo(dir, {
    agentsContent: "Process: popperpowers\nIsolation mode: direct\n",
  });

  for (const cmd of [
    "git push -fu origin main",
    "git push --force-with-lease origin main",
    "git push origin +refs/heads/main",
    'git push origin "+refs/heads/main"',
    "git reset --hard HEAD~1",
    "git clean -fd",
    "git clean --force",
    "git worktree remove -f ../wt",
  ]) {
    const res = evaluatePreToolUse(runCmdPayload(dir, cmd));
    assert.equal(res.decision, "force_ask", `Expected force_ask for: ${cmd}`);
    assert.notEqual(res.decision, "deny");
  }
});

test("CR-0006 INV-5/EDGE-7/EDGE-8: invalid, empty, and omitted Isolation mode handling", (t) => {
  for (const [agentsContent, expectWarning] of [
    ["Process: popperpowers\nIsolation mode: invalid mode\n", true],
    ["Process: popperpowers\nIsolation mode: foo/bar\n", true],
    ["Process: popperpowers\nIsolation mode:\n", true],
    ["Process: popperpowers\n", false],
  ]) {
    const dir = makeTempDir();
    t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
    initGitRepo(dir, { agentsContent });

    const ws = detectWorkspace({ cwd: dir });
    assert.equal(ws.isolationMode, "branch");
    assert.equal(ws.invalidMode, expectWarning);

    const startMsg = buildSessionStartResponse({ cwd: dir }).injectSteps[0]
      .systemMessage.systemMessage;
    assert.equal(/Warning:/.test(startMsg), expectWarning);
    assert.equal(
      evaluatePreToolUse(runCmdPayload(dir, 'git commit -m "x"')).decision,
      "force_ask",
    );
  }
});

test("CR-0006 EDGE-9: non-destructive and false-positive lookalikes return {}", (t) => {
  const dir = makeTempDir();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  initGitRepo(dir, {
    agentsContent: "Process: popperpowers\nIsolation mode: branch\n",
  });

  for (const cmd of [
    'git commit --dry-run -m "preview"',
    'echo "git commit -m oops"',
    "echo '$(git reset --hard)'",
    'git log --grep="git push --force"',
    "git clean -n",
    "git clean -nf",
    "git clean -fn",
    "git push -n --force origin main",
    'git commit --dry-run -- "msg"',
  ]) {
    assert.deepEqual(
      evaluatePreToolUse(runCmdPayload(dir, cmd)),
      {},
      `Unexpected trigger on lookalike: ${cmd}`,
    );
  }
});

test("CR-0006 EDGE-10: compound chains, subshells, global flags, and commit flag traps trigger force_ask", (t) => {
  const base = makeTempDir();
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  const markedRepo = path.join(base, "marked");
  const unmarkedRepo = path.join(base, "unmarked");
  fs.mkdirSync(markedRepo);
  fs.mkdirSync(unmarkedRepo);

  initGitRepo(markedRepo, {
    agentsContent: "Process: popperpowers\nIsolation mode: branch\n",
  });
  initGitRepo(unmarkedRepo, { agentsContent: "# Unmarked\n" });

  for (const cmd of [
    'git add . && git commit -m "x"',
    '(git commit -m "x")',
    "{ git push --force; }",
    'VAR=$(git reset --hard) && echo "$VAR"',
    'git commit -n -m "bypass"',
    'git commit -m "--dry-run"',
    'git commit -m"--dry-run"',
    'git commit -am "--dry-run"',
    'git commit --dry-run -m "a" && git commit -m "b"',
    'git -c user.name=Alice commit -m "x"',
    `git -C "${unmarkedRepo}" status && git commit -m "x"`,
    `git -C "${unmarkedRepo}" status && git -C "${markedRepo}" reset --hard`,
  ]) {
    const res = evaluatePreToolUse(runCmdPayload(markedRepo, cmd));
    assert.equal(res.decision, "force_ask", `Expected force_ask for: ${cmd}`);
  }
});

test("CR-0006 EDGE-11: quoted paths with spaces and chained -C flags resolve left-to-right", (t) => {
  const base = makeTempDir();
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  const unmarkedCwd = path.join(base, "unmarked");
  const spacedRepo = path.join(base, "with spaces repo");
  const subdir = path.join(spacedRepo, "packages", "sub");
  fs.mkdirSync(unmarkedCwd);
  fs.mkdirSync(spacedRepo);
  initGitRepo(unmarkedCwd, { agentsContent: "# Unmarked\n" });
  initGitRepo(spacedRepo, {
    agentsContent: "Process: popperpowers\nIsolation mode: branch\n",
  });
  fs.mkdirSync(subdir, { recursive: true });

  const singleC = evaluatePreToolUse(
    runCmdPayload(unmarkedCwd, `git -C "${spacedRepo}" commit -m "x"`),
  );
  assert.equal(singleC.decision, "force_ask");

  const chainedC = evaluatePreToolUse(
    runCmdPayload(
      unmarkedCwd,
      `git -C "${spacedRepo}" -C packages/sub commit -m "x"`,
    ),
  );
  assert.equal(chainedC.decision, "force_ask");
});

test("CR-0006 INV-3/EDGE-12: marked non-git dir and detached HEAD degrade gracefully", (t) => {
  const nonGitDir = makeTempDir();
  t.after(() => fs.rmSync(nonGitDir, { recursive: true, force: true }));
  fs.writeFileSync(
    path.join(nonGitDir, "AGENTS.md"),
    "Process: popperpowers\nIsolation mode: branch\n",
    "utf8",
  );

  const wsNonGit = detectWorkspace({ cwd: nonGitDir });
  assert.equal(wsNonGit.marked, true);
  assert.equal(wsNonGit.isGitRepo, false);
  assert.equal(wsNonGit.branch, null);

  const startNonGit = buildSessionStartResponse({ cwd: nonGitDir })
    .injectSteps[0].systemMessage.systemMessage;
  assert.match(startNonGit, /\(not a git repo\)/);
  assert.deepEqual(
    evaluatePreToolUse(runCmdPayload(nonGitDir, 'git commit -m "x"')),
    {},
  );
  assert.equal(
    evaluatePreToolUse(runCmdPayload(nonGitDir, "git reset --hard")).decision,
    "force_ask",
  );

  const detachedRepo = makeTempDir();
  t.after(() => fs.rmSync(detachedRepo, { recursive: true, force: true }));
  initGitRepo(detachedRepo, {
    agentsContent: "Process: popperpowers\nIsolation mode: branch\n",
  });
  git(detachedRepo, ["checkout", "--detach", "HEAD"]);

  const startDetached = buildSessionStartResponse({ cwd: detachedRepo })
    .injectSteps[0].systemMessage.systemMessage;
  assert.match(startDetached, /\(detached HEAD\)/);
  assert.deepEqual(
    evaluatePreToolUse(runCmdPayload(detachedRepo, 'git commit -m "x"')),
    {},
  );
});

test("CR-0006 INV-3/EDGE-13: malformed/empty stdin and non-run_command fail open ({}) with exit 0", (t) => {
  const dir = makeTempDir();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  initGitRepo(dir, {
    agentsContent: "Process: popperpowers\nIsolation mode: branch\n",
  });

  for (const script of ["hooks/session-start.mjs", "hooks/pre-tool-use.mjs"]) {
    assert.deepEqual(runHookCli(script, ""), {});
    assert.deepEqual(runHookCli(script, "{invalid json"), {});
  }

  assert.deepEqual(
    evaluatePreToolUse({
      cwd: dir,
      toolCall: { name: "read_file", args: { Path: "/tmp/x" } },
    }),
    {},
  );

  const cliHit = runHookCli(
    "hooks/pre-tool-use.mjs",
    JSON.stringify(runCmdPayload(dir, 'git commit -m "cli test"')),
  );
  assert.equal(cliHit.decision, "force_ask");

  const cliStart = runHookCli(
    "hooks/session-start.mjs",
    JSON.stringify({ cwd: dir }),
  );
  assert.equal(cliStart.injectSteps.length, 1);
});

test("CR-0006 Contract §5: SessionStart handles HTML-commented Status and caps output at <= 5 lines", (t) => {
  const dir = makeTempDir();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  initGitRepo(dir, {
    agentsContent: "Process: popperpowers\nIsolation mode: weird\n",
  });
  const specsDir = path.join(dir, "docs", "specs");
  fs.mkdirSync(specsDir, { recursive: true });
  for (const [name, status] of [
    ["0001-a.md", "implemented"],
    [
      "0002-b.md",
      "draft <!-- draft | approved | implemented | superseded by NNNN -->",
    ],
    ["0003-c.md", "approved"],
    ["0004-d.md", "draft"],
    ["0005-e.md", "approved"],
  ]) {
    fs.writeFileSync(
      path.join(specsDir, name),
      `# ${name}\n\nStatus: ${status}\n`,
      "utf8",
    );
  }

  const msg = buildSessionStartResponse({ cwd: dir }).injectSteps[0]
    .systemMessage.systemMessage;
  const lines = msg.split("\n");
  assert.ok(lines.length <= 5, `Expected <= 5 lines, got ${lines.length}`);
  assert.match(msg, /0002-b\.md \(draft\)/);
  assert.match(msg, /\(\+1 more\)/);
  assert.doesNotMatch(msg, /0001-a\.md/);
});

test("CR-0006 INV-4 property check: evaluatePreToolUse never emits decision: deny", (t) => {
  const dir = makeTempDir();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  initGitRepo(dir, {
    agentsContent: "Process: popperpowers\nIsolation mode: branch\n",
  });

  const commands = [
    "git status",
    'git commit -m "x"',
    "git commit -n --amend",
    "git push --force",
    "git push -fu origin main",
    "git reset --hard",
    "git clean -fdx",
    "git worktree remove -f ../x",
    "echo hi",
    "(git commit -m x)",
  ];
  for (const cmd of commands) {
    const res = evaluatePreToolUse(runCmdPayload(dir, cmd));
    assert.notEqual(res.decision, "deny");
    assert.ok(res.decision === undefined || res.decision === "force_ask");
  }
  assert.equal(
    extractGitInvocations('git commit -m "x" && git push -f').length,
    2,
  );
});

test("CR-0006 INV-3: CRLF line endings in AGENTS.md detect Process: popperpowers and Isolation mode", (t) => {
  const dir = makeTempDir();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  initGitRepo(dir, {
    agentsContent: "Process: popperpowers\r\nIsolation mode: branch\r\n",
  });

  const ws = detectWorkspace({ cwd: dir });
  assert.equal(ws.marked, true);
  assert.equal(ws.isolationMode, "branch");
  assert.equal(ws.invalidMode, false);

  const startRes = buildSessionStartResponse({ cwd: dir });
  assert.equal(startRes.injectSteps.length, 1);
  assert.equal(
    evaluatePreToolUse(runCmdPayload(dir, 'git commit -m "crlf"')).decision,
    "force_ask",
  );
});
