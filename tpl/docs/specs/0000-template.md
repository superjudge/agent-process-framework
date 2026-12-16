# NNNN — Short title

Status: draft          <!-- draft | approved | implemented | superseded by NNNN -->
Date: YYYY-MM-DD
Author:

## Problem

What is wrong or missing, stated so a stranger understands it. Include the
observable symptom or the capability gap, not the solution.

## Constraints

Hard boundaries: languages/frameworks in use, perf budgets, compat,
security/privacy, deadline, "must not break X".

## Contracts

Every interface this change creates or touches — for each side:
signatures, types, schemas, error modes. Two-sided changes (backend/
frontend, module/module) must fix the contract HERE before either side
is implemented. Paste actual signatures, not descriptions of them.

## Invariants

Things that must ALWAYS be true after this change, in any state, under
any input. Enumerated list — one statement per line, testable wording
("X never happens when Y" / "Z is a pure function of W").

- INV-1:
- INV-2:

These become property/fuzz tests during implementation and the checklist
during review.

## Edge cases

Enumerated list. Empty inputs, boundary values, concurrency/races,
malformed input, partial failure, the weird-but-real cases from the
problem domain. Each will map to a test in the implementing slice.

- EDGE-1:
- EDGE-2:

## Architectural decisions

Any decision made here that binds future changes gets a global ADR number.
Numbers are GLOBAL across all CRs, monotonically increasing: next number =
1 + the highest ADR-nnnn anywhere in docs/ (grep for it; the review step
checks this). Referenced later by id: `rg 'ADR-0007' docs/`.

Format per decision:

- ADR-0001: <imperative one-line decision, e.g. "Store sessions in Postgres,
  not memory">
  - Context: <what forced the choice>
  - Consequences: <what this rules out, what it commits us to>

Omit the section entirely if the CR makes no durable decisions.

## Non-goals

Explicitly out of scope for THIS spec. Anything listed here that the
implementation does anyway is a review finding.

## Open questions

Unresolved items. None may remain by the time status moves to
`approved`; resolve each in this doc (decision + rationale) or split
into a new spec.

## Verification plan

What `just verify` will exercise for this change: which property tests,
which edge-case tests, any new lint/check the retrospective obligation
suggests.
