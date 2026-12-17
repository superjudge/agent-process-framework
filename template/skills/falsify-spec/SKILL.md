---
name: falsify-spec
description: Run a read-only Popperian small-scope falsification pass on a draft CR spec before approval to hunt for minimal counterexamples, frame leaks, contradictions, and ambiguities. Use after drafting a CR and before user approval; never run on approved or implemented specs.
---

# Falsify spec

Input: a `draft` CR at `docs/specs/NNNN-…` (no implementation code yet).

- _Requires:_ CR `Status` is `draft`.
- _Ensures:_ emits a structured falsification report covering all five
  attack vectors below.
- _Unchanged (Frame):_ strictly **read-only** — edit no files (neither code
  nor the CR itself), never change CR `Status`, and never run on `approved`,
  `implemented`, or `superseded by NNNN` specs.

Prefer running this skill in a **fresh read-only context / critic subagent**
separate from the spec author so authoring blind spots do not carry over.
On single-context hosts without subagent support, run it as an explicit
separate critic pass with no file edits.

## Procedure (Small-Scope Hypothesis)

Assume the draft spec has a fatal flaw. Following Popperian falsification
and Alloy's Small-Scope Hypothesis, hunt for the **smallest concrete
instance** (e.g., 2–3 entities, 2 states, 1 boundary or partial failure)
that breaks the model across all five vectors:

1. **Contract / Invariant violation** — construct an input or state sequence
   that satisfies `Contracts` (`Requires`) yet violates `Ensures` or an
   `INV-n`.
2. **Frame leak** — check `Unchanged (Frame)` and existing repo contracts:
   what unrelated state, files, lifecycles, or downstream callers could an
   operation silently mutate or break?
3. **Undefined state, transition, or decision cell** — when stateful or
   multi-flag, find a combination missing from the decision table, an
   unhandled state, or a `[FORBIDDEN]` `TR-n` with no clear guard/ID.
4. **Mutual contradiction** — find two items across `INV-n`, `TR-n`,
   `Contracts`, `Constraints`, `Non-goals`, or prior CRs that cannot hold
   simultaneously.
5. **Vague predicate or hidden ambiguity** — find an undefined term
   ("valid", "active", "populated", "confirmed") or hidden TBD that two
   implementers would resolve differently.

## Output format

Findings only, grounded in exact section/line citations:

    COUNTEREXAMPLE [<ID or section>]: <minimal concrete scenario> → <what breaks>

For any vector with no findings, state explicitly:
`No counterexample found within small scope.`

## Anti-patterns

- Rubber-stamping ("Looks comprehensive!", "All cases covered") without
  attempting concrete scenarios per vector.
- Editing the draft CR or code directly from the critic pass.
- Inventing speculative, far-fetched scenarios instead of minimal, concrete
  counterexamples.
- Re-litigating items explicitly listed under `## Non-goals` unless they
  contradict a Constraint or Invariant.
