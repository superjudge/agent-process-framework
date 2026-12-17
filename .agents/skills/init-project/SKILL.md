---
name: init-project
description: >-
  Initialize a new or existing repository for the popperpowers process plugin
  (project AGENTS.md marker, isolation mode, starter Justfile, and docs
  directories) without overwriting existing files.
---

# Initialize Popperpowers Project

Set up a new or existing repository to use the `popperpowers` process plugin.
Template paths below are relative to this `SKILL.md` file inside the plugin
directory (NOT inside the target project).

## Procedure

1. **Inspect target workspace root.** Check which of these already exist in the
   target repository: `AGENTS.md`, `Justfile`, `docs/`, `docs/BACKLOG.md`,
   `docs/SHORTCUTS.md`, `docs/specs/`, `docs/plans/`, `.gitignore`, and `.git/`.

2. **Choose `Isolation mode`.** Valid values are `direct`, `branch`, and
   `worktree` (legacy `single` is accepted as an alias for `branch`):
   - `direct`: small, single-developer repositories; commits on `main` allowed,
     gated by `just verify`.
   - `branch` (recommended default): work on `cr/NNNN-...` / `chore/...`
     branches cut from `main`.
   - `worktree`: parallel sessions with per-CR git worktrees.
   - If the user has not specified a mode (and `AGENTS.md` does not already
     declare a valid one), ask them which mode to use, recommending `branch` for
     multi-change repositories or `direct` for small/simple repositories.

3. **Create or update `AGENTS.md`.**
   - If `AGENTS.md` is absent: copy
     [project-AGENTS.md](../../templates/project-AGENTS.md) to `AGENTS.md` and
     set `Isolation mode: <chosen-mode>`.
   - If `AGENTS.md` already exists:
     - Determine insertion point: if `AGENTS.md` begins with YAML frontmatter
       (`---\n...\n---`), insert any missing lines immediately **after** the
       closing `---` delimiter (never before line 1). Otherwise insert at the
       top (after any leading `#` title heading if present, or line 1).
     - Insert `Process: popperpowers` if no trimmed line equals
       `Process: popperpowers`.
     - If no `Isolation mode:` line exists, insert
       `Isolation mode: <chosen-mode>`.
     - If `Isolation mode:` already exists with a valid value (`direct`,
       `branch`, `single`, or `worktree`), preserve it unless the user
       explicitly asked to change it.
     - If `Isolation mode:` exists with an empty or unrecognized value, warn the
       user and ask before replacing that line with `<chosen-mode>`.
     - Preserve all existing YAML frontmatter and all other user prose
       verbatim.

4. **Create doc directories.** Ensure `docs/specs/` and `docs/plans/` exist.

5. **Copy missing starter files ONLY.** For each pair below, copy from the
   plugin template ONLY when the destination file does **not** exist:
   - [Justfile](../../templates/Justfile) → `Justfile`
   - [BACKLOG.md](../../templates/BACKLOG.md) → `docs/BACKLOG.md`
   - [SHORTCUTS.md](../../templates/SHORTCUTS.md) → `docs/SHORTCUTS.md`
   - [gitignore](../../templates/gitignore) → `.gitignore`

6. **Keep blank spec/plan templates in the plugin.** Do **NOT** copy
   `templates/spec-template.md` or `templates/plan-template.md` into the target
   repository.

7. **Report what changed** (files created, `AGENTS.md` lines added, any
   existing files preserved untouched, and remind the user to customize
   `Justfile` so `just verify` runs real project checks instead of failing
   loudly).

## Violations to avoid

- Overwriting an existing `Justfile`, `docs/BACKLOG.md`, `docs/SHORTCUTS.md`,
  `.gitignore`, or existing `docs/specs/*.md`.
- Prepending lines before YAML frontmatter (`---`) in an existing `AGENTS.md`.
- Silently overwriting an invalid `Isolation mode:` line without warning/asking.
- Copying `spec-template.md` or `plan-template.md` into the project repo.
