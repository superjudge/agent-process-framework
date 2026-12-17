#!/usr/bin/env node
/**
 * Validate popperpowers plugin structure, manifest, hooks, rules, skills,
 * templates, and removal of legacy staging/generator paths (CR-0006).
 */

import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const MAX_RULE_BYTES = 24000;
const HOOK_EVENTS = new Set([
  "SessionStart",
  "PreToolUse",
  "PostToolUse",
  "PreInvocation",
  "PostInvocation",
  "Stop",
]);
const REQUIRED_TEMPLATES = [
  "spec-template.md",
  "plan-template.md",
  "project-AGENTS.md",
  "Justfile",
  "BACKLOG.md",
  "SHORTCUTS.md",
  "gitignore",
];
const LEGACY_PATHS = [
  "template",
  ".agents/skills",
  "scripts/new-project.sh",
  "scripts/sync-template.sh",
  "scripts/check-template-sync.sh",
  "docs/specs/0000-template.md",
  "docs/plans/0000-template.md",
];

function readJson(filePath, label, errors) {
  if (!fs.existsSync(filePath)) {
    errors.push(`Missing ${label}: ${filePath}`);
    return null;
  }
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (err) {
    errors.push(`Invalid JSON in ${label}: ${err.message}`);
    return null;
  }
}

/**
 * Parse YAML frontmatter at the top of a SKILL.md file.
 * Supports plain scalars, quoted values, and block scalars (> / |).
 */
export function parseFrontmatter(content) {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!match) return null;

  const fields = {};
  let activeKey = null;
  for (const rawLine of match[1].split("\n")) {
    const line = rawLine.replace(/\r$/, "");
    const kv = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (kv) {
      const [, key, rawVal] = kv;
      const val = rawVal.trim();
      fields[key] = /^(?:[>|][+-]?)$/.test(val) ? "" : val;
      activeKey = key;
    } else if (activeKey && /^\s+/.test(line) && line.trim() !== "") {
      fields[activeKey] = `${fields[activeKey]} ${line.trim()}`.trim();
    } else if (line.trim() === "") {
      // keep activeKey for multi-paragraph block scalars
    } else {
      activeKey = null;
    }
  }

  for (const key of Object.keys(fields)) {
    fields[key] = fields[key].replace(/^(["'])([\s\S]*)\1$/, "$2").trim();
  }
  return fields;
}

function collectHookHandlers(hooksJson) {
  const handlers = [];
  for (const [hookName, hookSpec] of Object.entries(hooksJson)) {
    if (!hookSpec || typeof hookSpec !== "object" || Array.isArray(hookSpec)) {
      continue;
    }
    for (const [eventName, items] of Object.entries(hookSpec)) {
      if (!HOOK_EVENTS.has(eventName) || !Array.isArray(items)) continue;
      for (const item of items) {
        if (!item || typeof item !== "object") continue;
        if (Array.isArray(item.hooks)) {
          for (const h of item.hooks) {
            if (h && typeof h === "object") {
              handlers.push({ hookName, eventName, handler: h });
            }
          }
        } else {
          handlers.push({ hookName, eventName, handler: item });
        }
      }
    }
  }
  return handlers;
}

function extractRelativeScriptPaths(command) {
  const refs = [];
  const pattern = /(?:^|[\s"'=])(\.\/[^\s"';&|)]+)/g;
  for (const m of command.matchAll(pattern)) {
    refs.push(m[1]);
  }
  return refs;
}

function checkEntriesEmpty(filePath, label, errors) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, "utf8");
  const idx = content.search(/^##\s+Entries\b/m);
  if (idx === -1) {
    errors.push(`${label} is missing "## Entries" section`);
    return;
  }
  const afterEntries = content.slice(idx).split(/\r?\n/).slice(1).join("\n");
  const stripped = afterEntries.replace(/<!--[\s\S]*?-->/g, "").trim();
  if (stripped !== "") {
    errors.push(`${label} must have zero entries under "## Entries"`);
  }
}

/**
 * Validate a popperpowers plugin repository root.
 * @param {string} rootDir
 * @returns {{ ok: boolean, errors: string[] }}
 */
export function validatePlugin(rootDir) {
  const errors = [];

  // 1. Plugin manifest (CR-0006 INV-1)
  const manifest = readJson(
    path.join(rootDir, ".antigravity-plugin", "plugin.json"),
    ".antigravity-plugin/plugin.json",
    errors,
  );
  if (manifest !== null) {
    if (typeof manifest.name !== "string" || manifest.name !== "popperpowers") {
      errors.push(
        `.antigravity-plugin/plugin.json "name" must be "popperpowers"`,
      );
    }
  }

  // 2. hooks.json and referenced scripts (CR-0006 INV-1)
  const hooksJson = readJson(
    path.join(rootDir, "hooks.json"),
    "hooks.json",
    errors,
  );
  if (hooksJson !== null) {
    if (typeof hooksJson !== "object" || Array.isArray(hooksJson)) {
      errors.push("hooks.json must be a JSON object");
    } else {
      const resolvedRoot = path.resolve(rootDir);
      for (const { hookName, eventName, handler } of collectHookHandlers(
        hooksJson,
      )) {
        if (typeof handler.command !== "string" || !handler.command.trim()) {
          errors.push(
            `hooks.json ${hookName}.${eventName} handler missing command`,
          );
          continue;
        }
        const scriptRefs = extractRelativeScriptPaths(handler.command);
        for (const ref of scriptRefs) {
          const target = path.resolve(resolvedRoot, ref);
          const rel = path.relative(resolvedRoot, target);
          if (rel.startsWith("..") || path.isAbsolute(rel)) {
            errors.push(
              `hooks.json ${hookName}.${eventName} script escapes root: ${ref}`,
            );
          } else if (!fs.existsSync(target) || !fs.statSync(target).isFile()) {
            errors.push(
              `hooks.json ${hookName}.${eventName} missing script: ${ref}`,
            );
          }
        }
      }
    }
  }

  // 3. Canonical rules/AGENTS.md < 24,000 bytes (CR-0006 INV-2)
  const rulesPath = path.join(rootDir, "rules", "AGENTS.md");
  if (!fs.existsSync(rulesPath)) {
    errors.push("Missing rules/AGENTS.md");
  } else {
    const bytes = fs.statSync(rulesPath).size;
    if (bytes >= MAX_RULE_BYTES) {
      errors.push(
        `rules/AGENTS.md is ${bytes} bytes; must be strictly < ${MAX_RULE_BYTES} bytes`,
      );
    }
  }

  // 4. Skills frontmatter (CR-0006 EDGE-15)
  const skillsDir = path.join(rootDir, "skills");
  if (!fs.existsSync(skillsDir) || !fs.statSync(skillsDir).isDirectory()) {
    errors.push("Missing skills/ directory");
  } else {
    const entries = fs.readdirSync(skillsDir, { withFileTypes: true });
    const skillDirs = entries.filter((e) => e.isDirectory());
    if (skillDirs.length === 0) {
      errors.push("skills/ contains no skill directories");
    }
    for (const dir of skillDirs) {
      const skillFile = path.join(skillsDir, dir.name, "SKILL.md");
      if (!fs.existsSync(skillFile)) {
        errors.push(`Missing SKILL.md in skills/${dir.name}/`);
        continue;
      }
      const fm = parseFrontmatter(fs.readFileSync(skillFile, "utf8"));
      if (!fm) {
        errors.push(`skills/${dir.name}/SKILL.md is missing YAML frontmatter`);
        continue;
      }
      if (fm.name !== dir.name) {
        errors.push(
          `skills/${dir.name}/SKILL.md frontmatter name "${fm.name ?? ""}" must match directory "${dir.name}"`,
        );
      }
      if (!fm.description) {
        errors.push(
          `skills/${dir.name}/SKILL.md frontmatter description must be non-empty`,
        );
      }
    }
  }

  // 5. Self-hosting .agents/skills.json (CR-0006 INV-7)
  const skillsJson = readJson(
    path.join(rootDir, ".agents", "skills.json"),
    ".agents/skills.json",
    errors,
  );
  if (skillsJson !== null) {
    const hasSkillsEntry =
      Array.isArray(skillsJson.entries) &&
      skillsJson.entries.some(
        (e) => e && typeof e.path === "string" && e.path === "skills",
      );
    if (!hasSkillsEntry) {
      errors.push(
        '.agents/skills.json must contain entry { "path": "skills" }',
      );
    }
  }

  // 6. Plugin templates/ completeness and empty starter ledgers
  for (const name of REQUIRED_TEMPLATES) {
    const tplPath = path.join(rootDir, "templates", name);
    if (!fs.existsSync(tplPath) || !fs.statSync(tplPath).isFile()) {
      errors.push(`Missing templates/${name}`);
    }
  }
  checkEntriesEmpty(
    path.join(rootDir, "templates", "BACKLOG.md"),
    "templates/BACKLOG.md",
    errors,
  );
  checkEntriesEmpty(
    path.join(rootDir, "templates", "SHORTCUTS.md"),
    "templates/SHORTCUTS.md",
    errors,
  );

  // 7. Legacy paths removed (CR-0006 INV-7)
  for (const legacy of LEGACY_PATHS) {
    if (fs.existsSync(path.join(rootDir, legacy))) {
      errors.push(`Legacy path must not exist: ${legacy}`);
    }
  }

  return { ok: errors.length === 0, errors };
}

function main() {
  const rootDir = process.cwd();
  const result = validatePlugin(rootDir);
  if (!result.ok) {
    for (const err of result.errors) {
      console.error(`validate-plugin ERROR: ${err}`);
    }
    process.exit(1);
  }
  console.log("validate-plugin: OK");
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  main();
}
