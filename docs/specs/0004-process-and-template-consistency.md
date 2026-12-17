# 0004 — Process, generator, and template consistency cleanup

Status: implemented
Date: 2026-12-17
Author: Johan Liseborn

## Problem

After CR-0002 (sizing ladder and process refinements), CR-0003 (`template/` staging cutover), and
PR #4 (`.agents/skills/` mirror), several small inconsistencies and one mechanical gate hole remain
across the repository:

1. `scripts/check-template-sync.sh` compares only file _listings_ between `skills/` and
   `template/skills/`, not file _contents_. A direct edit inside `template/skills/*/SKILL.md` passes
   `just verify`, violating CR-0003 `EDGE-2`.
2. `Justfile`'s `new` recipe accepts only `NAME HOST`, hiding the optional `[single|worktree]` third
   argument that `scripts/new-project.sh` already implements.
3. CR-0001 (`docs/specs/0001-woodpecker-ci.md`) is still `Status: approved` with an unresolved base
   image question (`bookworm` vs. `trixie`, while `.woodpecker/verify.yaml` uses `alpine:3.20`) and
   an invariant (`INV-2`) requiring generated projects to ship CI workflows — which CR-0003 dropped
   without recording a superseding decision.
4. Process docs disagree on paths (`specs/` and `specs/retros/` in `AGENTS.md`,
   `skills/brainstorm-spec/SKILL.md`, and `docs/plans/0000-template.md` vs. `docs/specs/` and
   `docs/retros/` everywhere else) and on the `SHORTCUTS.md` entry schema (`### SHORT-<n>` blocks in
   live `docs/SHORTCUTS.md` vs. single-line `- YYYY-MM-DD:` bullets in `template/docs/SHORTCUTS.md`).
5. The repo root lacks a `.gitignore` (leaving `.lumo/` perpetually untracked in `git status`), and
   `README.md`, `template/lumo/*`, and `docs/BACKLOG.md` carry pre-CR-0002/0003 prose.

## Constraints

- Fundamental principles stay intact: one gate (`just verify`), external/mechanical enforcement, no
  TDD, enumerated specs, CR as the unit of work.
- Generator stays dependency-free bash drawing exclusively from `template/` (CR-0003 `ADR-0004`).
- `just new NAME HOST` remains backward-compatible (two arguments continue to default to `single`).
- Live canon (`AGENTS.md`, `skills/`, `docs/specs/0000-template.md`, `docs/plans/0000-template.md`)
  remains the single source of truth synced into `template/` and `.agents/skills/` via
  `just sync-template`.

## Contracts

- `scripts/check-template-sync.sh`:
  - Replace the listing-only diff between `skills/` and `template/skills/` with a full recursive
    content-and-structure comparison (`diff -r skills template/skills >/dev/null 2>&1`), matching the
    `.agents/skills/` check.
- `Justfile`:
  - Update the `new` recipe signature and invocation to:

    ```just
    [doc: "Create a new project from this template (MODE: single | worktree)"]
    new NAME HOST MODE="single":
        @bash scripts/new-project.sh {{NAME}} {{HOST}} {{MODE}}
    ```

- Canonical spec/retro paths (`docs/specs/`, `docs/retros/`):
  - `AGENTS.md`: replace `specs/0000-template.md`, ``in `specs/` ``, and `` `specs/retros/` `` with
    `docs/specs/0000-template.md`, ``in `docs/specs/` ``, and `` `docs/retros/` ``.
  - `skills/brainstorm-spec/SKILL.md`: replace `specs/` references with `docs/specs/`, and update
    "threshold" wording in frontmatter to "sizing ladder".
  - `skills/implement-from-spec/SKILL.md`: update "threshold rules" in frontmatter to "sizing rules".
  - `docs/plans/0000-template.md`: replace `Linked CR: specs/NNNN-<short-title>.md` with
    `Linked CR: docs/specs/NNNN-<short-title>.md`.
  - Sync all live-canonical edits into `template/` and `.agents/skills/` via `just sync-template`.
- `docs/SHORTCUTS.md` and `template/docs/SHORTCUTS.md`:
  - Both adopt the formal structured block schema using `SC-<n>` identifiers:

    ```markdown
    ### SC-<n>: <title>

    - Taken: YYYY-MM-DD, during <CR or context>
    - Why now is wrong:
    - Revisit when: <concrete trigger>
    - Impact if never revisited: <worst case>
    ```

  - `template/docs/SHORTCUTS.md` remains entry-free (CR-0003 `INV-3`).
- Root `.gitignore`:
  - New file at repo root ignoring `.lumo/` and common OS/editor artifacts (`.DS_Store`,
    `Thumbs.db`, `*.swp`, `*~`, `.idea/`, `.vscode/`).
- `docs/specs/0001-woodpecker-ci.md`:
  - Append amendment closing the base-image open question (`alpine:3.20`) and noting that `INV-2`
    and the generator CI-copy contract are superseded by CR-0003 and CR-0004 (`ADR-0005`).
  - Clear the Open questions section and move Status from `approved` to `implemented`.
- `README.md`, `template/lumo/{SKILL.md,plugin.json,memory.md}`, and `docs/BACKLOG.md`:
  - `README.md`: update Layout (`template/`, `.agents/skills/`, `scripts/sync-template.sh`,
    `scripts/check-template-sync.sh`), `just verify` stages (`fmt` + `lint` + `build` + `test`),
    `just new NAME HOST [single|worktree]` usage, sizing-ladder summary, and GitHub/Codeberg CI
    note.
  - `template/lumo/{SKILL.md,plugin.json,memory.md}`: replace "spec threshold (by examples)" prose
    with the three-tier sizing ladder.
  - `docs/BACKLOG.md`: remove the resolved "Document/decide what generated projects should contain"
    entry (settled by CR-0003 and CR-0004).

## Invariants

- INV-1: `just verify` fails on _any_ content or structural divergence between `skills/` and
  `template/skills/` (including direct edits inside `template/skills/`).
- INV-2: `just new NAME HOST` defaults to `Isolation mode: single`; `just new NAME HOST worktree`
  emits `Isolation mode: worktree`; any other `MODE` value exits non-zero.
- INV-3: No live or staged process doc (`AGENTS.md`, `skills/**`, `docs/plans/0000-template.md`,
  `template/AGENTS.md`, `template/skills/**`, `template/docs/plans/0000-template.md`) references
  top-level `specs/` or `specs/retros/` instead of `docs/specs/` and `docs/retros/`.
- INV-4: Generated projects contain no CI workflow directories (`.github/` or `.woodpecker/`) for
  any supported host.
- INV-5: `docs/SHORTCUTS.md` and `template/docs/SHORTCUTS.md` declare the identical `### SC-<n>`
  entry format, and `template/docs/SHORTCUTS.md` contains zero entries.
- INV-6: `.lumo/` in the repo root is ignored by git and does not pollute `git status`.

## Edge cases

- EDGE-1: Direct edit to an existing file under `template/skills/*/SKILL.md` (with unchanged file
  listing) → `scripts/check-template-sync.sh` and `just verify` fail with a `DRIFT` diagnostic;
  running `just sync-template` restores green.
- EDGE-2: Adding or deleting a file under `skills/` or `template/skills/` → `check-template-sync.sh`
  still fails with a `DRIFT` diagnostic (CR-0003 `EDGE-3` preserved).
- EDGE-3: `just new proj claude` (2 arguments) → succeeds with `Isolation mode: single`.
- EDGE-4: `just new proj claude worktree` (3 arguments) → succeeds with `Isolation mode: worktree`.
- EDGE-5: `just new proj claude invalid` → exits non-zero without creating `proj/`.
- EDGE-6: Generated project for any host (`claude`, `opencode`, `antigravity`, `lumo`) contains no
  `.github/` or `.woodpecker/` directory, contains `docs/SHORTCUTS.md` with `SC-<n>` format and zero
  entries, and has no bare `specs/` path references in its copied process docs.

## Architectural decisions

- ADR-0005: Generated projects do not ship CI workflow files; CI configuration is stack-dependent
  and owned by the generated project (superseding CR-0001 `INV-2` and generator CI-copy contract).
  - Context: CR-0003 introduced a loud-fail skeleton `template/Justfile` because the generator does
    not know a new project's language toolchain; shipping this repo's markdown-only `.github/` or
    `.woodpecker/` pipelines into arbitrary Rust/Go/TS projects would produce broken or misleading
    CI out of the box.
  - Consequences: `template/` stays stack-agnostic and free of CI files; CR-0001's `ADR-0001` and
    `ADR-0002` continue to govern this repo's own CI, while generated projects add platform CI when
    they define their real `Justfile` recipes.

## Non-goals

- Integrating generator smoke tests into `just verify` (remains tracked in `docs/BACKLOG.md` for a
  dedicated CR).
- Adding CI workflow skeletons to `template/`.
- Syncing `docs/SHORTCUTS.md` automatically via `scripts/sync-template.sh` (live `docs/SHORTCUTS.md`
  may accumulate repo entries while `template/docs/SHORTCUTS.md` must stay entry-free).

## Open questions

None.

## Verification plan

- `just verify` green (prettier `fmt`, `markdownlint` `lint`, `check-template-sync.sh` `build`,
  `lychee` `test`).
- EDGE-1/EDGE-2 test: temporarily mutate a file in `template/skills/` and add a stray file → confirm
  `just verify` fails in both cases; restore via `just sync-template` → confirm green.
- EDGE-3/EDGE-4/EDGE-5/EDGE-6 smoke tests in `/tmp`: run `just new` with 2 args, 3 args
  (`worktree`), invalid mode, and across all 4 hosts; assert `Isolation mode`, absence of
  `.github/` and `.woodpecker/`, pristine `SC-<n>` `docs/SHORTCUTS.md`, and zero bare `specs/`
  references.
- `git status` clean with `.lumo/` present and untracked-free.

## Slice plan

1. **Gate fix + `Justfile` `MODE` + root `.gitignore`:** fix `scripts/check-template-sync.sh`
   recursive diff, expose `MODE="single"` in `Justfile`, add `.gitignore`; verify EDGE-1..5.
2. **Docs, skills, `SHORTCUTS.md`, Lumo, README, CR-0001, BACKLOG:** fix `docs/specs/` and
   `docs/retros/` paths, unify `SC-<n>` format, update Lumo/README/CR-0001/BACKLOG, run
   `just sync-template`; verify EDGE-6 and full `just verify`.
