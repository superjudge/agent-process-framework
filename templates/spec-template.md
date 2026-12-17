# NNNN — Short title

Status: draft <!-- draft | approved | implemented | superseded by NNNN -->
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

For non-trivial operations, include light behavioral clauses:

- _Requires (Pre):_ what must hold before calling.
- _Ensures (Post):_ what holds after calling.
- _Unchanged (Frame):_ what state, files, or fields must NOT change.

## Domain model & state

Omit this section entirely if the change is stateless or purely structural.

- **Vocabulary & predicates:** exact definitions of domain nouns and states
  (no vague "active" or "valid" without a predicate).
- **Initial state:** starting state of the entity or system.
- **Transitions:** enumerate allowed `A → B` moves and explicitly disallowed
  moves tagged `[FORBIDDEN]` in the same `TR-n` series so every transition is
  traceable:
  - TR-1: `<state A> → <state B>` on `<trigger>` (guard: `<condition>`)
  - TR-2 [FORBIDDEN]: `<state X> → <state Y>` — `<why disallowed>`

## Invariants

Things that must ALWAYS be true after this change, in any state, under
any input. Enumerated list — one statement per line, testable wording
("X never happens when Y" / "Z is a pure function of W").

- INV-1:
- INV-2:

Encode invariants in types first, runtime guards/assertions second, and
property/fuzz tests third. These become the checklist during review.

## Edge cases

Enumerated list. Empty inputs, boundary values, concurrency/races,
malformed input, partial failure, the weird-but-real cases from the
problem domain. Each maps to a check in the implementing slice.

When behavior depends on 2+ flags, roles, modes, or states, include a
complete Markdown decision table (including impossible/forbidden rows) with
an `ID` column assigning `EDGE-n` directly to each non-happy-path, boundary,
or impossible row (do not duplicate those rows as bullets below):

| ID     | Flag/State A | Flag/State B | Expected behavior         |
| ------ | ------------ | ------------ | ------------------------- |
| —      | happy        | happy        | normal path               |
| EDGE-1 | happy        | edge         | `<expected outcome>`      |
| EDGE-2 | invalid      | any          | `<rejected / impossible>` |

For single-axis edge cases (or additional cases outside the table):

- EDGE-3:

## Architectural decisions

Any decision made here that binds future changes gets a global ADR number.
Numbers are GLOBAL across all CRs, monotonically increasing: next number =
1 + the highest ADR-nnnn anywhere in docs/ (grep for it; the review step
checks this). Referenced later by id: `rg 'ADR-0007' docs/`.

Format per decision:

- ADR-0001: `<imperative one-line decision, e.g. "Store sessions in Postgres, not memory">`
  - Context: `<what forced the choice>`
  - Consequences: `<what this rules out, what it commits us to>`

Omit the section entirely if the CR makes no durable decisions.

## Non-goals

Explicitly out of scope for THIS spec. Anything listed here that the
implementation does anyway is a review finding.

## Open questions

Unresolved items. None may remain by the time status moves to
`approved`; resolve each in this doc (decision + rationale) or split
into a new spec.

## Verification

What `just verify` will exercise for this change: which property tests,
edge-case tests, static type/exhaustiveness checks, or new lint/gate
stages the retrospective obligation suggests.

### Traceability

Populate row-by-row in the implementing slice while Status is `approved`.
Closed `Status` vocabulary: `pending | verified | excluded`.

- `Enforced at`: `path:line`, type/enum definition, runtime guard, or (for
  doc/process CRs) normative doc/script path.
- `Verified by`: any mechanical check in `just verify` (property/fuzz/example
  test, compile-time type check in `build`, lint rule, or gate check), or —
  for doc/process CRs where no automated gate check applies — a concrete
  file/diff check or pre-approved manual smoke check independently audited
  during `spec-review`. For `excluded` rows, record the exclusion rationale
  (and Ruling ref if added mid-implementation) in this column.
- `excluded`: valid only if pre-approved in this section or backed by a dated
  Ruling in `## Amendments` (never for an unimplemented requirement).

Zero `pending` rows may remain when `spec-review` completes. Omit `TR-*`
rows if `## Domain model & state` was omitted.

| ID     | Enforced at (type/guard/code) | Verified by (test/check) | Status  |
| ------ | ----------------------------- | ------------------------ | ------- |
| INV-1  |                               |                          | pending |
| TR-1   |                               |                          | pending |
| EDGE-1 |                               |                          | pending |
