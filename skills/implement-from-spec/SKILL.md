---
name: implement-from-spec
description: Implement a CR slice by slice per the project process. Use when working from an approved spec in docs/specs/. Don't use for changes with no spec (threshold rules in AGENTS.md decide).
---

# Implement from spec

Input: an `approved` CR at `docs/specs/NNNN-…` (large ones also have
`docs/plans/NNNN-plan.md`).

## Before coding

1. Confirm status is `approved` and open-questions are empty. If neither,
   go run the brainstorm-spec skill instead — do not implement against a
   draft.
2. Reread the CR's Contracts, Invariants, Edge cases. These drive
   everything; not the Problem prose.

## Slice loop (repeat until the CR is done)

Each slice:

1. **Slice selection**: take the thinnest end-to-end increment not yet
   built (per the plan, or your own slicing if no plan exists). End-to-end
   beats layer-by-layer: a slice that ends runnable beats three stacked
   half-layers.
2. **Contract first**: if the slice spans two sides, stub both sides
   against the CR's contract before filling either.
3. **Implement**, freeform — no test-first ceremony.
4. **Tests in the same slice**: derive from the CR's lists.
   - Invariants → property/fuzz tests where feasible (write "for all",
     not "for this example").
   - Edge cases → example tests, one per EDGE-n.
   - Tests never accumulate to the end. A slice is not done without them.
5. **Run `just verify`.** Green or keep working. Definition of done is
   verify, not "I think it works".
6. **Stop and report the slice to the user** before starting the next.

## Finish

- Walk the CR's invariant and edge-case lists; confirm each maps to a
  test or is deliberately excluded with a reason recorded in the CR.
- Update the CR status to `implemented`.
- Say clearly: what was built, what verify ran, what remains.

## Violations to avoid

- Implementing against a draft spec.
- Writing tests at the end instead of per slice.
- Passing verify by weakening a check instead of fixing code.
- Silently resolving an open question mid-implementation instead of
  taking it back to the CR.
- Building a contract nobody specified because "it was natural" — if
  two sides exist and the CR didn't fix it, stop.
