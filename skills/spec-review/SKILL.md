---
name: spec-review
description: >-
  Run a two-part Popperian falsification and structural/reasonable-person
  critique of a diff against its approved CR spec (invariants, transitions,
  contracts, edge cases, traceability, non-goals) before merge. Use when
  reviewing completed work that has a spec; not for unspecced diffs.
---

# Spec review

Input: a diff (staged, branch, or described) plus its `approved` CR at
`docs/specs/NNNN-…`.

Run this skill in a **fresh read-only context / `research` subagent** separate
from the implementer whenever supported; on single-context hosts, run it as an
explicit separate critic pass. Reviewer edits **no files** and never flips CR
`Status`. Confirm CR `Status` is still `approved` (not prematurely frozen as
`implemented`).

## Part 1: Popperian spec-falsification (always blocking)

Assume the diff has at least one flaw. Walk these lists from the CR in order
and actively attempt to **falsify** the implementation against each:

1. **Invariants (`INV-n`) & Transitions (`TR-n`, allowed and `[FORBIDDEN]`)**
   — for each, try to construct a minimal concrete counterexample
   (`inputs + state sequence + file:line`) that violates it. Think states, not happy
   paths: concurrent callers, restart, partial failure, bad input, forbidden
   state moves. Each `INV-n` and `TR-n` must be verified by a mechanical check
   in `just verify`, a concrete doc/diff or pre-approved manual smoke check for
   doc/process CRs, or a valid exclusion. Unmapped and unexcluded = `FINDING`.
2. **Contracts (`Requires` / `Ensures` / `Unchanged`)** — verify the
   implemented interface matches pasted signatures exactly, and attempt to
   falsify preconditions, postconditions, and frame conditions (`Unchanged`: did
   the diff silently mutate unrelated state?). Any invented endpoint, type, or
   schema not in the CR is a `FINDING`, however reasonable it seemed.
3. **Edge cases (`EDGE-n` and decision tables)** — for each: handled,
   verified, or legitimately excluded? An edge case quietly dropped from the CR
   during implementation is a worse finding than unhandled code: the doc lied.
4. **Test falsifiability** — spot-check new or changed tests against
   [writing-good-tests.md](../implement-from-spec/references/writing-good-tests.md):
   flag mirror assertions, mock-only assertions, or tautological tests as
   `FINDING`.
5. **Traceability audit (`## Verification`)** — for CRs using the traceability
   table (earlier `approved` CRs using `## Verification plan` are
   grandfathered): confirm every `INV-n`, `TR-n`, and `EDGE-n` has a
   non-`pending` row pointing to real enforcement and real verification, or to
   a pre-approved / Ruling-backed `excluded` rationale in `Verified by`.
   Missing, `pending`, unbacked, premature, or unledgered `excluded` rows =
   `FINDING`.
6. **Non-goals, Spec drift, & ADR hygiene** — did the diff do anything listed
   under `## Non-goals`? Did reality force code away from the CR without a
   Ruling? Check `docs/` for the highest `ADR-nnnn` and verify any new durable
   decision has the next `ADR-nnnn` recorded in the CR.

## Part 2: Structural & reasonable-person check (tiered gating)

The linter owns formatting and mechanical lint rules, but linters miss design
sprawl and silent spec omissions. Check the diff for:

1. **Structural sprawl or duplication** — overgrown multi-responsibility
   helpers, verbatim duplicated logic blocks, or swallowed errors introduced by
   the diff.
2. **Reasonable-person expectations** — obvious failure modes or user-facing
   breakage a reasonable person would expect handled even where the CR was
   silent.
3. **Mandatory `Declined to judge` list** — before your verdict, list every
   out-of-spec item you considered and set aside (one line each with rationale,
   or `"None."`) so nothing is dropped silently. The implementer (or user)
   triages every line: confirmed user-facing gaps escalate to Part 2
   `Important`; confirmed out-of-scope / `Non-goal` items stay set aside with a
   brief technical note.

**Tiered Part 2 gating:**

- **`Critical` / `Important`** (plus confirmed `Declined to judge` gaps):
  **block** `Status: approved → implemented` until fixed, settled via factual
  Ruling (`CR-0002 EDGE-5`), or arbitrated by the user.
- **`Minor`**: **never blocks** merge. Reviewer remains strictly read-only; the
  implementer reports `Minor` items in the final summary / PR body and logs an
  `SC-<n>` entry in `docs/SHORTCUTS.md` ONLY when a concrete revisit trigger
  exists.

## Output format

Report concrete findings tied to IDs/contracts or Part 2 severities, a
`Declined to judge` section, and a concise corroboration line for every
category with zero findings:

```text
FINDING [EDGE-3]: HTTP 429 response not handled in retry loop
  (client/retry.go:42). CR lists it; no test covers it.

PART 2 [Important]: Duplicated token-parsing helper in a.mjs:40 and b.mjs:88.

Declined to judge:
- None.

Invariants (INV-1..3): No findings — corroborated via types/tests
  (traceability rows verified).
```

A review that says `"looks fine"` without walking every category did not happen.

## Scoped re-review and 3-round cap (`fixRound` `0..3`)

- Initial review is `fixRound = 0`; each fix wave + scoped re-review increments
  `fixRound` (`1..3`).
- Scoped re-review inspects **the fix diff, its covering tests, and any direct
  callers, callees, or shared contracts touched by the fix** — without
  re-crawling unrelated branch code.
- **Circuit breaker at Round 3:** Never run a Round 4 fix loop. If blocking
  findings remain open after Round 3's re-review, stop looping:
  - **Factual disputes** in Part 1 or Part 2
    (`"this test does cover INV-2 at path:line"`) may be settled by the
    implementer via dated Ruling per `CR-0002 EDGE-5`.
  - **Confirmed unmet Part 1 defects** or **Part 2 judgment/scope trade-offs**
    MUST escalate to **user arbitration** (never waived by implementer Ruling).

Once zero unresolved blocking findings remain and fresh `just verify` passes,
the implementer flips CR `Status: approved → implemented` before merge.

## Receiving findings (when your work is the diff under review)

1. **READ** the full findings list before responding to any item.
2. **VERIFY before implementing.** Locate each finding in the actual code
   (`path:line`) or reproduce it. If unconfirmed, treat it as disputed.
3. **Respond per item, in order of severity** (blocking → simple → complex).
   Confirmed findings get fixed and tested; unconfirmed ones get reasoned
   technical pushback citing the CR.
4. **Pushback is legitimate and expected** when a finding is wrong, breaks
   something, conflicts with the CR, or violates YAGNI. Never respond with
   performative agreement (`"You're absolutely right!"`, gratitude).
5. **Dispute resolution (`CR-0002 EDGE-5`):** factual disagreements are
   settled by the implementer and recorded as a dated Ruling in `## Amendments`.
   Unmet requirements or disagreements that change what gets built go to the
   user. Neither side implements or rejects unilaterally beyond that split.
6. **Test every fix** per
   [writing-good-tests.md](../implement-from-spec/references/writing-good-tests.md),
   update affected `## Verification` traceability rows, and run fresh
   `just verify`.
