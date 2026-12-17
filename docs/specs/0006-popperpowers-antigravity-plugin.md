# 0006 — Popperpowers native Antigravity plugin architecture

Status: implemented
Date: 2026-12-17
Author: Johan Liseborn

## Problem

`agent-process-framework` currently distributes its process by copying `AGENTS.md`, `skills/`,
and `0000-template.md` into every generated repository via `scripts/new-project.sh` and a
duplicate `template/` staging tree. Four concrete problems result:

1. **Manual sync and drift across repositories:** Improvements to rules, skills, or templates in
   this repository do not propagate to existing projects without manual file-by-file copying.
2. **Accidental process corruption:** Because the full `AGENTS.md` and `skills/` live inside each
   project repository, project-local edits risk breaking canonical process invariants or mixing
   project notes with framework rules.
3. **No runtime mechanical guards or session orientation on Antigravity:** Antigravity native
   plugins support `rules/AGENTS.md`, `skills/`, and root `hooks.json` (`SessionStart` and
   `PreToolUse`), yet the current repo ships no Antigravity plugin manifest and no hooks.
4. **Excessive branching ceremony on small repositories:** Existing projects only offer `single`
   (branch-per-CR in main checkout) and `worktree` isolation modes, forcing branch/merge ceremony
   even on small, single-developer repositories where direct `main` commits with `just verify`
   are sufficient.

## Constraints

- Core methodology stays intact: one gate (`just verify`), external/mechanical enforcement over
  prose, no TDD, 3-tier sizing ladder with escalators, lightweight formal contracts
  (`Requires`/`Ensures`/`Unchanged`, `TR-n`, decision tables), Popperian falsification
  (`falsify-spec`, `spec-review`), `types → guards → tests`, in-CR traceability, and append-only
  Rulings.
- Native Antigravity plugin specification:
  - Manifest resides at `.antigravity-plugin/plugin.json` so root `skills/` stays directly
    reusable by future sibling host manifests (`.claude-plugin/plugin.json`,
    `gemini-extension.json`, etc.) without moving files.
  - `hooks.json` MUST reside at the plugin root (`./hooks.json`) because native Antigravity
    plugin discovery loads `<plugin_dir>/hooks.json` directly without staging `hooks/hooks.json`.
  - `rules/AGENTS.md` MUST stay strictly under Antigravity's `24,000`-byte per-file rule cap.
  - Hook stdout MUST emit strict camelCase protojson (`SessionStart` / `PreToolUse`), exit `0`,
    and fail open (`{}`) on unmarked repositories or parse/IO errors.
- `PreToolUse` hook MUST use `"decision": "force_ask"` and NEVER `"decision": "deny"`.
- Zero external runtime/npm dependencies for hooks, plugin validator, and tests: pure Node.js ESM
  (`.mjs`, Node >= 20, already available in `.github/workflows/verify.yml` and
  `.woodpecker/verify.yaml` on `alpine:3.20`) plus `git`.
- Backward compatibility: legacy `Isolation mode: single` in existing project `AGENTS.md` files
  is accepted as an exact alias for `branch`.
- Existing implemented CRs (`0001`–`0005`) remain frozen; `0003` has ONLY its `Status:` line
  updated to `superseded by 0006`. Specifically, `ADR-0008` supersedes `CR-0003` in full and
  supersedes the `template/`/`.agents/skills/`/`just new` distribution invariants of `CR-0004`
  (`INV-1`, `INV-2`) and `CR-0005` (`INV-1`, `INV-6`, `EDGE-6`), while leaving `CR-0004` and
  `CR-0005`'s process, semi-formal spec, and falsification rules active.
- Superpowers-inspired skill additions and behavioral upgrades (`systematic-debugging`,
  `finish-work`, `writing-good-tests.md`, upgraded `brainstorm-spec`, `spec-review` Part 2,
  `implement-from-spec` SDD-lite, `antigravity-tools.md`) are out of scope here and deferred to
  CR-0007.

## Contracts

### 1. Native plugin manifest (`.antigravity-plugin/plugin.json`)

```json
{
  "name": "popperpowers",
  "displayName": "Popperpowers",
  "version": "0.1.0",
  "description": "Spec-driven development with lightweight formal contracts, Popperian falsification, and verification gates.",
  "author": {
    "name": "Johan Liseborn"
  },
  "homepage": "https://github.com/superjudge/agent-process-framework",
  "repository": "https://github.com/superjudge/agent-process-framework",
  "license": "MIT",
  "keywords": [
    "skills",
    "formal-methods",
    "falsification",
    "design-by-contract",
    "workflows"
  ],
  "suggestedPrompts": [
    "Initialize popperpowers in this repository",
    "Let's spec a new feature or change request"
  ]
}
```

- _Requires (Pre):_ Valid UTF-8 JSON conforming to Antigravity's plugin manifest schema.
- _Ensures (Post):_ `agy plugin install` recognizes the repo root as the `popperpowers` plugin and
  loads `rules/AGENTS.md`, `skills/`, and `hooks.json`.
- _Unchanged (Frame):_ Does not create `.claude-plugin/`, `gemini-extension.json`, or other host
  manifests in this CR.

### 2. Canonical plugin rules (`rules/AGENTS.md`)

`rules/AGENTS.md` holds the canonical process rules (< 24,000 bytes) previously in root
`AGENTS.md`, updated with:

- **Explicit activation scope:** Full CR, isolation-mode, and `just verify` enforcement applies
  automatically ONLY when the active workspace root's `AGENTS.md` contains the trimmed marker
  line `Process: popperpowers`. In unmarked repositories, the agent MUST NOT invent `docs/specs/`
  or demand `just verify`; plugin skills (such as `init-project`) remain usable when explicitly
  requested.
- **Three isolation modes:** Declared via `Isolation mode: direct | branch | worktree` in the
  project's root `AGENTS.md` (`single` is accepted as an alias for `branch`; an omitted line in a
  marked repo defaults silently to `branch`, while an empty or unrecognized value defaults to
  `branch` with a warning):
  - `direct`: commits directly on `main`/`master` are permitted; `just verify` still gates
    completion.
  - `branch`: work lives on `cr/NNNN-short-title` or `chore/short-title` branched from `main`;
    merge/PR happens only when `just verify` is green; merged branches are deleted immediately.
  - `worktree`: isolated git worktree (`../<repo>-wt-NNNN`), main checkout stays on `main`;
    `just verify` passes inside the worktree; worktree and branch are removed upon merge.
- **Plugin-relative template references:** `rules/AGENTS.md` references plugin-owned templates
  via relative plugin paths (`../templates/spec-template.md`, `../templates/plan-template.md`)
  and states explicitly that these templates live inside the `popperpowers` plugin directory, NOT
  in the target project repository.

- _Requires (Pre):_ File size strictly `< 24,000` bytes.
- _Ensures (Post):_ Every marked repository inherits identical canonical process rules without
  duplicating them into project repositories.
- _Unchanged (Frame):_ Sizing tiers/escalators, `Status` lifecycle, Ruling ledger, enforcement
  hierarchy (`types → guards → tests`), `just verify` gate definition, and Popperian review
  discipline remain functionally unchanged.

### 3. Plugin-owned `templates/` directory

Single source of truth for templates, replacing `template/`, `docs/specs/0000-template.md`, and
`docs/plans/0000-template.md`:

- `templates/spec-template.md` (migrated from `docs/specs/0000-template.md`)
- `templates/plan-template.md` (migrated from `docs/plans/0000-template.md`)
- `templates/project-AGENTS.md` — thin ~15-line starter containing `Process: popperpowers`,
  `Isolation mode: <mode>`, and a `## Project notes` section.
- `templates/Justfile` — loud-fail `fmt` / `lint` / `build` / `test` / `verify` skeleton with
  `[doc: "..."]` attributes and commented stack blocks (exits 1 until configured).
- `templates/BACKLOG.md` — intro/format text with zero entries.
- `templates/SHORTCUTS.md` — `SC-<n>` schema with zero entries.
- `templates/gitignore` — standard editor/OS/build/secret ignores.

- _Requires (Pre):_ All 7 files exist under `templates/`.
- _Ensures (Post):_ `templates/BACKLOG.md` and `templates/SHORTCUTS.md` contain zero entries;
  `templates/Justfile` exits non-zero on `verify` in skeleton state.
- _Unchanged (Frame):_ Spec template sections (`INV-n`, `TR-n`, `EDGE-n`, decision tables,
  `ADR-nnnn`, `## Verification` traceability table) keep their CR-0005 contract.

### 4. Initialization skill (`skills/init-project/SKILL.md`)

Replaces `scripts/new-project.sh` for initializing new or existing repositories. All template
references in `skills/init-project/SKILL.md` use paths relative to `SKILL.md`
(`../../templates/...`).

- Frontmatter: `name: init-project`, clear single-purpose `description` covering new and existing
  repository setup for `popperpowers`.
- Procedure:
  1. Inspect target workspace root (`AGENTS.md`, `Justfile`, `docs/`, `.gitignore`, `.git/`).
  2. Determine `Isolation mode` (`direct | branch | worktree`; ask user if unspecified,
     recommending `branch` for multi-change repos or `direct` for small/simple repos).
  3. Create `AGENTS.md` from `../../templates/project-AGENTS.md` if absent. If `AGENTS.md`
     already exists:
     - If it starts with YAML frontmatter (`---\n...\n---`), insert missing marker/mode lines
       immediately AFTER the closing `---` delimiter (never before line 1).
     - Insert `Process: popperpowers` if missing.
     - If `Isolation mode:` is missing, insert `Isolation mode: <mode>`.
     - If `Isolation mode:` is already present and valid (`direct | branch | single | worktree`),
       preserve it unless the user asked to change it.
     - If `Isolation mode:` is present with an invalid/empty value, warn the user and ask whether
       to replace it with `<mode>` before overwriting that line.
     - Preserve all other existing prose verbatim.
  4. Create `docs/specs/` and `docs/plans/` directories if absent.
  5. Copy `../../templates/Justfile` → `Justfile`, `../../templates/BACKLOG.md` →
     `docs/BACKLOG.md`, `../../templates/SHORTCUTS.md` → `docs/SHORTCUTS.md`, and
     `../../templates/gitignore` → `.gitignore` ONLY when the destination file does not already
     exist.
  6. Do NOT copy `templates/spec-template.md` or `templates/plan-template.md` into the project.

- _Requires (Pre):_ Target workspace directory exists.
- _Ensures (Post):_ Target workspace has `Process: popperpowers` and (unless the user declined
  replacing a pre-existing invalid value) a valid `Isolation mode:` in `AGENTS.md`, plus
  `docs/specs/`, `docs/plans/`, `Justfile`, `docs/BACKLOG.md`, `docs/SHORTCUTS.md`, and
  `.gitignore`.
- _Unchanged (Frame):_ NEVER overwrites existing `Justfile`, `docs/BACKLOG.md`,
  `docs/SHORTCUTS.md`, `.gitignore`, existing `docs/specs/*.md`, existing YAML frontmatter in
  `AGENTS.md`, or existing user prose in `AGENTS.md`.

### 5. Lifecycle hooks (`hooks.json` and `hooks/*.mjs`)

Root `hooks.json`:

```json
{
  "popperpowers-orientation": {
    "SessionStart": [
      {
        "type": "command",
        "command": "node ./hooks/session-start.mjs",
        "timeout": 5
      }
    ]
  },
  "popperpowers-git-guard": {
    "PreToolUse": [
      {
        "matcher": "run_command",
        "hooks": [
          {
            "type": "command",
            "command": "node ./hooks/pre-tool-use.mjs",
            "timeout": 5
          }
        ]
      }
    ]
  }
}
```

#### `hooks/lib/workspace.mjs`

```js
export function detectWorkspace(payload, targetDirOverride)
// Returns:
// {
//   marked: boolean,
//   rootDir: string | null,
//   isolationMode: 'direct' | 'branch' | 'worktree',
//   rawIsolationMode: string | null,
//   invalidMode: boolean,
//   isGitRepo: boolean,
//   branch: string | null,
//   isWorktree: boolean
// }
```

- _Requires (Pre):_ `payload` is an object (or null/undefined); `targetDirOverride` is an optional
  string path (used when `git -C <dir>` targets another directory).
- _Ensures (Post):_ Resolves `baseDir` from
  `targetDirOverride ?? payload?.cwd ?? payload?.workspacePaths?.[0] ?? null`. If
  `git rev-parse --show-toplevel` succeeds from `baseDir`, `rootDir` is that toplevel
  (`isGitRepo: true`); otherwise `rootDir` falls back to `baseDir` (`isGitRepo: false`,
  `branch: null`, `isWorktree: false`). Reads `<rootDir>/AGENTS.md` if present; evaluates
  `marked`, `isolationMode`, `rawIsolationMode`, `invalidMode`, `branch`, and `isWorktree`
  (`GIT_DIR !== GIT_COMMON` and not a submodule).
- _Unchanged (Frame):_ Strictly read-only; never mutates filesystem or git state; catches all
  errors and returns `marked: false` rather than throwing.

#### `hooks/session-start.mjs`

- _Requires (Pre):_ Reads stdin JSON payload (`cwd`, `workspacePaths`).
- _Ensures (Post):_
  - If `!ws.marked` or stdin fails to parse: prints `{}` and exits `0`.
  - If `ws.marked`: scans `<rootDir>/docs/specs/*.md` (when directory exists) for lines matching
    `/^Status:\s*(draft|approved)\b/im` (handling trailing HTML comments), formats a concise
    status message (<= 5 lines: plugin/mode, git branch/worktree or `(not a git repo)` state,
    open `draft`/`approved` CR summary showing up to 3 filenames plus `(+N more)` if more exist,
    and any `invalidMode` fallback warning), prints
    `{"injectSteps":[{"systemMessage":{"systemMessage":"..."}}]}` and exits `0`.
- _Unchanged (Frame):_ Strictly read-only; emits zero non-JSON output on stdout.

#### `hooks/pre-tool-use.mjs`

```js
export function extractGitInvocations(commandLine, baseDir)
// Parses shell segments outside quotes/comments (including `( ... )`, `{ ... }`, `$(...)`,
// and backticks) and extracts every git invocation as:
// Array<{ subcommand: string | null, isDryRun: boolean, destructiveKind: string | null,
//         gitCArg: string | null }>
// where gitCArg accumulates all `-C <dir>` flags left-to-right from baseDir.
```

- _Requires (Pre):_ Reads stdin JSON payload with `toolCall.name`, `toolCall.args.CommandLine`,
  `cwd`, `workspacePaths`.
- _Ensures (Post):_
  - If `toolCall.name !== "run_command"`, `!CommandLine`, or stdin parse fails: prints `{}` and
    exits `0`.
  - Calls `extractGitInvocations(CommandLine, payload.cwd ?? payload.workspacePaths?.[0])` to
    inspect EVERY git invocation in the command line (including compound chains `&&`, `||`, `;`,
    `|`, newlines, `{ ... }`, `( ... )` subshells, and `$(...)` / backtick substitutions).
  - For each invocation independently:
    - Resolves workspace against `inv.gitCArg` when present, else `payload.cwd` /
      `payload.workspacePaths[0]`.
    - Skips the invocation if `!ws.marked`.
    - If `inv.destructiveKind !== null`: immediately prints
      `{"decision":"force_ask","reason":"..."}` and exits `0`.
    - If `inv.subcommand === "commit"` and `!inv.isDryRun` and `ws.isolationMode !== "direct"` and
      `ws.branch` is `"main"` or `"master"`: immediately prints
      `{"decision":"force_ask","reason":"..."}` and exits `0`.
  - If no invocation triggers a guard, prints `{}` and exits `0`.
  - NEVER emits `"decision": "deny"`.
- _Unchanged (Frame):_ Strictly read-only; never flags quoted strings inside non-git commands
  (`echo "git commit"`) or argument values (`git log --grep="git push --force"`).

### 6. Legacy removal, self-hosting cutover, and minimal doc updates

- Remove `template/`, `scripts/new-project.sh`, `scripts/sync-template.sh`,
  `scripts/check-template-sync.sh`, `.agents/skills/`, `docs/specs/0000-template.md`, and
  `docs/plans/0000-template.md`.
- Replace root `AGENTS.md` with this repository's thin project `AGENTS.md`
  (`Process: popperpowers`, `Isolation mode: branch`, repo verification notes, plus fallback note
  pointing to `rules/AGENTS.md` for sessions opened without the plugin installed).
- Add `.agents/skills.json` (`{"entries":[{"path":"skills"}]}`) for local discovery without
  copying `skills/`.
- Update existing skills (`brainstorm-spec`, `falsify-spec`, `implement-from-spec`, `spec-review`,
  and `retrospective` under `skills/`) minimally ONLY for moved paths (e.g.,
  `../../templates/spec-template.md`, `../../templates/plan-template.md` relative to each
  `SKILL.md`, and `rules/AGENTS.md` vs. project `AGENTS.md`) — zero CR-0007 behavioral rewrites.
- Update `README.md` for `popperpowers` plugin installation (`agy plugin install`), `init-project`,
  3 isolation modes, hooks, and updated repo layout.
- Update `docs/specs/0003-template-staging-area.md` Status line ONLY to
  `Status: superseded by 0006`.
- Update `docs/BACKLOG.md` to remove the obsolete generator-smoke-test backlog entry.

### 7. Validator (`scripts/validate-plugin.mjs`) and `Justfile` gate

- `scripts/validate-plugin.mjs`:
  - _Requires (Pre):_ Run from repository root under Node >= 20.
  - _Ensures (Post):_ Exits `0` iff ALL hold (else prints clear diagnostic per failure and exits
    non-zero):
    1. `.antigravity-plugin/plugin.json` parses as JSON with non-empty `name` (`"popperpowers"`).
    2. `hooks.json` parses as JSON; every command script path (`./hooks/...`) exists on disk.
    3. `rules/AGENTS.md` exists and `Buffer.byteLength(...) < 24000`.
    4. Every directory `skills/<dir>/SKILL.md` has valid YAML frontmatter with `name === <dir>` and
       non-empty `description`.
    5. `.agents/skills.json` parses as JSON with `entries` pointing to `skills`.
    6. All 7 required files in `templates/` exist, and `templates/BACKLOG.md` and
       `templates/SHORTCUTS.md` contain zero entry items.
    7. Legacy paths (`template/`, `.agents/skills/`, `scripts/new-project.sh`,
       `scripts/sync-template.sh`, `scripts/check-template-sync.sh`,
       `docs/specs/0000-template.md`, `docs/plans/0000-template.md`) do NOT exist.
- `Justfile` recipes:
  - `fmt`: `npx --yes prettier --check .`
  - `lint`: `npx --yes markdownlint-cli .` and `node scripts/validate-plugin.mjs`
  - `build`: `node --check` over `hooks/session-start.mjs`, `hooks/pre-tool-use.mjs`,
    `hooks/lib/workspace.mjs`, and `scripts/validate-plugin.mjs`
  - `test`: `node --test tests/*.test.mjs` and offline `lychee` link check
  - `verify`: chains `fmt` → `lint` → `build` → `test`
  - Removes `new`, `template-sync`, and `sync-template` recipes.

## Domain model & state

This change introduces no new CR lifecycle states
(`draft → approved → implemented | superseded by NNNN` is unchanged, so `TR-n` is omitted). Hook
and marker evaluation uses exact predicates:

- **Vocabulary & predicates:**
  - `marked(rootDir)`: `true` iff `<rootDir>/AGENTS.md` exists and contains at least one line
    matching `/^\s*Process:\s*popperpowers\s*$/` (trimmed exact token match, case-sensitive).
  - `rawIsolationMode(rootDir)`: captured trimmed string `<val>` from the first line in
    `<rootDir>/AGENTS.md` matching `/^\s*Isolation mode:[ \t]*(.*)$/`, or `null` if no
    `Isolation mode:` line is present. (Empty `Isolation mode:` yields `rawIsolationMode = ""`.)
  - `isolationMode(rootDir)`:
    - `"direct"` → `"direct"`
    - `"branch"` or `"single"` → `"branch"`
    - `"worktree"` → `"worktree"`
    - `null` → `"branch"` (`invalidMode: false`)
    - any other string (including `""`, `"invalid mode"`, `"foo/bar"`) → `"branch"`
      (`invalidMode: true`).
  - `targetBranch(dir)`: output of `git -C <dir> symbolic-ref --short HEAD` (or
    `git -C <dir> branch --show-current` when attached), or `null` when detached HEAD or not a git
    repo.
  - **Git invocation parsing (`extractGitInvocations(commandLine, baseDir)`):**
    1. Splits `CommandLine` into shell segments on unquoted `;`, `&&`, `||`, `|`, `\n`, `(`, `)`,
       `{`, `}`, and recursively parses command substitutions `$(...)` / backticks outside single
       quotes, while ignoring `#` comments outside quotes.
    2. Tokenizes each segment preserving quoted argument strings as single unquoted-value strings
       (tracking whether token 0 was unquoted or literally `"git"`/`git`, never matching a quoted
       argument like `"git commit"` after `echo` as a command).
    3. Skips optional leading `VAR=val` env assignments (only when token 0 is an unquoted `KEY=VAL`
       before `git`). When the command token basename is `git`, consumes known `git` global flags
       before the subcommand:
       - Value-consuming global flags (next token or `=val` is the flag argument): `-C`, `-c`,
         `--git-dir`, `--work-tree`, `--namespace`, `--super-prefix`, `--config-env`,
         `--exec-path`. Accumulates every `-C <dir>` / `-C<dir>` left-to-right via
         `path.resolve(accDir, dir)` starting from `baseDir` (matching Git's own resolution),
         storing the final resolved path as `gitCArg`.
       - Zero-arg global flags: `-p`, `--paginate`, `-P`, `--no-pager`, `--no-replace-objects`,
         `--bare`, `--literal-pathspecs`, `--glob-pathspecs`, `--noglob-pathspecs`,
         `--icase-pathspecs`, `--no-optional-locks`, `--no-advice`.
       - First remaining non-flag token is `subcommand`.
    4. Separates subcommand option flags from option-value arguments and positional args: stops flag
       parsing at `--`; skips the following token for subcommand value flags (for `commit`: `-m`,
       `--message`, `-F`, `--file`, `-C`, `--reuse-message`, `-c`, `--reedit-message`, `--fixup`,
       `--squash`, `--author`, `--date`, `--cleanup`, `--pathspec-from-file`, `-t`, `--template`,
       `-S`, `--gpg-sign`, `--trailer`; for `push`: `-o`, `--push-option`, `--receive-pack`,
       `--exec`, `--repo`; for `clean`: `-e`, `--exclude`); ignores `--opt=val` value text for
       flag matching; and decomposes short-flag clusters (single `-` followed by multiple letters,
       not `--`, e.g. `-fu` → `-f`, `-u`; `-nf` → `-n`, `-f`) into individual option flags.
  - `isDryRun(inv)`: checks ONLY parsed subcommand option flags (never option-value arguments or
    tokens after `--`):
    - For `subcommand === "commit"`: `true` iff `--dry-run` is present (NEVER `-n`, because
      `git commit -n` means `--no-verify` and creates a real commit).
    - For `subcommand === "push"` or `subcommand === "clean"`: `true` iff `--dry-run` or `-n` is
      present.
  - `destructiveGitOp(inv)`: inspects ONLY parsed subcommand option flags and positional args
    (never option-value arguments):
    1. `push` when `!isDryRun(inv)` and option flags contain `-f`, `--force`, `--force-with-lease`
       (or `--force-with-lease=...`), or positional args contain a refspec beginning with `+`,
    2. `worktree` with first positional sub-arg `remove` and option flags `-f` or `--force`,
    3. `reset` with option flag `--hard`,
    4. `clean` when `!isDryRun(inv)` and option flags contain `-f` or `--force` (including bundles
       like `-fd`, `-fx`, `-df`).
  - `mainBranchCommit(inv, ws)`: true iff `inv.subcommand === "commit"`, `!isDryRun(inv)`,
    `ws.marked === true`, `ws.isolationMode !== "direct"`, and
    `(ws.branch === "main" || ws.branch === "master")`.

## Invariants

- INV-1: `.antigravity-plugin/plugin.json` and root `hooks.json` conform to Antigravity's native
  plugin layout (`name: "popperpowers"`), `hooks.json` lives at the plugin root, and every hook
  command path resolves inside the plugin.
- INV-2: `rules/AGENTS.md` is strictly `< 24,000` bytes so Antigravity never truncates the canonical
  ruleset.
- INV-3: Both `session-start.mjs` and `pre-tool-use.mjs` activate ONLY when `marked(rootDir)` is
  true, fail open (`{}`, exit `0`) on unmarked directories or malformed/empty stdin JSON, and
  degrade gracefully without throwing on non-git directories (`isGitRepo: false`, `branch: null`).
- INV-4: `pre-tool-use.mjs` NEVER emits `"decision": "deny"`; every guard emits
  `"decision": "force_ask"` with a clear `reason`, or `{}`.
- INV-5: Isolation mode resolution maps `direct → direct`, `branch | single → branch`,
  `worktree → worktree`, missing → `branch` (`invalidMode: false`), and any unrecognized/empty
  value → `branch` (`invalidMode: true`); `git commit` on `main`/`master` triggers `force_ask` iff
  `marked && isolationMode !== "direct"`.
- INV-6: `skills/init-project/SKILL.md` never overwrites existing `Justfile`, `docs/BACKLOG.md`,
  `docs/SHORTCUTS.md`, `.gitignore`, `docs/specs/*.md`, YAML frontmatter in `AGENTS.md`, or
  existing prose inside `AGENTS.md`, and never copies `spec-template.md` or `plan-template.md`
  into target repositories.
- INV-7: Legacy staging and duplication (`template/`, `.agents/skills/`, `scripts/new-project.sh`,
  `scripts/sync-template.sh`, `scripts/check-template-sync.sh`, `docs/specs/0000-template.md`,
  `docs/plans/0000-template.md`) are completely removed, and `.agents/skills.json` points directly
  at `skills`.
- INV-8: All hooks, validators, and automated tests use zero external npm/system packages beyond
  Node.js >= 20 and `git`, and every check runs via `just verify`.

## Edge cases

Decision table for `pre-tool-use.mjs` and `session-start.mjs` (`run_command` / startup):

| ID     | Marker (`Process: popperpowers`) | Isolation mode | Context / Command                             | `session-start.mjs`            | `pre-tool-use.mjs` |
| ------ | -------------------------------- | -------------- | --------------------------------------------- | ------------------------------ | ------------------ |
| —      | present                          | `branch`       | `git commit` on `cr/0006-foo`                 | orientation JSON               | `{}`               |
| EDGE-1 | absent (unmarked repo)           | any            | `git commit` on `main` or `git push --force`  | `{}`                           | `{}`               |
| EDGE-2 | present                          | `direct`       | `git commit` on `main` or `master`            | orientation JSON               | `{}`               |
| EDGE-3 | present                          | `branch`       | `git commit` on `main` or `master`            | orientation JSON               | `force_ask`        |
| EDGE-4 | present                          | `single`       | `git commit` on `main` or `master`            | orientation JSON (`branch`)    | `force_ask`        |
| EDGE-5 | present                          | `worktree`     | `git commit` on `main` or `master`            | orientation JSON               | `force_ask`        |
| EDGE-6 | present                          | `direct`       | `git push -fu` / `reset --hard` / `clean -fd` | orientation JSON               | `force_ask`        |
| EDGE-7 | present                          | invalid/empty  | `git commit` on `main` (`invalid mode`, `""`) | orientation + mode warning     | `force_ask`        |
| EDGE-8 | present                          | omitted        | `git commit` on `main`                        | orientation (`branch` default) | `force_ask`        |

Additional single-axis edge cases:

- EDGE-9: Non-destructive or false-positive lookalikes (`git commit --dry-run`, `echo "git commit"`,
  `git log --grep="git push --force"`, `git clean -n`, `git clean -nf`, `git push -n --force`) →
  `pre-tool-use.mjs` outputs `{}` (exit 0).
- EDGE-10: Compound shell chains, subshells, global flags, and commit flag traps
  (`git add . && git commit -m "x"`, `(git commit -m "x")`, `git commit -n -m "bypass"`,
  `git commit -m "--dry-run"`, `git commit --dry-run -m "a" && git commit -m "b"`,
  `git -c user.name=A commit -m "x"` on `main` in `branch` mode, or
  `git -C /unmarked status && git commit -m "x"` from a marked repo on `main`) → `pre-tool-use.mjs`
  inspects every invocation independently and outputs `force_ask`.
- EDGE-11: Cross-directory command `git -C "/path/with spaces/other-repo" commit -m "x"` or
  chained `-C` flags (`git -C /path/to/repo -C subdir commit -m "x"`) → `pre-tool-use.mjs`
  accumulates `-C` paths left-to-right, evaluates `marked`, `isolationMode`, and `branch` in that
  resolved directory, and handles quoted paths and `+refs/...` refspecs.
- EDGE-12: Marked non-git directory (with `AGENTS.md` marker, no `.git`) or detached `HEAD` →
  hooks degrade gracefully without throwing (`isGitRepo` / `branch: null`, `session-start.mjs`
  reports `(not a git repo)` / `(detached HEAD)`, `pre-tool-use.mjs` skips `mainBranchCommit` and
  still guards `destructiveGitOp` when `marked`).
- EDGE-13: Malformed, empty, or missing stdin JSON, or non-`run_command` tool call → hooks output
  `{}` and exit `0`.
- EDGE-14: `init-project` run on an existing repository that already has `AGENTS.md` (with or
  without YAML frontmatter), `Justfile`, `.gitignore`, `docs/BACKLOG.md`, and
  `docs/specs/0001-existing.md` → inserts marker/mode after any frontmatter without clobbering
  frontmatter, existing files, or specs (and prompts before overwriting an invalid
  `Isolation mode:`).
- EDGE-15: `rules/AGENTS.md` >= 24,000 bytes, malformed `plugin.json`/`hooks.json`, missing hook
  script path, mismatched `SKILL.md` frontmatter `name`, or lingering legacy `template/` or
  `0000-template.md` path → `node scripts/validate-plugin.mjs` (`just lint` / `just verify`)
  exits non-zero naming the defect.
- EDGE-16: `templates/Justfile` in skeleton state exits non-zero on `just verify` until configured.

## Architectural decisions

- ADR-0008: Distribute the framework as the `popperpowers` native Antigravity plugin from the repo
  root with plugin-owned `templates/`, superseding `CR-0003` (`ADR-0004`) in full and the
  `template/`/`.agents/skills/`/`just new` distribution clauses of `CR-0004` and `CR-0005`.
  - Context: Copying full `AGENTS.md`, `skills/`, and templates into every repo caused manual
    sync burden, accidental process edits, and duplicate staging machinery (`template/`,
    `.agents/skills/`). Antigravity natively discovers `.antigravity-plugin/plugin.json`,
    `rules/AGENTS.md`, `skills/`, and root `hooks.json`.
  - Consequences: Process updates propagate automatically when updating the plugin; project repos
    carry only thin config/notes/history; `CR-0003` is marked `superseded by 0006`; root layout
    remains ready for sibling multi-host manifests in a future CR.
- ADR-0009: Gate global plugin enforcement on an explicit project marker (`Process: popperpowers`)
  and three isolation modes (`direct` | `branch` | `worktree`) declared in each project's thin
  `AGENTS.md`.
  - Context: A globally installed plugin loads in every workspace, including third-party or
    experimental repos, while small single-owner repos need lightweight verification without
    branch/worktree ceremony.
  - Consequences: Unmarked repos incur zero process interference; marked repos explicitly opt into
    `direct`, `branch` (aliasing legacy `single`), or `worktree` isolation.
- ADR-0010: Implement native Antigravity lifecycle hooks (`SessionStart` orientation and
  `PreToolUse` `force_ask` guards) in zero-dependency Node.js ESM (`.mjs`), never hard-denying
  user actions.
  - Context: Relying solely on prose rules fails silently on `main` commits or force-pushes, while
    hard `"deny"` rules block legitimate overrides. Pure Node.js ESM runs identically locally and in
    CI without adding runtime dependencies.
  - Consequences: Hooks provide deterministic startup orientation and confirmation prompts while
    failing open on errors and keeping `"deny"` unused.

## Non-goals

- Superpowers-inspired skill additions and behavioral upgrades (`systematic-debugging`,
  `finish-work`, `writing-good-tests.md`, upgraded `brainstorm-spec`, `spec-review` Part 2,
  `implement-from-spec` SDD-lite, `antigravity-tools.md`) — deferred to CR-0007.
- Non-Antigravity plugin manifests (`.claude-plugin/`, `gemini-extension.json`, `.opencode/`,
  Lumo adapters).
- `Stop`, `PostToolUse`, or `PreInvocation` hooks.
- Hard-blocking (`"decision": "deny"`) git commands in `PreToolUse`.
- Editing frozen implemented CRs `0001`, `0002`, `0004`, `0005` (or anything in `0003` beyond its
  `Status` line).

## Open questions

None.

## Amendments

- 2026-12-17: Ruling — added `.prettierignore` excluding frozen implemented CRs `0004` and `0005`
  because Prettier 3.8.1 flags one blank-line difference in each while `rules/AGENTS.md` and
  `CR-0006 Non-goals` forbid editing implemented CRs. Cost-if-wrong: trivial one-file revert; all
  active files remain strictly formatted and checked by `just fmt`.

## Verification

- `just verify` green (`fmt` Prettier + `lint` markdownlint & `validate-plugin.mjs` + `build`
  `node --check` + `test` `node --test tests/*.test.mjs` & offline `lychee`).
- Automated `node --test` suite exercises `detectWorkspace`, `extractGitInvocations`,
  `session-start.mjs`, `pre-tool-use.mjs`, `validate-plugin.mjs`, and `templates/Justfile`
  loud-fail behavior across temporary git repos and worktrees.
- Fresh read-only `spec-review` critique against `INV-1`..`INV-8`, `EDGE-1`..`EDGE-16`, and
  traceability before flipping `Status` to `implemented`.

### Traceability

| ID      | Enforced at (type/guard/code)                                                             | Verified by (test/check)                                                                                | Status   |
| ------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | -------- |
| INV-1   | `.antigravity-plugin/plugin.json`, `hooks.json`, `scripts/validate-plugin.mjs`            | `tests/validate-plugin.test.mjs` (`INV-1/INV-7/INV-8` live repo + `INV-1/INV-2/INV-7/EDGE-15`)          | verified |
| INV-2   | `rules/AGENTS.md` (10,678 B < 24,000 B), `scripts/validate-plugin.mjs` (`MAX_RULE_BYTES`) | `tests/validate-plugin.test.mjs` (`INV-2/EDGE-15`, `INV-2/Slice 1`)                                     | verified |
| INV-3   | `hooks/lib/workspace.mjs`, `hooks/session-start.mjs`, `hooks/pre-tool-use.mjs`            | `tests/hooks.test.mjs` (`INV-3/EDGE-1`, `INV-3/EDGE-12`, `INV-3/EDGE-13`)                               | verified |
| INV-4   | `hooks/pre-tool-use.mjs` (`evaluatePreToolUse` emits only `force_ask` or `{}`)            | `tests/hooks.test.mjs` (`INV-4/EDGE-6`, `INV-4 property check`)                                         | verified |
| INV-5   | `hooks/lib/workspace.mjs` (`resolveIsolationMode`), `hooks/pre-tool-use.mjs`              | `tests/hooks.test.mjs` (`INV-5/EDGE-2..5`, `INV-5/EDGE-7..8`)                                           | verified |
| INV-6   | `skills/init-project/SKILL.md:32-77`                                                      | Direct doc check of `init-project` steps 3–6 + `tests/validate-plugin.test.mjs` frontmatter check       | verified |
| INV-7   | `.agents/skills.json`, `scripts/validate-plugin.mjs` (`LEGACY_PATHS`)                     | `tests/validate-plugin.test.mjs` (`INV-7/EDGE-15`, `INV-1/INV-7/INV-8` live repo)                       | verified |
| INV-8   | `hooks/**/*.mjs`, `scripts/validate-plugin.mjs`, `tests/*.test.mjs`, `Justfile`           | `just verify` (`node --check` + `node --test` + zero `package.json`) & `tests/validate-plugin.test.mjs` | verified |
| EDGE-1  | `hooks/session-start.mjs`, `hooks/pre-tool-use.mjs` (`!ws.marked` gate)                   | `tests/hooks.test.mjs` (`CR-0006 INV-3/EDGE-1`)                                                         | verified |
| EDGE-2  | `hooks/pre-tool-use.mjs` (`ws.isolationMode !== "direct"`)                                | `tests/hooks.test.mjs` (`CR-0006 INV-5/EDGE-2`)                                                         | verified |
| EDGE-3  | `hooks/pre-tool-use.mjs` (`evaluatePreToolUse`)                                           | `tests/hooks.test.mjs` (`CR-0006 INV-5/EDGE-3/EDGE-4`)                                                  | verified |
| EDGE-4  | `hooks/lib/workspace.mjs` (`single` → `branch` alias)                                     | `tests/hooks.test.mjs` (`CR-0006 INV-5/EDGE-3/EDGE-4`)                                                  | verified |
| EDGE-5  | `hooks/lib/workspace.mjs` (`isWorktree`), `hooks/pre-tool-use.mjs`                        | `tests/hooks.test.mjs` (`CR-0006 INV-5/EDGE-5`)                                                         | verified |
| EDGE-6  | `hooks/pre-tool-use.mjs` (`destructiveKind`)                                              | `tests/hooks.test.mjs` (`CR-0006 INV-4/EDGE-6`)                                                         | verified |
| EDGE-7  | `hooks/lib/workspace.mjs` (`invalidMode`), `hooks/session-start.mjs`                      | `tests/hooks.test.mjs` (`CR-0006 INV-5/EDGE-7/EDGE-8`)                                                  | verified |
| EDGE-8  | `hooks/lib/workspace.mjs` (`rawIsolationMode === null`)                                   | `tests/hooks.test.mjs` (`CR-0006 INV-5/EDGE-7/EDGE-8`)                                                  | verified |
| EDGE-9  | `hooks/pre-tool-use.mjs` (`splitShellSegments`, `isDryRun`)                               | `tests/hooks.test.mjs` (`CR-0006 EDGE-9`)                                                               | verified |
| EDGE-10 | `hooks/pre-tool-use.mjs` (`extractGitInvocations`, subcommand value flags)                | `tests/hooks.test.mjs` (`CR-0006 EDGE-10`)                                                              | verified |
| EDGE-11 | `hooks/pre-tool-use.mjs` (left-to-right `-C` accumulation)                                | `tests/hooks.test.mjs` (`CR-0006 EDGE-11`)                                                              | verified |
| EDGE-12 | `hooks/lib/workspace.mjs` (`isGitRepo`/`branch: null`), `hooks/session-start.mjs`         | `tests/hooks.test.mjs` (`CR-0006 INV-3/EDGE-12`)                                                        | verified |
| EDGE-13 | `hooks/session-start.mjs`, `hooks/pre-tool-use.mjs` (stdin fail-open)                     | `tests/hooks.test.mjs` (`CR-0006 INV-3/EDGE-13`)                                                        | verified |
| EDGE-14 | `skills/init-project/SKILL.md:32-64`                                                      | Direct doc check of `init-project` YAML-frontmatter/non-overwrite rules + `validate-plugin` skill test  | verified |
| EDGE-15 | `scripts/validate-plugin.mjs` (`validatePlugin`)                                          | `tests/validate-plugin.test.mjs` (`INV-1/INV-2/INV-7/EDGE-15`, `INV-7/EDGE-15`)                         | verified |
| EDGE-16 | `templates/Justfile` (`FATAL:` loud-fail recipes)                                         | `tests/validate-plugin.test.mjs` (`CR-0006 EDGE-16`: temp-dir `just verify` fails loudly)               | verified |

## Slice plan

1. **Plugin core, templates, `init-project`, and validator:** create
   `.antigravity-plugin/plugin.json`, `rules/AGENTS.md`, `templates/*`,
   `skills/init-project/SKILL.md`, and `scripts/validate-plugin.mjs` + validator tests.
2. **Lifecycle hooks and test suite:** implement `hooks.json`, `hooks/lib/workspace.mjs`,
   `hooks/session-start.mjs`, `hooks/pre-tool-use.mjs`, and `tests/hooks.test.mjs` covering
   `EDGE-1`..`EDGE-13`.
3. **Self-hosting cutover and legacy cleanup:** add `.agents/skills.json`, replace root `AGENTS.md`,
   update the 5 existing skills minimally for new paths, update `README.md`, `docs/BACKLOG.md`,
   `CR-0003` (`superseded by 0006`), and `Justfile`; remove `template/`, `.agents/skills/`,
   `docs/specs/0000-template.md`, `docs/plans/0000-template.md`, and legacy scripts; run
   `just verify`, complete traceability, run `spec-review`, and flip `Status: implemented`.
