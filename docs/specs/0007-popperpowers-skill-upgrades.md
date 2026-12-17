# 0007 — Popperpowers skill upgrades and Superpowers adaptations

Status: implemented
Date: 2026-12-17
Author: Johan Liseborn

## Problem

CR-0006 established the `popperpowers` native Antigravity plugin architecture (`.antigravity-plugin/`,
`rules/AGENTS.md`, `hooks.json`, `templates/`, `init-project`, and `validate-plugin.mjs`), but
our comparative audit against `superpowers` v7.1.0 exposed seven workflow and rigor gaps in the
skills themselves:

1. **No in-development root-cause debugging protocol:** `skills/retrospective/SKILL.md` handles
   post-escape bugs only; agents hitting tricky bugs during development have no structured
   root-cause investigation, backward tracing, or architectural circuit breaker.
2. **No non-TDD test-falsification discipline:** Dropping TDD eliminates the automatic check that
   a test can fail. Tests written alongside or after code risk degenerating into mirror assertions,
   mock-existence checks, or change detectors.
3. **Terse verification and anti-rationalization rules:** `rules/AGENTS.md` states `just verify` as
   the gate, but omits explicit fresh-evidence verification steps and Red-Flag / Rationalization
   guards against stale runs, `"should pass"`, or unverified subagent claims.
4. **`brainstorm-spec` lacks structured discovery and competing approaches:** It jumps straight to
   interrogating and drafting the CR without anti-steering open questions, explicit anti-goals, or
   pitching 2–3 competing approaches with trade-offs before locking in the design.
5. **`spec-review` misses non-spec structural sprawl and has no loop cap:** Pure spec-falsification
   ignores bloated helpers or obvious reasonable-person expectations omitted by the spec, has no
   `Declined to judge` audit trail, and lacks a scoped re-review round cap.
6. **No mode-aware workspace setup or guarded branch-finish skill:** `rules/AGENTS.md` states branch
   and worktree rules in prose, without a dedicated workflow for submodule-safe worktree setup,
   post-merge `just verify` before branch/worktree deletion, or protecting never-committed files.
7. **Thin slice plans, missing host tool mapping, and no opt-in continuous execution:**
   `templates/plan-template.md` lacks cross-slice `Consumes`/`Produces` interfaces and
   `Review Focus`; skills lack concrete Antigravity tool mappings (`research` vs `self` subagents,
   `update_steps`); and `implement-from-spec` has no opt-in continuous/unattended execution mode for
   large multi-slice CRs.

## Constraints

- Core methodology stays intact: no TDD (tests derive from `INV-n`/`TR-n`/`EDGE-n` following
  `types → guards → tests`), one gate (`just verify`), 3-tier sizing ladder with escalators,
  marker-gated activation (`Process: popperpowers`), 3 isolation modes (`direct` | `branch` |
  `worktree`), append-only Rulings, and zero external npm dependencies.
- `rules/AGENTS.md` MUST remain strictly `< 24,000` bytes (target `< 18,000` bytes), enforced by
  `scripts/validate-plugin.mjs`.
- Every local relative Markdown link inside `skills/**/*.md` and `rules/AGENTS.md` MUST resolve to
  an existing file inside the plugin root (never target-workspace-relative paths for plugin assets),
  and MUST be mechanically verified by `scripts/validate-plugin.mjs`.
- Attribution: ideas adapted from `superpowers` (MIT-licensed) remain credited in `README.md`; all
  borrowed mechanics are re-expressed in `popperpowers`' DbC/falsification idiom (no TDD mandates).
- Session transcript forensics (`diagnose-process`), visual companion browser servers, non-Antigravity
  plugin manifests, and new `hooks.json` events are out of scope (`## Non-goals`).

## Contracts

### 1. New skill `skills/systematic-debugging/SKILL.md` + 3 references

New files:

- `skills/systematic-debugging/SKILL.md` (`name: systematic-debugging`)
- `skills/systematic-debugging/references/root-cause-tracing.md`
- `skills/systematic-debugging/references/defense-in-depth.md`
- `skills/systematic-debugging/references/condition-based-waiting.md`

Procedure (`SKILL.md`):

- **Phase 1 — Observe & Trace Root Cause:** Read complete error/logs, reproduce reliably, inspect
  recent `git diff`/commits, instrument component boundaries when multi-layer, and trace bad
  values backward to their origin using [root-cause-tracing.md](references/root-cause-tracing.md)
  (never patch symptoms at the crash site).
- **Phase 2 — Compare Contracts & Working Examples:** Compare broken state against working code,
  `Contracts` (`Requires`/`Ensures`/`Unchanged`), `INV-n`, and `TR-n`; list every difference.
- **Phase 3 — Falsifiable Hypothesis & Minimal Test:** Form one explicit falsifiable hypothesis
  (`"H: X causes Y because Z; minimal check W will falsify H if ..."`), test one variable at a
  time, and abandon disproved hypotheses instead of stacking speculative edits.
- **Phase 4 — Falsify Bug, Fix Once, Harden (`types → guards → tests`):**
  1. Prove the bug with a minimal failing reproduction test/assertion (non-TDD: falsify the broken
     behavior before fixing so the regression check is proven capable of catching the defect).
  2. Apply a single root-cause fix and harden across layers per
     [defense-in-depth.md](references/defense-in-depth.md) (types first, runtime guards second,
     tests third) and [condition-based-waiting.md](references/condition-based-waiting.md) (replace
     arbitrary sleeps with condition polling unless testing timed intervals).
  3. Run `just verify` fresh before claiming the fix works.
  4. **Architectural circuit breaker:** If **3+ fix attempts fail** on the same bug, STOP
     immediately — do NOT attempt fix #4. Present the architectural conflict to the user.
  5. **Retrospective check:** If the bug escaped or exposed a process/template/gate hole, run
     `skills/retrospective`.
- Includes compact Red Flags & Rationalizations table (`"quick fix now"`,
  `"multiple changes at once"`, `"one more fix"` after 3 failed fixes).

- _Requires (Pre):_ An observed technical failure (test failure, build error, runtime bug, race,
  or regression).
- _Ensures (Post):_ Produces either a root-cause fix backed by a verified regression check and
  green `just verify`, or an explicit stop-and-discuss escalation at 3 failed fixes.
- _Unchanged (Frame):_ Does not mandate Red-Green-Refactor TDD for ordinary feature slices; does not
  replace `skills/retrospective` for post-escape class hardening.

### 2. Test-falsification reference (`skills/implement-from-spec/references/writing-good-tests.md`)

New non-TDD test quality reference linked from both `skills/implement-from-spec/SKILL.md` and
`skills/spec-review/SKILL.md`:

- **Principle 1 — Name the break (Falsifiable Assertions):** Before writing a test, name the concrete
  production bug (wrong branch, broken `INV-n`/`TR-n`/contract, missing side effect, boundary
  failure) that causes the test to fail. Derive expected values independently (literals /
  hand-checked fixtures, never calling production helpers to compute `want`). No change-detector
  assertions on private structure or constant identity alone. Run scripts/commands and assert real
  outputs/exit codes rather than grepping source text.
- **Principle 2 — Exercise the real thing:** No assertions on mock existence/calls alone; mock only
  slow/external boundaries while keeping real side-effectful collaborators; mirror complete real
  schemas in doubles; keep test-only cleanup/helpers out of production classes.
- **Principle 3 — Property & Mutation Check:** Prefer property/fuzz tests for `INV-n`/`TR-n`,
  example tests for `EDGE-n`. Before finishing a slice, perform the **Mental Mutation Check**
  (mutate constants, branches, returns, validations) to verify at least one test catches each
  realistic mutation.

- _Requires (Pre):_ Test authoring or review in an `approved` CR slice or bugfix.
- _Ensures (Post):_ Every new or modified test names a real break and survives the Mental Mutation
  Check without tautological mirror or mock assertions.
- _Unchanged (Frame):_ Preserves `popperpowers` no-TDD stance (`types → guards → tests` inside each
  slice).

### 3. Fresh-evidence gate & anti-rationalization guards (`rules/AGENTS.md`)

Update `rules/AGENTS.md` (keeping total byte size `< 24,000` bytes, target `< 18,000` bytes):

- Under `## Verification`, add the **Fresh-evidence gate**:
  1. Identify the exact gate command (`just verify` or `just verify-light` for trivial docs).
  2. Run it **fresh after the final edit** (prior/pre-edit runs or `"should pass"` never count).
  3. Read the complete output and exit code (including skipped/warning lines).
  4. State the verification claim citing only directly observed results and scope; never trust an
     unverified subagent `"passed"` claim without checking `git diff` and command output.
- Under `## Verification` / `## Notes for agents`, add a compact **Red Flags** list forbidding
  `"should pass"`, `"probably"`, `"I'm confident"`, partial checks presented as full passes, and
  silent deviations without Rulings.

- _Requires (Pre):_ `rules/AGENTS.md` byte length `< 24,000`.
- _Ensures (Post):_ Every completion claim cites fresh post-edit verification evidence, and
  `rules/AGENTS.md` `## The spec` / `## Review discipline` align with Contract §5 (Part 1 + tiered
  Part 2 + `Declined to judge` + 3-round cap, allowing `Status` to flip `approved → implemented`
  with zero unresolved _blocking_ findings while `Minor` items may be deferred).
- _Unchanged (Frame):_ Activation scope (`Process: popperpowers`), 3 isolation modes, sizing
  ladder, and `draft → approved → implemented` status sequence remain unchanged.

### 4. Upgraded `skills/brainstorm-spec/SKILL.md`

Enhance Steps 1–2 of `skills/brainstorm-spec/SKILL.md` while keeping Steps 3–6 intact:

- **Step 1 — Understand, Triage, & Anti-steering:**
  - Inspect relevant code/docs first (never ask questions the codebase answers).
  - If the request is already crystal clear and fits Tier 1/Tier 2, state the sizing call and
    exit `brainstorm-spec` to normal Tier 1/Tier 2 execution without CR ceremony (`EDGE-17`).
  - When Tier 3 or underspecified, **get the user describing first** with open questions (one at
    a time) before offering menus that steer intent.
- **Step 2 — Interrogate & Pitch Competing Approaches:**
  - Uncover observable problem, **goals**, **non-goals**, and **anti-goals**
    (`"what makes this a failure even if it technically works"`).
  - Before writing the formal CR, pitch **2–3 concrete competing approaches** (or explicitly state
    why only one viable path exists), with trade-offs and a clear recommendation, and let the user
    pick one.
  - Record the chosen approach and rejected alternatives in `## Architectural decisions` (when
    durable) or `## Constraints` / `## Non-goals`.
- **Steps 3–6 preserved:** Fill `../../templates/spec-template.md` honestly (`Contracts`
  Pre/Post/Frame, conditional `Domain model & state`, enumerated `INV-n`/`EDGE-n` + decision tables,
  `## Verification` traceability stub), run `../falsify-spec/SKILL.md` (max 2 passes), present
  with disputed items/open questions, and keep `Status: draft` until user approves.

- _Requires (Pre):_ Any new feature or change request (Tier 1/2/3 or ambiguous) where
  `brainstorm-spec` is invoked.
- _Ensures (Post):_ User intent, anti-goals, and approach choice are settled before drafting formal
  contracts; `falsify-spec` still runs before approval.
- _Unchanged (Frame):_ `Status: draft` lock and 2-pass `falsify-spec` cap remain unchanged.

### 5. Upgraded `skills/spec-review/SKILL.md`

Keep Popperian spec-falsification as the core while closing structural blind spots and bounding
review loops:

- **Part 1 — Popperian Spec-Falsification (always blocking):**
  - Existing 6 checks (`INV-n`/`TR-n` counterexamples, `Contracts` Pre/Post/Frame, `EDGE-n` &
    decision tables, `## Verification` traceability audit, `Non-goals`, `Spec drift` + ADR hygiene).
  - Add a **Test falsification check** against
    [writing-good-tests.md](../implement-from-spec/references/writing-good-tests.md) (flag mirror
    assertions, mock-only assertions, or missing property/edge tests as `FINDING`).
- **Part 2 — Structural & Reasonable-Person Sanity Check (tiered gating):**
  - Walk the diff for two non-spec defect classes:
    1. **Structural sprawl/duplication** that slips past linters (overgrown multi-responsibility
       helpers, verbatim duplicated logic blocks, swallowed errors).
    2. **Reasonable-person expectations** omitted by the spec (obvious failure modes or user-facing
       breakage a reasonable user would expect handled even though the CR was silent).
  - Emit a mandatory **`Declined to judge`** section before the verdict listing every out-of-spec
    behavior considered and set aside (one line each with rationale; `"None."` if empty) so nothing
    is dropped silently. The implementer (or user) triages every line: items confirmed as a real
    user-facing bug or broken expectation escalate to Part 2 `Important`; genuinely out-of-scope or
    `Non-goal` items stay set aside with a brief technical note.
  - **Tiered Part 2 gating:**
    - `Critical` / `Important` findings (and confirmed `Declined to judge` gaps) **block**
      `Status: approved → implemented` until fixed, resolved via factual Ruling (`CR-0002 EDGE-5`, for
      factual disputes only — never design/scope trade-offs), or arbitrated by the user.
    - `Minor` findings **never block** merge. The reviewer stays strictly read-only; the
      **implementer** surfaces `Minor` items in the final summary (or PR body) and logs an `SC-<n>`
      entry in `docs/SHORTCUTS.md` ONLY when an item carries a concrete revisit trigger (per
      `templates/SHORTCUTS.md`).
- **Scoped Re-Review & 3-Round Cap:**
  - When findings trigger fixes, re-review inspects **the fix diff, its covering tests, and any
    direct callers/callees or shared contracts touched by the fix** (cross-cutting regression check,
    without crawling unrelated modules).
  - Cap fix-and-re-review cycles at **3 rounds maximum** (`fixRound` `0` = initial review; `1..3`
    = fix rounds). If open findings remain after Round 3's re-review, stop looping — no Round 4:
    - **Factual disputes** in either Part 1 or Part 2 (`"this test does cover INV-2 at path:line"`,
      `"this helper isn't duplicated"`) may be settled by the implementer via dated Ruling per
      `CR-0002 EDGE-5`.
    - **Confirmed unresolved Part 1 defects** (requirement genuinely unmet) or **Part 2
      judgment/scope trade-offs** MUST escalate to **user arbitration** (never waived by
      implementer Ruling).
- Retain `Receiving findings` discipline (read all, verify `path:line`, no sycophantic praise,
  reasoned pushback, test every fix — with factual disputes governed by `CR-0002 EDGE-5` and
  unmet requirements / judgment trade-offs escalating to user arbitration).

- _Requires (Pre):_ Diff against base plus `approved` CR in `docs/specs/NNNN-*.md`.
- _Ensures (Post):_ Structured Part 1 + Part 2 + `Declined to judge` report; zero `pending`
  traceability rows and zero unresolved blocking findings before `Status` flips to `implemented`.
- _Unchanged (Frame):_ Reviewer edits no files and never flips CR `Status` itself.

### 6. New skill `skills/finish-work/SKILL.md`

Mode-aware workspace setup and guarded end-of-CR integration skill (`name: finish-work`):

- **Phase A — Workspace Setup (used when starting `branch` or `worktree` work):**
  1. Detect existing git state (`GIT_DIR` vs `GIT_COMMON` and
     `rev-parse --show-superproject-working-tree` to avoid mistaking a submodule for a worktree).
  2. In `branch` or `worktree` mode, if currently on `main`/`master`, create the `cr/NNNN-...` or
     `chore/...` branch (or worktree `../<repo>-wt-NNNN` per `rules/AGENTS.md`) before editing.
  3. If using any project-local worktree directory, verify `git check-ignore -q` first.
  4. Run `just verify` baseline check (warn user if baseline is already red).
- **Phase B — Finish & Integrate (used when implementation and review are complete):**
  1. **Pre-gate:** For all non-discard flows, confirm fresh `just verify` passes (post-edit) and,
     for Tier 3 CRs, `spec-review` passed and CR `Status` is `implemented`. (Explicit discard
     requests skip this pre-gate so broken/abandoned branches can be discarded cleanly.)
  2. **Detect environment & untracked state:** Read `Isolation mode` (`direct` | `branch` |
     `worktree`, aliasing `single` → `branch`), current branch/detached HEAD, `hasRemoteCI`
     (`.github/workflows/*.yml|yaml` or `.woodpecker/*.yml|yaml`), `dirtyTrackedFiles`, and
     `untrackedWorktreeFiles`.
  3. **Mode-specific actions:**
     - `direct` mode on `main`/`master`: confirm fresh `just verify` is green; list any
       `dirtyTrackedFiles` or `untrackedWorktreeFiles` and ask whether to commit or leave them
       (never deleting them); done.
     - `direct` mode on a non-`main` branch or detached HEAD: follow the same branch / PR /
       detached-HEAD integration rules below.
     - `branch` / `worktree` mode on `main`/`master` (no feature branch): stop and refuse
       finish-branch actions (switch to or create the feature branch first).
     - `branch` / `worktree` mode (non-detached, named feature branch): confirm base branch
       (`main`), then present options conditioned on `hasRemoteCI`:
       - When `hasRemoteCI === true` (`rules/AGENTS.md` forbids local `main` merges): omit
         `Merge locally`; present `(1) Push and create PR` (copying any deferred `Minor` notes into
         PR body; keep worktree until PR lands) and `(2) Keep as-is`.
       - When `hasRemoteCI === false`: present `(1) Merge locally` (first verify `main` checkout is
         clean via `git status --porcelain`; if `main` has dirty edits, STOP and ask user before
         merging — never clobber `main`; once clean, `git merge` + **re-run `just verify` on
         merged `main`**; if post-merge `just verify` fails, reset `main` back to pre-merge
         `<preMergeHead>` via `git reset --hard` so `main` stays green, keeping feature branch &
         worktree for investigation; only when post-merge `just verify` passes, delete branch
         `git branch -d` and remove clean owned worktree), `(2) Push & PR`, and `(3) Keep as-is`.
     - Detached HEAD (any mode): reduced 2 options (`(1) Push as new branch & PR`,
       `(2) Keep as-is`); no local merge.
     - Discard path: executes **ONLY** on explicit user request confirmed by typing `'discard'`.
       Before deleting branch (`git branch -D`) or worktree, check `untrackedWorktreeFiles`:
       `'discard'` covers committed branch history only, NEVER untracked files (`INV-6`).
  4. **Iron never-committed-file safety rule:** Never delete `untrackedWorktreeFiles` (`rm`,
     `git clean`, `git stash`, `git checkout`/`git restore`, `git worktree remove --force`) without
     listing them and receiving explicit user choice (`commit` / `move to main` / `delete` /
     `keep`); if unanswered, leave files and worktree intact. In `branch` mode after a passing
     merge, warn and preserve `untrackedWorktreeFiles` rather than cleaning them.

- _Requires (Pre):_ Workspace inside a marked `popperpowers` repository (or explicit user
  invocation).
- _Ensures (Post):_ Never merges unverified code; never removes branches/worktrees before
  post-merge `just verify` passes; never deletes untracked files without explicit consent.
- _Unchanged (Frame):_ Does not override `hooks/pre-tool-use.mjs` `force_ask` guards (any forced
  cleanup or push still prompts cleanly).

### 7. Upgraded `templates/plan-template.md`, `implement-from-spec`, & references

1. **`templates/plan-template.md`:**
   - Keep slice ordering (`just verify` green per slice, riskiest invariants first).
   - Add per-slice **Interfaces** (`Consumes:` / `Produces:` exact signatures) for cross-slice
     coordination.
   - Add **Pre-flight conflict scan** note (check `Consumes`/`Produces` across slices before Slice 1
     and settle conflicts against the CR).
   - Add **Review Focus** section (top implied failure modes outside explicit happy-path tests,
     each paired with a test/check in the owning slice).
2. **`skills/implement-from-spec/references/antigravity-tools.md`:**
   - Concrete tool mapping for Antigravity: read-only critics (`falsify-spec`, `spec-review`) →
     `invoke_subagent` (`TypeName: "research"`); write subagents → `invoke_subagent`
     (`TypeName: "self"`); live checklist tracking → `update_steps` (explicitly warning NOT to use
     `manage_task`, which manages background processes).
3. **`skills/implement-from-spec/references/continuous-execution.md` (opt-in SDD-lite):**
   - Loaded **ONLY** when the user explicitly requests continuous/unattended execution across slices
     (or hands over a multi-slice plan asking to execute straight through). Default remains
     per-slice human checkpoints.
   - Defines: compaction-safe progress ledger in git-ignored `.popperpowers/ledger/<cr>.md`
     (checked before resuming after compaction alongside `git log`); optional fresh per-slice
     implementer/review subagent dispatch with file-based handoffs; Rulings-not-stalls for
     non-stop-condition ambiguities (pausing and escalating ONLY on `rules/AGENTS.md`'s 4 Stop
     conditions, `systematic-debugging` hitting 3 failed fixes per `INV-4`, `spec-review` hitting
     the Round 3 breaker per `INV-5`, or a judgment/scope review dispute requiring user
     arbitration per `CR-0002 EDGE-5`); exhaustive `"Rulings I made"` + `"Deferred minors"`
     summary; and removing ONLY its own finished `.popperpowers/ledger/<cr>.md` (plus pruning empty
     `.popperpowers/` dirs) right after emitting that summary, **before** invoking `finish-work`
     cleanup so it never blocks `git worktree remove`.
4. **`skills/implement-from-spec/SKILL.md`:**
   - Links [writing-good-tests.md](references/writing-good-tests.md),
     [antigravity-tools.md](references/antigravity-tools.md), and opt-in
     [continuous-execution.md](references/continuous-execution.md).
   - Keeps per-slice human checkpoint as the default loop and adds a compact Red-Flag /
     Rationalization table (`"tests at the end"`, `"skip traceability"`, `"silent ruling"`).

- _Requires (Pre):_ `approved` CR (plus plan from `templates/plan-template.md` when multi-slice).
- _Ensures (Post):_ Interactive per-slice execution stays default; opt-in continuous execution
  survives compaction via `.popperpowers/ledger/` and surfaces all Rulings; tests obey
  `writing-good-tests.md`.
- _Unchanged (Frame):_ `Status` stays `approved` until `spec-review` passes and `just verify` is
  green; no TDD requirement.

### 8. Validator link integrity check, `.gitignore` scratch entry, tests, & `README.md`

- `scripts/validate-plugin.mjs`:
  - Add recursive Markdown relative-link verification across `rules/AGENTS.md` and all
    `skills/**/*.md`: ignore fenced code blocks, inline code spans, external schemes (`http://`,
    `https://`, `mailto:`, `file://`), and `#fragment`-only anchors; strip optional `<...>`
    wrapping, optional CommonMark link titles (`"..."`, `'...'`, `(...)`), and `#fragment` from
    each `localMarkdownLink` target; resolve from its containing `.md` file's directory; fail with
    exact `file:line` diagnostic if target escapes `rootDir` or is not an existing file
    (`statSync().isFile()`).
- `templates/gitignore` and root `.gitignore`: add `.popperpowers/` so opt-in continuous-execution
  scratch ledgers are never tracked by git.
- `tests/validate-plugin.test.mjs`: add tests verifying broken relative links in `skills/**/*.md` or
  `rules/AGENTS.md` fail `validatePlugin`, valid relative links pass, and the live repo passes with
  all 8 skills (`init-project`, `brainstorm-spec`, `falsify-spec`, `implement-from-spec`,
  `spec-review`, `finish-work`, `systematic-debugging`, `retrospective`).
- `README.md`: update layout/skills count (8 skills) and acknowledge the Superpowers v7.1.0
  adaptations (`systematic-debugging`, test-falsification, fresh-evidence gate, `finish-work`,
  Part 2 review, opt-in SDD-lite).

## Domain model & state

This change introduces no new CR lifecycle states
(`draft → approved → implemented | superseded by NNNN` is unchanged, so `TR-n` is omitted). Review
gating, debugging circuit-breaking, and branch-finish decisions use exact predicates:

- **Vocabulary & predicates:**
  - `part1Finding`: any defect violating `INV-n`, `TR-n`, `Contracts` (`Requires`/`Ensures`/
    `Unchanged`), `EDGE-n`, `Traceability`, `Non-goals`, `Spec drift`, `ADR-nnnn` hygiene, or
    `writing-good-tests.md` falsifiability. Always blocking regardless of severity.
  - `part2Severity`: severity assigned to a non-spec structural or reasonable-person finding in
    `spec-review`:
    - `Critical`: data loss, security flaw, crash, or broken user-visible behavior.
    - `Important`: maintainability/correctness hazard (e.g., verbatim duplicated logic block,
      swallowed error, overgrown multi-purpose helper outside linter coverage, or omitted
      reasonable-person expectation).
    - `Minor`: polish, naming, or non-blocking improvement suggestion.
  - `fixRound`: integer `0..3` where `0` is the initial review and `1..3` count scoped
    fix-and-re-review rounds. Past Round 3 (open findings remaining after `fixRound === 3`
    re-review), further fix rounds are disallowed; open items escalate to user arbitration (or
    factual Ruling for factual Part 2 disputes only).
  - `hasRemoteCI(dir)`: `true` iff `<dir>/.github/workflows/` or `<dir>/.woodpecker/` contains at
    least one `.yml` or `.yaml` file (or the user declares remote CI).
  - `dirtyTrackedFiles(dir)`: entries in `git -C <dir> status --porcelain -uall` whose two-char
    status prefix is NOT `??` (modified/staged/deleted tracked files).
  - `untrackedWorktreeFiles(dir)`: union of `?? <path>` lines from
    `git -C <dir> status --porcelain -uall` and any regular files
    (`find <dir>/.popperpowers -type f`) under `.popperpowers/` inside `<dir>` (ignoring empty
    directories and excluding the finished CR's own ledger file once removed before cleanup).
  - `executionMode`: `"interactive"` (default: pause and report after each slice) or `"continuous"`
    (opt-in via explicit user request: execute slices straight through using
    `continuous-execution.md`, pausing ONLY on `rules/AGENTS.md`'s 4 Stop conditions, `INV-4`
    3-failed-fix breaker, `INV-5` Round 3 breaker, or a judgment/scope dispute requiring user
    arbitration per `CR-0002 EDGE-5`).
  - `localMarkdownLink(file, target)`: any `[label](target)` outside fenced code blocks and inline
    code spans where `target` (after stripping optional `<...>`, CommonMark title, and `#fragment`)
    does not start with `http://`, `https://`, `mailto:`, `file://`, or `#`.

## Invariants

- INV-1: All 8 skills under `skills/` (`brainstorm-spec`, `falsify-spec`, `implement-from-spec`,
  `spec-review`, `finish-work`, `systematic-debugging`, `init-project`, `retrospective`) pass
  `validatePlugin` frontmatter checks and every `localMarkdownLink` in `rules/AGENTS.md` and
  `skills/**/*.md` resolves inside the plugin root.
- INV-2: `rules/AGENTS.md` remains strictly `< 24,000` bytes after adding the fresh-evidence gate
  and Red-Flag guards.
- INV-3: No skill or rule mandates Red-Green-Refactor TDD; tests remain derived from
  `INV-n`/`TR-n`/`EDGE-n` (`types → guards → tests`) and audited via `writing-good-tests.md`
  (Name the break + Mental Mutation Check).
- INV-4: `skills/systematic-debugging/SKILL.md` enforces the 4-phase root-cause protocol, allows
  at most 3 fix attempts (`fix #1..#3`), and stops after 3 failed fixes on the same bug to question
  architecture with the user (never attempting fix #4 without architectural discussion).
- INV-5: `skills/spec-review/SKILL.md` gates on Part 1 (always blocking), Part 2 (`Critical` /
  `Important` blocking; `Minor` non-blocking), mandatory `Declined to judge`, scoped fix
  re-reviews (including direct callers/shared contracts touched by the fix), and a strict 3-round
  fix-loop cap (`fixRound` `0..3`).
- INV-6: `skills/finish-work/SKILL.md` enforces `hasRemoteCI` (no local `main` merges when remote
  CI exists), verifies `main` is clean pre-merge and reverts failed post-merge `main` merges before
  stopping, requires typed `'discard'` confirmation before discarding committed branch history, and
  NEVER deletes `untrackedWorktreeFiles` without explicit per-list user consent.
- INV-7: `skills/implement-from-spec/SKILL.md` defaults to interactive per-slice checkpoints and loads
  `references/continuous-execution.md` only when opted in; scratch ledgers live under
  `.popperpowers/` (git-ignored) and the finished CR's own ledger file is removed before
  `finish-work` cleanup.
- INV-8: All validator additions and tests use zero external npm dependencies beyond Node.js >= 20
  and `git`, and pass `just verify`.

## Edge cases

Decision table 1 — `spec-review` gating & `fixRound` cap:

| ID     | Finding category                                                          | Severity / Status         | `fixRound`     | Gate outcome                                                                           |
| ------ | ------------------------------------------------------------------------- | ------------------------- | -------------- | -------------------------------------------------------------------------------------- |
| —      | Part 1 or Part 2                                                          | None                      | `0..3`         | Pass; implementer may flip `Status` to `implemented` if verified                       |
| EDGE-1 | Part 1 (spec/test)                                                        | Any `FINDING`             | `0..2`         | Block; enter scoped fix + re-review round                                              |
| EDGE-2 | Part 2 (struct/reason)                                                    | `Critical` / `Important`  | `0..2`         | Block; fix, settle factual dispute via Ruling, or escalate to user                     |
| EDGE-3 | Part 2 (struct/reason)                                                    | `Minor`                   | Any            | Non-blocking; implementer reports (or logs `SC-<n>` if triggered)                      |
| EDGE-4 | `Declined to judge`                                                       | Confirmed user-facing gap | `0..2`         | Escalates to Part 2 `Important` (fix / Ruling / user arbitration)                      |
| EDGE-5 | `Declined to judge`                                                       | Confirmed out-of-scope    | Any            | Stays set aside with brief technical note; non-blocking                                |
| EDGE-6 | Part 1, Part 2 (`Critical`/`Important`), or Confirmed `Declined to judge` | Unresolved                | `3` (post-fix) | Circuit breaker: stop loop; factual disputes → Ruling; unmet Part 1 or judgment → user |

Decision table 2 — `finish-work` Phase B integration & cleanup:

| ID      | Isolation mode                   | Git state & `hasRemoteCI`                               | `untrackedWorktreeFiles` | Outcome                                                                            |
| ------- | -------------------------------- | ------------------------------------------------------- | ------------------------ | ---------------------------------------------------------------------------------- |
| —       | `branch` / `worktree`            | Named branch (`!hasRemoteCI`), clean `main`, green      | Empty                    | 3-option menu; Option (1) merges, verifies `main`, deletes branch/wt               |
| EDGE-7  | `direct`                         | On `main`/`master` (`just verify` green)                | Any                      | Confirm green `just verify`; warn/ask on dirty or untracked files; done            |
| EDGE-8  | Any (non-discard)                | `just verify` failing                                   | Any                      | Stop; refuse merge/PR/direct finish until `just verify` is green                   |
| EDGE-9  | `branch` / `worktree`            | On `main`/`master` (no feature branch)                  | Any                      | Stop; refuse finish-branch menu (use feature branch first)                         |
| EDGE-10 | Any                              | Detached `HEAD`                                         | Any                      | 2-option menu (push as new branch + PR, or keep); no local merge                   |
| EDGE-11 | Any (non-`main` branch)          | Named branch (`hasRemoteCI`), green                     | Any                      | 2-option PR menu (Push & PR with minors, or keep; wt preserved)                    |
| EDGE-12 | Any (non-`main` branch)          | Merged (`!hasRemoteCI`, clean `main`); post-merge fail  | Any                      | Reset `main` to pre-merge HEAD, stop, keep branch & worktree                       |
| EDGE-13 | `branch` / `direct` (non-`main`) | Merged locally (`!hasRemoteCI`); post-merge green       | Non-empty                | Merge & `git branch -d` complete; preserve untracked & warn                        |
| EDGE-14 | `worktree`                       | Merged (`!hasRemoteCI`, clean `main`); post-merge green | Non-empty                | Merge completes; STOP before `worktree remove` & ask per-file                      |
| EDGE-15 | `branch` / `worktree`            | Explicit discard (`'discard'` typed; any verify state)  | Empty or Non-empty       | Check `untrackedWorktreeFiles` first (`INV-6`); then `branch -D` / remove clean wt |

Additional single-axis edge cases:

- EDGE-16: `systematic-debugging` hits 3 failed fix attempts (`fix #1..#3` all fail) → stops
  immediately before attempting fix #4, records failed hypotheses, and escalates architectural
  discussion to user (`INV-4`).
- EDGE-17: `brainstorm-spec` receives an already-specific Tier 1/2 request → states sizing call and
  exits to normal Tier 1/2 execution; receives fuzzy Tier 3 request → runs anti-steering open
  questions, anti-goals, and 2–3 approaches before CR drafting.
- EDGE-18: `continuous-execution.md` resumes after context compaction → trusts git-ignored
  `.popperpowers/ledger/<cr>.md` + `git log` over recollection, skips completed slices, pauses on
  Stop conditions / 3-fix breaker / Round 3 breaker, and deletes its own finished ledger file
  immediately before `finish-work` cleanup.
- EDGE-19: A skill references a non-existent relative path (e.g. `references/missing.md` or
  `../../templates/typo.md`) or leaves `rules/AGENTS.md >= 24,000` bytes →
  `scripts/validate-plugin.mjs` (`just verify`) exits non-zero naming `file:line`.
- EDGE-20: External URLs (`https://`, `file://`), `#fragment` anchors, fenced code blocks, or
  inline code spans containing `` `[label](target)` `` inside `skills/**/*.md` →
  `validate-plugin.mjs` ignores them without false positives.

## Architectural decisions

- ADR-0011: Pair Popperian spec-falsification (Part 1) with a tiered non-spec structural and
  reasonable-person check + `Declined to judge` list (Part 2) and a 3-round scoped re-review cap in
  `skills/spec-review`.
  - Context: Pure spec-falsification missed structural bloat/duplication outside linter rules and
    silent spec omissions, while unbounded review loops waste context on untouched diffs.
  - Consequences: `Critical`/`Important` Part 2 defects block merge alongside Part 1, `Minor` polish
    never blocks, nothing out-of-spec is dropped silently, and >3 rounds force explicit adjudication.
- ADR-0012: Provide optional continuous/unattended multi-slice execution (SDD-lite) via a
  progressive-disclosure reference (`skills/implement-from-spec/references/continuous-execution.md`)
  rather than a separate top-level skill, preserving per-slice human checkpoints as the default.
  - Context: Separate implementation skills create skill-trigger ambiguity, while making unattended
    execution default loses valuable per-slice user checkpoints on UX/design work.
  - Consequences: One `implement-from-spec` entrypoint serves both modes cleanly and keeps
    continuous-execution overhead out of context unless opted in.
- ADR-0013: Replace TDD's "watch the test fail" step with non-TDD Popperian test-falsification
  (`writing-good-tests.md`: Name the break + Mental Mutation Check) and hypothesis-falsification
  debugging (`systematic-debugging`).
  - Context: `popperpowers` rejects mandatory TDD during exploratory/contract-first slicing, but
    tests written beside or after implementation still need protection against tautology and mock
    self-testing.
  - Consequences: Feature slices keep `types → guards → tests`; bug fixes prove reproduction before
    fixing; `spec-review` audits tests for falsifiability rather than TDD chronology.

## Non-goals

- Session transcript forensics skill (`diagnose-process`, equivalent to `diagnosing-superpowers`).
- Visual companion local web server from `superpowers/brainstorming`.
- Mandatory Red-Green-Refactor TDD for feature implementation.
- Non-Antigravity plugin manifests (`.claude-plugin/`, `gemini-extension.json`, `.opencode/`).
- Additional `hooks.json` lifecycle hooks (`Stop`, `PostToolUse`, `PreInvocation`).

## Open questions

None.

## Verification

- `just verify` green (`fmt` Prettier + `lint` markdownlint & `validate-plugin.mjs` + `build`
  `node --check` + `test` `node --test tests/*.test.mjs` & offline `lychee`).
- `tests/validate-plugin.test.mjs` verifies all 8 skills, `rules/AGENTS.md < 24,000` bytes, valid
  and broken relative Markdown links (`EDGE-19`, `EDGE-20`), and live-repo `validatePlugin` pass.
- Concrete doc/diff checks audited during `spec-review` confirm `SKILL.md` & reference contracts,
  decision-table and single-axis coverage (`EDGE-1`..`EDGE-18`), zero TDD mandates (`INV-3`), and
  Superpowers MIT attribution in `README.md`.

### Traceability

| ID      | Enforced at (type/guard/code)                                                                                                             | Verified by (test/check)                                                                                                     | Status   |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | -------- |
| INV-1   | `skills/finish-work/SKILL.md:1-133`, `scripts/validate-plugin.mjs:346-401,554-555` (`validatePlugin` frontmatter + local link checks)     | `node scripts/validate-plugin.mjs` & `tests/validate-plugin.test.mjs` (`CR-0007 INV-1/INV-2/INV-8`, `CR-0007 INV-1/EDGE-19`) | verified |
| INV-2   | `rules/AGENTS.md` (12,272 B < 24,000 B), `scripts/validate-plugin.mjs:463-474`                                                            | `node scripts/validate-plugin.mjs` & `tests/validate-plugin.test.mjs` (`INV-2`)                                              | verified |
| INV-3   | `rules/AGENTS.md:154-160`, `skills/implement-from-spec/SKILL.md:43-57`, `skills/implement-from-spec/references/writing-good-tests.md`     | Direct diff check (zero TDD mandates; Name-the-break + Mental Mutation Check wired)                                          | verified |
| INV-4   | `skills/systematic-debugging/SKILL.md:20-90`                                                                                              | Direct doc check of 4-phase protocol & 3-failed-fixes breaker + `validate-plugin.mjs` frontmatter check                      | verified |
| INV-5   | `skills/spec-review/SKILL.md:20-122`, `rules/AGENTS.md:184-218`                                                                           | Direct diff check of Part 1/Part 2 gating, `Declined to judge`, scoped re-review, & 3-round cap                              | verified |
| INV-6   | `skills/finish-work/SKILL.md:40-133` (`hasRemoteCI`, clean-`main`, post-merge `just verify` + revert, `'discard'` gate, untracked safety) | Direct doc check of Phase B Steps 1–4 & Red Flags + `validate-plugin.mjs` frontmatter/link check                             | verified |
| INV-7   | `skills/implement-from-spec/SKILL.md:14-18,84-85`, `skills/implement-from-spec/references/continuous-execution.md:1-65`                   | Direct diff check of interactive default, opt-in continuous mode, & pre-cleanup deletion                                     | verified |
| INV-8   | `scripts/validate-plugin.mjs:7-9,269-401,554-555`, `tests/validate-plugin.test.mjs` (zero npm deps; Node ESM + `git`)                     | `just build`, `just test`, & live-repo `package.json` absence check                                                          | verified |
| EDGE-1  | `skills/spec-review/SKILL.md:20-56,108-112`                                                                                               | Direct doc check of Part 1 blocking & scoped re-review loop (`fixRound` `0..2`)                                              | verified |
| EDGE-2  | `skills/spec-review/SKILL.md:77-79`                                                                                                       | Direct doc check of Part 2 `Critical`/`Important` blocking rule                                                              | verified |
| EDGE-3  | `skills/spec-review/SKILL.md:80-83`                                                                                                       | Direct doc check of Part 2 `Minor` non-blocking rule & `docs/SHORTCUTS.md` criterion                                         | verified |
| EDGE-4  | `skills/spec-review/SKILL.md:68-73,77-79`                                                                                                 | Direct doc check of confirmed `Declined to judge` escalation to Part 2 `Important`                                           | verified |
| EDGE-5  | `skills/spec-review/SKILL.md:68-73`                                                                                                       | Direct doc check of confirmed out-of-scope `Declined to judge` retention                                                     | verified |
| EDGE-6  | `skills/spec-review/SKILL.md:113-119`                                                                                                     | Direct doc check of Round 3 circuit breaker & Part 1/judgment vs factual split                                               | verified |
| EDGE-7  | `skills/finish-work/SKILL.md:40-44,65-74` (`direct` mode on `main`/`master` confirmation & dirty/untracked prompt)                        | Direct doc check of `finish-work` Phase B Step 1 & Step 3                                                                    | verified |
| EDGE-8  | `skills/finish-work/SKILL.md:43-44` (`just verify` red pre-gate stop)                                                                     | Direct doc check of `finish-work` Phase B Step 1                                                                             | verified |
| EDGE-9  | `skills/finish-work/SKILL.md:77-78` (`branch` / `worktree` on `main`/`master` refusal)                                                    | Direct doc check of `finish-work` Phase B Step 3                                                                             | verified |
| EDGE-10 | `skills/finish-work/SKILL.md:79-81` (detached `HEAD` 2-option menu, no local merge)                                                       | Direct doc check of `finish-work` Phase B Step 3                                                                             | verified |
| EDGE-11 | `skills/finish-work/SKILL.md:82-86` (`hasRemoteCI === true` 2-option PR menu, worktree kept)                                              | Direct doc check of `finish-work` Phase B Step 3 & Red Flags                                                                 | verified |
| EDGE-12 | `skills/finish-work/SKILL.md:89-102,130` (post-merge `just verify` failure → `git reset --hard <preMergeHead>`)                           | Direct doc check of `finish-work` Phase B Step 3 & Red Flags                                                                 | verified |
| EDGE-13 | `skills/finish-work/SKILL.md:90-105,123-124` (`branch`/`direct` passing merge warns & preserves `untrackedWorktreeFiles`)                 | Direct doc check of `finish-work` Phase B Step 3 & Step 4                                                                    | verified |
| EDGE-14 | `skills/finish-work/SKILL.md:106-108,119-122` (`worktree` passing merge stops before `git worktree remove` when untracked non-empty)      | Direct doc check of `finish-work` Phase B Step 3 & Step 4                                                                    | verified |
| EDGE-15 | `skills/finish-work/SKILL.md:45-46,111-115,133` (explicit discard requires typed `'discard'` & checks `untrackedWorktreeFiles`)           | Direct doc check of `finish-work` Phase B Step 1, Step 3, & Red Flags                                                        | verified |
| EDGE-16 | `skills/systematic-debugging/SKILL.md:74-78,89`                                                                                           | Direct doc check confirming stop before fix #4 after 3 failures + `validate-plugin.mjs` skill check                          | verified |
| EDGE-17 | `skills/brainstorm-spec/SKILL.md:18-40`                                                                                                   | Direct doc check of Tier 1/2 fast exit vs fuzzy anti-steering + 2–3 approaches                                               | verified |
| EDGE-18 | `skills/implement-from-spec/references/continuous-execution.md:10-65`                                                                     | Direct doc check of `.popperpowers/ledger/` recovery, 4 pause triggers, & pre-cleanup deletion                               | verified |
| EDGE-19 | `scripts/validate-plugin.mjs:346-401,463-474,554-555` (`validateLocalMarkdownLinks` + `MAX_RULE_BYTES` check)                             | `tests/validate-plugin.test.mjs` (`CR-0007 INV-1/EDGE-19` & live-repo `< 24,000` B check)                                    | verified |
| EDGE-20 | `scripts/validate-plugin.mjs:269-344` (`extractLocalMarkdownLinks` fence/code/scheme/anchor/title filtering)                              | `tests/validate-plugin.test.mjs` (`CR-0007 EDGE-20`)                                                                         | verified |

## Slice plan

1. **Fresh-evidence gate, `systematic-debugging`, & test-falsification reference:** update
   `rules/AGENTS.md`, create `skills/systematic-debugging/SKILL.md` + 3 references (`root-cause-tracing.md`,
   `defense-in-depth.md`, `condition-based-waiting.md`), create
   `skills/implement-from-spec/references/writing-good-tests.md`; verify `just verify`.
2. **Core skill & plan upgrades:** upgrade `skills/brainstorm-spec/SKILL.md`,
   `skills/spec-review/SKILL.md`, `skills/implement-from-spec/SKILL.md` (+
   `references/antigravity-tools.md`, `references/continuous-execution.md`), and
   `templates/plan-template.md`; verify `just verify`.
3. **`finish-work`, link validator, `.gitignore`, tests, & docs:** create
   `skills/finish-work/SKILL.md`, add `.popperpowers/` to `.gitignore` and `templates/gitignore`,
   extend `scripts/validate-plugin.mjs` + `tests/validate-plugin.test.mjs` with relative-link checks
   and 8-skill coverage, update `README.md`; complete traceability, run `just verify` fresh, run
   `spec-review`, fix any findings, flip `Status: implemented`, and re-run `just verify` fresh after
   the final edit.
