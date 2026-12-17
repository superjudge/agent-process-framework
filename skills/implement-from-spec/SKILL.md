---
name: implement-from-spec
description: >-
  Implement a CR slice by slice per the project process. Use when working from
  an approved spec in docs/specs/. Don't use for changes with no spec (sizing
  rules in rules/AGENTS.md decide).
---

# Implement from spec

Input: an `approved` CR at `docs/specs/NNNN-…` (large ones also have
`docs/plans/NNNN-plan.md`).

## Before coding

1. Confirm status is `approved` and open-questions are empty. If neither,
   go run the brainstorm-spec skill instead — do not implement against a
   draft.
2. Reread the CR's `Contracts` (including `Requires`/`Ensures`/`Unchanged`),
   `Domain model & state` (`TR-n`, if present), `Invariants`, and
   `Edge cases`. These drive everything; not the Problem prose.

## Slice loop (repeat until the CR is done)

Each slice:

1. **Slice selection**: take the thinnest end-to-end increment not yet
   built (per the plan, or your own slicing if no plan exists), favoring
   riskiest invariants first. End-to-end beats layer-by-layer: a slice
   that ends runnable beats three stacked half-layers.
2. **Contract first**: if the slice spans two sides, stub both sides
   against the CR's contract before filling either.
3. **Implement with the enforcement hierarchy**, freeform (no TDD):
   - **Types first:** encode invariants and `[FORBIDDEN]` transitions in
     the type system so illegal states are unrepresentable.
   - **Runtime guards/assertions second:** enforce remaining preconditions,
     postconditions, and frame boundaries at runtime.
   - **Tests third (in the same slice):** derive from the CR's lists.
     - `INV-n` and `TR-n` → property/fuzz tests where feasible (write
       "for all", not "for this example"), or compile-time type/exhaustiveness
       checks verified by `build`.
     - `EDGE-n` → example tests, one per `EDGE-n`.
     - Cite `CR-NNNN INV-k` / `TR-k` / `EDGE-k` in test names or concise
       guard comments for grep traceability.
     - Tests never accumulate to the end. A slice is not done without them.
4. **Update `## Verification` traceability rows in the same slice.**
   Record `Enforced at`, `Verified by`, and `Status` (`verified` or
   pre-approved `excluded`) for every ID covered in this slice:
   - Transitioning `pending → verified` (backed by a test, compile-time
     type check in `build`, lint rule, or gate check in `just verify` —
     or, for doc/process CRs, a concrete file/diff check or pre-approved
     manual smoke check actually run in this slice) requires no Ruling.
     Never cite a review step that has not run yet.
   - Marking a previously planned check `excluded` mid-slice requires a
     dated Ruling in `## Amendments` (`CR-0002 INV-4`), and the exclusion
     rationale (plus Ruling ref) goes in `Verified by`. Skipping a
     required behavior is never a valid `excluded` status.
5. **Run `just verify`.** Green or keep working. Definition of done is
   verify, not "I think it works".
6. **Ledger any deviation, now.** If reality forced you away from the
   CR during this slice (a contract differed, an edge case couldn't be
   met as written, a different mechanism had to be used), record a
   **Ruling** in the CR's Amendments section before moving on:

   ```text
   - YYYY-MM-DD: Ruling — <what deviated> because <why>.
     Cost-if-wrong: <what breaks if this is the wrong call>.
   ```

   Rulings are append-only; a later ruling supersedes an earlier one
   (say so explicitly). A deviation without a ruling is a decision
   made in secret — the review step treats undisclosed drift as a
   finding even when the code is good. If the deviation amounts to an
   open question (the CR didn't anticipate this at all), stop and
   resolve the doc first instead of ruling.

7. **Stop and report the slice to the user** before starting the next.
   Report includes any rulings made this slice.

## Finish

- Confirm every `INV-n`, `EDGE-n`, and `TR-n` row in `## Verification`
  is `verified` or legitimately `excluded` (zero `pending` rows).
- **Leave `Status: approved`** and run `skills/spec-review` (in a fresh
  reviewer context when supported). Do not freeze the CR as `implemented`
  before review passes.
- Only after `spec-review` passes with zero unresolved findings and
  `just verify` is green, flip `Status: approved → implemented` as the
  final pre-merge step.
- Say clearly: what was built, what verify ran, what remains.

## Violations to avoid

- Implementing against a draft spec.
- Writing tests or populating traceability rows at the end instead of per
  slice.
- Flipping `Status` to `implemented` before `spec-review` passes.
- Marking an unimplemented requirement or unledgered test skip `excluded`.
- Passing verify by weakening a check instead of fixing code.
- Silently resolving an open question mid-implementation instead of
  taking it back to the CR.
- Making a mid-slice deviation without ledgering a Ruling — including
  the "small" ones; size is not the criterion, secrecy is.
- Building a contract nobody specified because "it was natural" — if
  two sides exist and the CR didn't fix it, stop.
