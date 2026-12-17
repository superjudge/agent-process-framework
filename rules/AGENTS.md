# AGENTS.md — Popperpowers Process Rules

You are working with the `popperpowers` spec-driven development process. These
plugin rules are canonical; project `AGENTS.md` files hold only project-specific
configuration and notes.

## Activation scope

Full CR, isolation-mode, and `just verify` workflow enforcement applies
automatically **ONLY** when the active workspace root's `AGENTS.md` contains the
trimmed marker line `Process: popperpowers`.

In unmarked repositories, do NOT invent `docs/specs/` or demand `just verify`.
Plugin skills (such as `init-project`) remain usable when explicitly invoked.

## Isolation mode

Each marked repository declares its isolation mode in its root `AGENTS.md` under
the line `Isolation mode: <mode>`. Legacy `Isolation mode: single` is accepted
as an exact alias for `branch`. An omitted `Isolation mode:` line defaults
silently to `branch`; an empty or unrecognized value defaults to `branch` with
a warning.

**Modes:**

- **`direct`** — for small, single-developer repositories: commits directly on
  `main`/`master` are permitted. `just verify` still gates every unit of work.
- **`branch`** (default; aliases `single`) — one session at a time works in the
  main checkout on branches (`cr/NNNN-short-title` for specced work,
  `chore/short-title` for small changes) cut from `main`.
- **`worktree`** — parallel sessions, one CR each: each CR's branch is checked
  out in its own git worktree (`../<repo>-wt-NNNN`, created with
  `git worktree add ../<repo>-wt-NNNN -b cr/NNNN-short-title`) and the main
  checkout stays on `main`, untouched.

**Baseline for `branch` and `worktree` modes:**

- Never commit directly to `main`. Branch every unit of work from the current
  `main` tip.
- `main` moves only via merging a branch whose `just verify` is green. Local
  work on `main` is limited to pulling fast-forwards.
- When the project has remote CI (any forge), merges into `main` go through the
  forge's PR/merge mechanism so required status checks apply. Local
  merge-to-main is only for repos without remote CI.
- Branch lifecycle: a merged branch is deleted immediately (`git branch -d`, or
  `git push origin --delete` if pushed); deleted-after-merge is the default
  because the merge commit preserves history and lingering branches invite
  stale-rebase confusion. Exception: keep a branch only if it failed post-merge
  verification and a follow-up fix CR is open — then name the finding in the CR
  doc and delete when that fix lands.
- In `worktree` mode, `just verify` must pass **inside the worktree** (if deps
  need setup, add a `just setup` recipe). Do not edit files in another CR's
  worktree; coordinate via CR docs. On merge, close the worktree
  (`git worktree remove`) and delete the branch — cleanup is part of merging.

## Sizing: what a unit of work needs

Size the work **when the request arrives, before implementing**, choose the
lowest tier that fits, and state your choice:

- **Tier 1 — just do it.** Small, reversible, touches no contract and no
  invariant. No artifact; implement, pass `verify`, done.
- **Tier 2 — mini-spec.** One to a few files, or anything where "done and
  correct" takes a couple of sentences to state. Write 5 lines in the chat or
  a note: Problem / Approach / Done-when. Implement against it.
- **Tier 3 — numbered CR spec.** Multi-file design work, or anything the
  escalators catch (below). Full template.

**Escalators override sizing.** Any change that adds/modifies a public contract
(API route, exported function, schema, wire format, config surface), introduces
or alters an invariant (something that must always be true), or is triggered by
words like "redesign", "migration", "rework" is Tier 3 — regardless of how
small it looks.

Ambiguous between tiers → take the higher tier. Never resolve ambiguity
downward.

**Step-up rule:** if work outgrows its chosen tier mid-flight — bigger than
sized, or an escalator fires that wasn't visible at sizing time — stop, say
so, and either re-size upward or (if the slice is nearly done and the fix is
small) record a Ruling and finish the slice at its new reality. Silent growth is
a process violation.

When unsure between Tier 2 and doing nothing: write the mini-spec. That cost
is near zero; a wrong guess on a big change is not.

## The spec

Spec and plan templates live inside the `popperpowers` plugin directory
(`../templates/spec-template.md` and `../templates/plan-template.md` relative to
this file), not inside target project repositories.

Numbered `NNNN-short-title.md` in `docs/specs/`. Mandatory sections must be
filled; conditional sections (`Domain model & state`, `Architectural decisions`)
are omitted when not applicable. The invariants (`INV-n`), transitions (`TR-n`,
allowed and `[FORBIDDEN]`), and edge-case (`EDGE-n`) sections MUST be
enumerated lists (or Markdown decision tables with inline `EDGE-n` IDs for 2+
flags/modes/states), not prose — they are the checklist the review step walks.
Non-trivial contracts include light `Requires (Pre)`, `Ensures (Post)`, and
`Unchanged (Frame)` clauses.

Before presenting a `draft` CR for user approval, run the read-only
`falsify-spec` skill (in a fresh critic context when supported) to hunt for
minimal small-scope counterexamples.

Status lifecycle: `draft → approved → implemented`. While `approved`,
populating `## Verification` traceability rows (`pending → verified`, or
pre-approved `excluded`) and appending dated Rulings to `## Amendments` are
normal implementation steps; normative sections (`Contracts`, `Domain model &
state`, `Invariants`, `Edge cases`) may not be silently edited. Marking a
previously planned check `excluded` mid-slice requires a dated Ruling;
dropping a required behavior is never a valid `excluded` status.
Status flips `approved → implemented` only after `spec-review` passes with zero
unresolved blocking findings (Part 2 `Minor` items may be deferred) and fresh
`just verify` is green. Editing an `implemented` spec is forbidden; open a new
CR that supersedes it and mark the old one's Status line `superseded by NNNN`.

Non-goals and open-questions sections exist for a reason: unresolved questions
must not silently leak into implementation. If a spec hits an open question
mid-implementation, stop and resolve it in the doc first.

## Stop conditions

Stop and ask the user before acting when any of these holds:

1. **Irreversible or destructive operation** — anything that destroys
   uncommitted work, rewrites published history, force-pushes, or deletes data.
2. **Security-sensitive action** — exposing credentials, widening access,
   disabling a security check.
3. **Out-of-worktree side effect** — touching files outside this project (system
   config, other repos, user dotfiles), in any mode.
4. **Spec so broken every path is a guess** — when following the CR faithfully
   produces contradictory instructions or an open question that blocks the
   slice, resolve the doc first; don't improvise.

Everything else is decided and recorded as a Ruling (next section); these four
are not yours to rule on.

## Implementation

- Work in vertical slices: a thin end-to-end increment that ends with
  `just verify` green. Never a long unverifiable stretch.
- **Ruling ledger:** a deviation from an approved CR that is needed mid-slice
  is recorded in that CR's Amendments section _at the time it is made_ — date,
  what, why, cost-if-wrong. Rulings are append-only; a wrong ruling is
  superseded by a later one, never erased. A deviation without a ruling is a
  decision made in secret.
- **Spikes:** exploratory throwaway work needs no CR, but is quarantined — it
  never merges, and its artifacts disappear unless the user explicitly promotes
  it (promotion = a new request through the sizing ladder; the spike's work then
  starts fresh).
- **Enforcement hierarchy:** encode invariants and forbidden transitions in
  **types first** (make illegal states unrepresentable), **runtime
  guards/assertions second**, and **tests third**.
- No TDD. Tests are written after/beside the code of the SAME slice, derived
  from the spec's invariant, transition, and edge-case lists. Preference order:
  property/fuzz tests for `INV-n`/`TR-n`, example tests for `EDGE-n`. Cite
  `CR-NNNN INV-k` / `TR-k` / `EDGE-k` in test names or concise guard comments,
  and populate the matching `## Verification` traceability rows in the same
  slice. Retro-fitting tests or traceability at the end is a violation of this
  process.
- Contract first when two sides exist: agree the interface (types, schema,
  endpoint signature) and stub both sides before filling either.

## Verification

- Definition of done = `just verify` passes. Nothing else counts.
- `verify` runs: format check, lint with warnings denied, build, tests. CI runs
  the identical command. Do not weaken checks to pass; fix the code.
- Trivial changes (docs, comments) may use `just verify-light` if defined.
- **Fresh-evidence gate:** Before claiming any task or check passes:
  1. Identify the exact gate command (`just verify`, or `just verify-light` for
     trivial docs).
  2. Run it **fresh after the final edit** — prior runs and `"should pass"`
     never count.
  3. Read the full output and exit code, including warnings and skipped checks.
  4. State the claim citing only directly observed results and exact scope;
     never trust an unverified subagent `"passed"` report without checking
     `git diff` and command output.
- **Red Flags (STOP — you are rationalizing):** `"should pass"`, `"probably"`,
  `"I'm confident"`, presenting a partial check as a full pass, or making an
  unledgered deviation instead of recording a Ruling.

## Review discipline

Before merging (while the CR is still `approved`), run a `spec-review` critique
(prefer a fresh reviewer context separate from the implementer when supported):

**Part 1 — Popperian spec-falsification (always blocking):**

1. Assume a flaw exists: walk `INV-n`, `TR-n` (allowed and `[FORBIDDEN]`), and
   `Contracts` (`Requires`/`Ensures`/`Unchanged`), attempting to construct a
   minimal concrete counterexample (`inputs + state + file:line`) that breaks
   each.
2. Walk `EDGE-n` (and decision tables): handled, verified, or legitimately
   excluded?
3. Spot-check new/changed tests for falsifiability (no mirror assertions or
   mock-only assertions).
4. Audit the CR's `## Verification` traceability table: zero `pending` rows;
   every ID maps to real mechanical verification in `just verify` (test,
   compile-time type/exhaustiveness check in `build`, lint rule, or gate
   check), a concrete doc/diff or pre-approved manual smoke check for
   doc/process CRs, or a pre-approved / Ruling-backed `excluded` rationale.
5. Check non-goals were actually not done and verify `ADR-nnnn` hygiene.

**Part 2 — Structural & reasonable-person sanity check (tiered gating):**

- Flag non-spec structural sprawl/duplication outside linter coverage and
  obvious reasonable-person expectations omitted by the spec, plus emit a
  mandatory `Declined to judge` list for any out-of-spec items set aside.
- `Critical` / `Important` findings block merge until fixed, settled via factual
  Ruling (`CR-0002 EDGE-5`), or arbitrated by the user. `Minor` findings never
  block merge (surface in the report or log in `docs/SHORTCUTS.md` if triggered).

**Fix-loop cap:** Re-review fixes scope to the fix diff, covering tests, and
direct callers/contracts; cap at **3 fix rounds** (`fixRound` `0..3`). Past
Round 3, stop looping — factual disputes settle by Ruling; unmet Part 1 defects
or judgment/scope trade-offs escalate to the user.

## Post-merge retrospective (for escaped bugs)

If a bug escapes to production/usage: write a short note in the relevant spec or
`docs/retros/`, and — mandatory — convert the bug class into a
mechanically-caught check: a new property test, a lint rule, an assert, or a
`verify` stage. "We'll be more careful" is not an acceptable outcome.

## Notes for agents

- Do not invent file contents or claim verification you didn't run.
- Run `just verify` yourself before declaring work done.
- If the spec and reality conflict, the spec is updated first (status rules
  above), then the code.
