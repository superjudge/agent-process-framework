---
name: implement-from-spec
description: >-
  Implement an approved CR slice by slice per the project process (types,
  guards, falsifiable tests, traceability). Defaults to per-slice human
  checkpoints with opt-in continuous execution for multi-slice plans.
---

# Implement from spec

Input: an `approved` CR at `docs/specs/NNNN-…` (and a plan from
[plan-template.md](../../templates/plan-template.md) for multi-slice CRs).

- **Default execution mode (`interactive`):** Pause and report after each
  slice.
- **Opt-in continuous mode (`continuous`):** ONLY when the user explicitly
  requests executing slices straight through without pausing, read and follow
  [continuous-execution.md](references/continuous-execution.md).
- For Antigravity tool equivalents (`research` vs `self` subagents,
  `update_steps`), see [antigravity-tools.md](references/antigravity-tools.md).

## Before coding

1. Confirm status is `approved` and `## Open questions` is empty. If neither,
   run [brainstorm-spec](../brainstorm-spec/SKILL.md) first — do not implement
   against a draft.
2. Reread the CR's `Contracts` (`Requires`/`Ensures`/`Unchanged`),
   `Domain model & state` (`TR-n`, if present), `Invariants`, and `Edge cases`.
   These drive everything, not the Problem prose.
3. If a multi-slice plan exists, complete its **Pre-flight interface conflict
   scan** before Slice 1.

## Slice loop (repeat until the CR is done)

Each slice:

1. **Slice selection:** take the thinnest end-to-end increment not yet built
   (per the plan, or your own slicing if no plan exists), favoring riskiest
   invariants first. End-to-end beats layer-by-layer: a runnable slice beats
   three stacked half-layers.
2. **Contract first:** if the slice spans two sides, stub both sides against
   the CR's contract before filling either.
3. **Implement with the enforcement hierarchy**, freeform (no TDD):
   - **Types first:** encode invariants and `[FORBIDDEN]` transitions in the
     type system so illegal states are unrepresentable.
   - **Runtime guards/assertions second:** enforce remaining preconditions,
     postconditions, and frame boundaries at runtime.
   - **Tests third (in the same slice):** derive from the CR's lists following
     [writing-good-tests.md](references/writing-good-tests.md):
     - `INV-n` and `TR-n` → property/fuzz tests where feasible (write
       `"for all"`, not `"for this example"`), or compile-time type/exhaustiveness
       checks verified by `build`.
     - `EDGE-n` → example tests, one per `EDGE-n`.
     - Cite `CR-NNNN INV-k` / `TR-k` / `EDGE-k` in test names or concise guard
       comments for grep traceability.
     - Run the **Mental Mutation Check** before finishing the slice. Tests
       never accumulate to the end.
4. **Update `## Verification` traceability rows in the same slice.** Record
   `Enforced at`, `Verified by`, and `Status` (`verified` or pre-approved
   `excluded`) for every ID covered in this slice:
   - Transitioning `pending → verified` (backed by a test, compile-time check
     in `build`, lint rule, or gate check in `just verify` — or, for
     doc/process CRs, a concrete file/diff check or pre-approved smoke check run
     in this slice) requires no Ruling. Never cite a review step that has not
     run yet.
   - Marking a previously planned check `excluded` mid-slice requires a dated
     Ruling in `## Amendments` (`CR-0002 INV-4`), and the exclusion rationale
     (plus Ruling ref) goes in `Verified by`. Skipping a required behavior is
     never a valid `excluded` status.
5. **Run `just verify` fresh.** Green or keep working. Never claim
   `"should pass"` or rely on a pre-edit run.
6. **Ledger any deviation, now.** If reality forced you away from the CR during
   this slice, record a **Ruling** in `## Amendments` before moving on:

   ```text
   - YYYY-MM-DD: Ruling — <what deviated> because <why>.
     Cost-if-wrong: <what breaks if this is the wrong call>.
   ```

   Rulings are append-only; a later ruling supersedes an earlier one (say so
   explicitly). A deviation without a ruling is a decision made in secret. If
   the deviation amounts to an open question, stop and resolve the CR first.

7. **Report the slice** (default `interactive` mode: stop and report what was
   built, verification output, and any Rulings before starting the next slice).

## Finish

- Confirm every `INV-n`, `EDGE-n`, and `TR-n` row in `## Verification` is
  `verified` or legitimately `excluded` (zero `pending` rows).
- **Leave `Status: approved`** and run [spec-review](../spec-review/SKILL.md)
  in a fresh read-only `research` subagent when supported. Do not freeze the CR
  as `implemented` before review passes.
- Only after `spec-review` passes with zero unresolved blocking findings and
  fresh `just verify` passes after the final edit, flip
  `Status: approved → implemented` as the final pre-merge step.
- Say clearly: what was built, exact fresh `just verify` results, any deferred
  `Minor` items, and what remains (e.g. `finish-work` integration).

## Red Flags and Violations to Avoid

| Rationalization / Violation             | Reality                                                  |
| --------------------------------------- | -------------------------------------------------------- |
| "Write tests / traceability at the end" | Violates vertical slicing; each slice ships verified.    |
| "It's small, skip the Ruling"           | Size is not the criterion; secrecy is. Ledger it now.    |
| "Tests should pass, I checked earlier"  | Run `just verify` fresh after the final edit.            |
| "Mirror the helper to compute expected" | Tautological test; derive expectations independently.    |
| "Flip implemented before spec-review"   | Review runs while `approved`; freeze only after passing. |
| "Build an unspecified extra interface"  | Unspecified two-sided contracts violate Contract First.  |
