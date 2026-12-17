---
name: finish-work
description: >-
  Set up isolated branches or worktrees safely and integrate, PR, or discard finished CR work
  with post-merge verification and untracked-file safety. Use when starting branch/worktree work
  or finishing verified implementation.
---

# Finish Work & Workspace Integration

Mode-aware workspace setup (Phase A) and guarded end-of-CR integration (Phase B) for `popperpowers`
repositories.

- **Precondition (`Requires`):** Inside a marked `popperpowers` repository (or explicit user
  invocation).
- **Postcondition (`Ensures`):** Never merges unverified code; never removes branches/worktrees
  before post-merge `just verify` passes; never deletes untracked files without explicit consent.
- **Frame (`Unchanged`):** Does not override `hooks/pre-tool-use.mjs` `force_ask` guards; forced
  cleanups, resets, and force-pushes still prompt normally.

## Phase A — Workspace Setup (starting `branch` or `worktree` work)

1. **Detect existing git state** before creating any branch or worktree:
   - Check `git rev-parse --git-dir` vs `git rev-parse --git-common-dir` and
     `git rev-parse --show-superproject-working-tree` so a submodule is never mistaken for a
     worktree.
2. **Enforce isolation before editing:** In `branch` or `worktree` mode (aliasing legacy `single`
   to `branch`), if currently on `main`/`master`, create the `cr/NNNN-<slug>` or `chore/<slug>`
   branch (or worktree `../<repo>-wt-NNNN` per [rules/AGENTS.md](../../rules/AGENTS.md)) before
   editing project files.
3. **Verify ignore status for project-local worktrees:** If using any directory inside the repo for
   a worktree, verify `git check-ignore -q <dir>` succeeds first.
4. **Run baseline verification:** Execute `just verify` before making changes; warn the user if the
   baseline is already red.

## Phase B — Finish & Integrate (after implementation & review)

### Step 1: Pre-gate

- For all **non-discard** flows: confirm a fresh post-edit `just verify` passes, and for Tier 3 CRs
  confirm `spec-review` passed with zero unresolved blocking findings and CR `Status` is
  `implemented`.
- If `just verify` is failing (for any non-discard flow): **STOP** and refuse merge, PR, or
  `direct` finish until `just verify` is green.
- Explicit discard requests skip this pre-gate so broken or abandoned branches can be discarded
  cleanly.

### Step 2: Detect environment & untracked state

Gather all four facts cleanly before presenting options:

1. **Isolation mode:** Read `Isolation mode` from root `AGENTS.md` (`direct` | `branch` |
   `worktree`; alias `single` to `branch`).
2. **Git ref state:** Check `git symbolic-ref -q HEAD` (named branch vs detached `HEAD`).
3. **`hasRemoteCI`:** `true` if `.github/workflows/*.yml|yaml` or `.woodpecker/*.yml|yaml` exists,
   or if the user declares remote CI.
4. **Working tree files:** Inspect `git status --porcelain -uall` plus regular files under
   `.popperpowers/`:
   - `dirtyTrackedFiles`: entries whose two-character status prefix is NOT `??`.
   - `untrackedWorktreeFiles`: union of `?? <path>` entries and regular files under `.popperpowers/`
     (excluding the finished CR's own ledger file removed before cleanup).

### Step 3: Mode-specific finish actions

- **Dirty tracked changes check (all non-discard flows):** If `dirtyTrackedFiles` is non-empty,
  list those files and **STOP** before merging, pushing a PR, or finishing:
  - In `direct` mode on `main`/`master`: list any `dirtyTrackedFiles` or
    `untrackedWorktreeFiles` and ask whether to commit or leave them (never delete them); stop.
  - In `branch`, `worktree`, detached `HEAD`, or `direct` non-`main` flows: ask the user whether to
    commit, stash, or discard the tracked edits before proceeding so uncommitted work is never
    omitted from a PR, leaked across a branch switch, or lost during worktree removal.
- **`direct` mode on `main`/`master` (clean tracked tree):** Confirm fresh `just verify` is green;
  if `untrackedWorktreeFiles` is non-empty, list them and ask whether to commit or leave them
  (never delete them); stop.
- **`direct` mode on a non-`main` branch or detached `HEAD`:** Follow the branch, PR, or detached
  rules below.
- **`branch` or `worktree` mode on `main`/`master`:** **STOP** and refuse the finish-branch menu.
  Switch to or create a `cr/NNNN-...` / `chore/...` branch first.
- **Detached `HEAD` (any mode):** Offer 2 options only (no local merge):
  1. Push current commit to a new branch and open a PR.
  2. Keep as-is.
- **Named feature branch when `hasRemoteCI === true`:** Local `main` merges are forbidden by
  [rules/AGENTS.md](../../rules/AGENTS.md). Omit local merge and present 2 options:
  1. **Push & create PR:** Push the branch, copy any deferred `Minor` notes into the PR body, and
     keep any worktree intact until the PR lands.
  2. **Keep as-is.**
- **Named feature branch when `hasRemoteCI === false`:** Confirm target base branch (`main` or
  `master`) and present 3 options:
  1. **Merge locally:**
     1. Ensure the target `<baseBranch>` checkout `<mainDir>` (`git worktree list` main checkout in
        `worktree` mode, or `.` in `branch`/`direct` mode) has no uncommitted tracked edits via
        `git -C <mainDir> status --porcelain --untracked-files=no`. If `<mainDir>` has dirty tracked
        edits, **STOP** and ask the user before merging — never clobber `<baseBranch>`.
     2. In `branch` or `direct` mode (single checkout), switch cleanly to `<baseBranch>` first
        (`git checkout <baseBranch>`).
     3. Record `<preMergeHead>` (`git -C <mainDir> rev-parse HEAD`, now confirmed on
        `<baseBranch>`).
     4. Merge the feature branch into `<baseBranch>` (`git -C <mainDir> merge <branch>`), then
        **re-run `just verify` on merged `<baseBranch>`**.
     5. If post-merge `just verify` fails: run `git -C <mainDir> reset --hard <preMergeHead>` so
        `<baseBranch>` stays green (switching back to `<branch>` if helpful), **STOP**, and keep
        both the feature branch and worktree for investigation.
     6. Only when post-merge `just verify` passes:
        - In `branch` or `direct` mode: run `git branch -d <branch>`; warn and preserve any
          `untrackedWorktreeFiles`.
        - In `worktree` mode: if `untrackedWorktreeFiles` is non-empty, **STOP** before
          `git worktree remove` and ask per-file; once clean/consented, remove the worktree and
          delete the merged branch (`git branch -d <branch>`).
  2. **Push & create PR** (keep worktree until PR lands).
  3. **Keep as-is.**
- **Explicit discard path:** Runs **ONLY** on an explicit discard request confirmed by the user
  typing the exact word `'discard'`. Before running `git branch -D <branch>` or
  `git worktree remove`, check both `dirtyTrackedFiles` (in `worktree` mode, never pass `--force`
  silently over dirty tracked edits) and `untrackedWorktreeFiles`: `'discard'` covers committed
  branch history ONLY, never untracked files.

### Step 4: Iron never-committed-file safety rule

- NEVER delete `untrackedWorktreeFiles` (`rm`, `git clean`, `git stash`,
  `git checkout`/`git restore`, or `git worktree remove --force`) without first listing every file
  and receiving explicit user choice (`commit` / `move to main` / `delete` / `keep`).
- If unanswered, leave the files and worktree intact.
- After a passing merge in `branch` mode, warn and preserve `untrackedWorktreeFiles` rather than
  cleaning them.

## Red Flags

| Rationalization                             | Correction                                              |
| ------------------------------------------- | ------------------------------------------------------- |
| "`just verify` passed on branch; skip main" | Re-run `just verify` on merged `main`; reset if red     |
| "Repo has CI, just fast-forward main"       | `hasRemoteCI === true` forbids local merge; use PR flow |
| "Worktree didn't build, `remove --force`"   | List `untrackedWorktreeFiles` and ask before removing   |
| "User said clean up, so wipe the branch"    | Require typed `'discard'`; untracked files stay safe    |
