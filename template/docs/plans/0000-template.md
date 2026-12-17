# NNNN — plan for CR-NNNN

Linked CR: docs/specs/NNNN-<short-title>.md
Only for changes spanning multiple days or more than one slice; small CRs
go straight to implementation.

## Slices

Ordered so each ends with `just verify` green and something runnable.
Thin end-to-end beats thick layer-by-layer.

### Slice 1: <title>

- Delivers: <the thin end-to-end increment>
- Touches: <files/modules>
- Invariants/edge cases covered (cite CR): INV-n, EDGE-n
- Tests written in this slice: <property: …> / <example: …>

### Slice 2: …

## Out-of-slice sequencing

Anything deliberately deferred to a later CR (cite SHORTCUTS.md entry).
