# NNNN — plan for CR-NNNN

Linked CR: docs/specs/NNNN-<short-title>.md
Only for changes spanning multiple days or more than one slice; small CRs go
straight to implementation.

## Pre-flight interface conflict scan

Before Slice 1, compare every slice's `Produces:` against downstream slices'
`Consumes:` blocks. Resolve any signature, type, or ownership conflict against
the linked CR first and record the check here (or `"No shared interfaces."`).

## Review Focus

Top 3–5 failure modes or boundary inputs the CR implies that happy-path checks
alone could miss — one line each, paired with the slice and test/guard pinning
it:

- `<failure mode / input class>` → `<Slice N: test or static guard>`

## Slices

Ordered so each ends with `just verify` green and something runnable. Thin
end-to-end beats thick layer-by-layer; sequence the riskiest invariants first.

### Slice 1: `<title>`

- Delivers: `<the thin end-to-end increment>`
- Touches: `<files/modules>`
- Interfaces:
  - Consumes: `<exact signatures/types used from prior slices, or none>`
  - Produces: `<exact signatures/types downstream slices depend on, or none>`
- Spec items covered (cite CR): INV-n, TR-n, EDGE-n
- Tests/checks written in this slice: `<property: …>` / `<example: …>` / `<type/guard: …>`

### Slice 2: …

## Out-of-slice sequencing

Anything deliberately deferred to a later CR (cite `docs/SHORTCUTS.md` entry
`SC-n`).
