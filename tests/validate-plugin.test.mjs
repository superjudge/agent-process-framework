import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  extractLocalMarkdownLinks,
  parseFrontmatter,
  validatePlugin,
} from "../scripts/validate-plugin.mjs";

const REPO_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);

function makeTempDir(prefix = "popperpowers-test-") {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function writeFile(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, "utf8");
}

function createValidPluginFixture(rootDir) {
  writeFile(
    path.join(rootDir, ".antigravity-plugin", "plugin.json"),
    JSON.stringify({ name: "popperpowers", version: "0.1.0" }, null, 2),
  );
  writeFile(
    path.join(rootDir, "hooks.json"),
    JSON.stringify(
      {
        "popperpowers-orientation": {
          SessionStart: [
            { type: "command", command: "node ./hooks/session-start.mjs" },
          ],
        },
        "popperpowers-git-guard": {
          PreToolUse: [
            {
              matcher: "run_command",
              hooks: [
                { type: "command", command: "node ./hooks/pre-tool-use.mjs" },
              ],
            },
          ],
        },
      },
      null,
      2,
    ),
  );
  writeFile(path.join(rootDir, "hooks", "session-start.mjs"), "// stub\n");
  writeFile(path.join(rootDir, "hooks", "pre-tool-use.mjs"), "// stub\n");
  writeFile(path.join(rootDir, "rules", "AGENTS.md"), "# Rules\n");
  writeFile(
    path.join(rootDir, "skills", "init-project", "SKILL.md"),
    "---\nname: init-project\ndescription: Initialize repository.\n---\n\n# Init\n",
  );
  writeFile(
    path.join(rootDir, ".agents", "skills.json"),
    JSON.stringify({ entries: [{ path: "skills" }] }, null, 2),
  );
  writeFile(path.join(rootDir, "templates", "spec-template.md"), "# Spec\n");
  writeFile(path.join(rootDir, "templates", "plan-template.md"), "# Plan\n");
  writeFile(
    path.join(rootDir, "templates", "project-AGENTS.md"),
    "Process: popperpowers\n",
  );
  writeFile(path.join(rootDir, "templates", "Justfile"), "verify:\n\texit 1\n");
  writeFile(
    path.join(rootDir, "templates", "BACKLOG.md"),
    "# Backlog\n\n## Entries\n\n<!-- empty -->\n",
  );
  writeFile(
    path.join(rootDir, "templates", "SHORTCUTS.md"),
    "# Shortcuts\n\n## Entries\n\n<!-- empty -->\n",
  );
  writeFile(path.join(rootDir, "templates", "gitignore"), "*.swp\n");
}

test("CR-0006 INV-1/INV-2/INV-7/EDGE-15: valid synthetic plugin fixture passes", (t) => {
  const dir = makeTempDir();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  createValidPluginFixture(dir);

  const res = validatePlugin(dir);
  assert.equal(res.ok, true, `Unexpected errors: ${res.errors.join("; ")}`);
});

test("CR-0006 INV-2/EDGE-15: rules/AGENTS.md >= 24000 bytes fails validation", (t) => {
  const dir = makeTempDir();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  createValidPluginFixture(dir);
  writeFile(path.join(dir, "rules", "AGENTS.md"), "a".repeat(24000));

  const res = validatePlugin(dir);
  assert.equal(res.ok, false);
  assert.ok(res.errors.some((e) => e.includes("24000")));
});

test("CR-0006 INV-1/EDGE-15: malformed manifests, missing hook scripts, and bad skills fail", (t) => {
  for (const [label, mutate] of [
    [
      "bad plugin.json",
      (d) => writeFile(path.join(d, ".antigravity-plugin", "plugin.json"), "{"),
    ],
    [
      "wrong plugin name",
      (d) =>
        writeFile(
          path.join(d, ".antigravity-plugin", "plugin.json"),
          JSON.stringify({ name: "other" }),
        ),
    ],
    ["bad hooks.json", (d) => writeFile(path.join(d, "hooks.json"), "{")],
    [
      "missing hook script",
      (d) => fs.rmSync(path.join(d, "hooks", "pre-tool-use.mjs")),
    ],
    [
      "mismatched skill name",
      (d) =>
        writeFile(
          path.join(d, "skills", "init-project", "SKILL.md"),
          "---\nname: wrong\ndescription: ok\n---\n",
        ),
    ],
    [
      "empty skill description",
      (d) =>
        writeFile(
          path.join(d, "skills", "init-project", "SKILL.md"),
          '---\nname: init-project\ndescription: ""\n---\n',
        ),
    ],
    [
      "missing .agents/skills.json",
      (d) => fs.rmSync(path.join(d, ".agents", "skills.json")),
    ],
    [
      "missing template file",
      (d) => fs.rmSync(path.join(d, "templates", "Justfile")),
    ],
    [
      "non-empty templates/BACKLOG.md",
      (d) =>
        writeFile(
          path.join(d, "templates", "BACKLOG.md"),
          "# Backlog\n\n## Entries\n\n- leaked item\n",
        ),
    ],
    [
      "non-empty templates/SHORTCUTS.md",
      (d) =>
        writeFile(
          path.join(d, "templates", "SHORTCUTS.md"),
          "# Shortcuts\n\n## Entries\n\n### SC-1: leaked\n",
        ),
    ],
  ]) {
    const dir = makeTempDir();
    t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
    createValidPluginFixture(dir);
    mutate(dir);

    const res = validatePlugin(dir);
    assert.equal(res.ok, false, `Expected failure for ${label}`);
  }
});

test("CR-0006 INV-7/EDGE-15: lingering legacy paths fail validation", (t) => {
  for (const legacy of [
    "template/AGENTS.md",
    ".agents/skills/brainstorm-spec/SKILL.md",
    "scripts/new-project.sh",
    "scripts/sync-template.sh",
    "scripts/check-template-sync.sh",
    "docs/specs/0000-template.md",
    "docs/plans/0000-template.md",
  ]) {
    const dir = makeTempDir();
    t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
    createValidPluginFixture(dir);
    writeFile(path.join(dir, legacy), "stale\n");

    const res = validatePlugin(dir);
    assert.equal(res.ok, false, `Expected failure when ${legacy} exists`);
    assert.ok(
      res.errors.some((e) => e.includes("Legacy path")),
      `Missing legacy diagnostic for ${legacy}: ${res.errors.join("; ")}`,
    );
  }
});

test("CR-0006 INV-2/Slice 1: repo manifest, rules size, templates, and init-project skill are valid", () => {
  const manifest = JSON.parse(
    fs.readFileSync(
      path.join(REPO_ROOT, ".antigravity-plugin", "plugin.json"),
      "utf8",
    ),
  );
  assert.equal(manifest.name, "popperpowers");

  const rulesBytes = fs.statSync(
    path.join(REPO_ROOT, "rules", "AGENTS.md"),
  ).size;
  assert.ok(
    rulesBytes > 0 && rulesBytes < 24000,
    `rules/AGENTS.md size=${rulesBytes} must be < 24000`,
  );

  for (const name of [
    "spec-template.md",
    "plan-template.md",
    "project-AGENTS.md",
    "Justfile",
    "BACKLOG.md",
    "SHORTCUTS.md",
    "gitignore",
  ]) {
    assert.ok(
      fs.existsSync(path.join(REPO_ROOT, "templates", name)),
      `Missing templates/${name}`,
    );
  }

  const initSkill = fs.readFileSync(
    path.join(REPO_ROOT, "skills", "init-project", "SKILL.md"),
    "utf8",
  );
  const fm = parseFrontmatter(initSkill);
  assert.equal(fm?.name, "init-project");
  assert.ok(fm?.description && fm.description.length > 0);
});

test("CR-0006 EDGE-16: templates/Justfile fails loudly on just verify until configured", (t) => {
  const dir = makeTempDir("popperpowers-justfile-");
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.copyFileSync(
    path.join(REPO_ROOT, "templates", "Justfile"),
    path.join(dir, "Justfile"),
  );

  assert.throws(
    () => execFileSync("just", ["verify"], { cwd: dir, encoding: "utf8" }),
    (err) => {
      assert.notEqual(err.status, 0);
      const output = `${err.stdout ?? ""}${err.stderr ?? ""}`;
      assert.match(output, /FATAL:/);
      return true;
    },
  );
});

test("CR-0006 INV-1/INV-7/INV-8: validatePlugin passes on live repository root with zero npm deps", () => {
  const res = validatePlugin(REPO_ROOT);
  assert.equal(
    res.ok,
    true,
    `Live repo validation failed: ${res.errors.join("; ")}`,
  );
  assert.equal(
    fs.existsSync(path.join(REPO_ROOT, "package.json")),
    false,
    "Repo must not introduce package.json runtime dependencies",
  );
});

test("CR-0007 INV-1/EDGE-19: validatePlugin rejects broken, nested, directory, and escaping relative links with file:line", (t) => {
  const tmp = makeTempDir();
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  createValidPluginFixture(tmp);
  writeFile(
    path.join(tmp, "skills", "init-project", "SKILL.md"),
    [
      "---",
      "name: init-project",
      "description: Initialize repository.",
      "---",
      "",
      "Missing ref: [missing](references/missing.md)",
      "Dir target: [dir](../../templates)",
      "Root escape: [escape](../../../outside.md)",
    ].join("\n"),
  );
  writeFile(
    path.join(tmp, "skills", "init-project", "references", "guide.md"),
    "# Guide\n\nNested broken ref: [nested](missing-nested.md)\n",
  );
  writeFile(
    path.join(tmp, "rules", "AGENTS.md"),
    "# Rules\n\nBad link: [typo](../templates/typo.md)\n",
  );

  const res = validatePlugin(tmp);
  assert.equal(res.ok, false);
  assert.ok(
    res.errors.some((e) =>
      e.includes("skills/init-project/SKILL.md:6: broken relative link"),
    ),
    `Expected SKILL.md:6 error, got: ${res.errors.join("; ")}`,
  );
  assert.ok(
    res.errors.some((e) =>
      e.includes("skills/init-project/SKILL.md:7: broken relative link"),
    ),
    `Expected SKILL.md:7 directory error, got: ${res.errors.join("; ")}`,
  );
  assert.ok(
    res.errors.some((e) =>
      e.includes(
        "skills/init-project/SKILL.md:8: relative link escapes plugin root",
      ),
    ),
    `Expected SKILL.md:8 escape error, got: ${res.errors.join("; ")}`,
  );
  assert.ok(
    res.errors.some((e) =>
      e.includes(
        "skills/init-project/references/guide.md:3: broken relative link",
      ),
    ),
    `Expected references/guide.md:3 nested error, got: ${res.errors.join("; ")}`,
  );
  assert.ok(
    res.errors.some((e) =>
      e.includes("rules/AGENTS.md:3: broken relative link"),
    ),
    `Expected rules/AGENTS.md:3 error, got: ${res.errors.join("; ")}`,
  );
});

test("CR-0007 EDGE-20: extractLocalMarkdownLinks ignores fences, inline code, external URLs, and anchors; strips titles & fragments", (t) => {
  const md = [
    "# Title",
    "",
    'Valid links: [tpl](../../templates/spec-template.md#section) and [q](<../../templates/plan-template.md> "Plan title")',
    "External: [web](https://example.com/404) [http](http://example.com) [mail](mailto:a@b.c) [file](file:///tmp/x) [anchor](#local)",
    "Inline code: `[bad1](references/nope.md)` and `` `[bad2](references/nope2.md)` ``",
    "",
    "```markdown",
    "[bad3](references/in-fence.md)",
    "```",
    "",
    "~~~text",
    "[bad4](references/in-tilde.md)",
    "~~~",
  ].join("\n");

  const extracted = extractLocalMarkdownLinks(md);
  assert.deepEqual(
    extracted.map((x) => x.targetPath),
    ["../../templates/spec-template.md", "../../templates/plan-template.md"],
  );
  assert.equal(extracted[0].line, 3);
  assert.equal(extracted[1].line, 3);

  const tmp = makeTempDir();
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  createValidPluginFixture(tmp);
  writeFile(
    path.join(tmp, "skills", "init-project", "references", "helper.md"),
    "# Helper\n\nValid back-link: [skill](../SKILL.md)\n",
  );
  writeFile(
    path.join(tmp, "skills", "init-project", "SKILL.md"),
    [
      "---",
      "name: init-project",
      "description: Initialize repository.",
      "---",
      "",
      md,
      "",
      "Nested: [h](references/helper.md#heading 'helper title')",
    ].join("\n"),
  );

  const res = validatePlugin(tmp);
  assert.equal(
    res.ok,
    true,
    `Expected valid links and ignored examples to pass: ${res.errors.join("; ")}`,
  );
});

test("CR-0007 INV-1/INV-2/INV-8: live repo contains all 8 skills, rules/AGENTS.md < 24 KB, and valid links", () => {
  const expectedSkills = [
    "brainstorm-spec",
    "falsify-spec",
    "finish-work",
    "implement-from-spec",
    "init-project",
    "retrospective",
    "spec-review",
    "systematic-debugging",
  ];
  const actualSkills = fs
    .readdirSync(path.join(REPO_ROOT, "skills"), { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();
  assert.deepEqual(actualSkills, expectedSkills);

  const rulesBytes = fs.statSync(
    path.join(REPO_ROOT, "rules", "AGENTS.md"),
  ).size;
  assert.ok(
    rulesBytes < 24000,
    `rules/AGENTS.md (${rulesBytes} bytes) must stay < 24000`,
  );

  const res = validatePlugin(REPO_ROOT);
  assert.equal(
    res.ok,
    true,
    `Live repo validation failed: ${res.errors.join("; ")}`,
  );
});
