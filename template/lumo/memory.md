# Memory

Notes Lumo Code keeps across sessions. Edit freely.

## Process orientation (seeded by the generator; AGENTS.md is the canon)

This project follows the process rules in AGENTS.md at the repo root:
three-tier sizing ladder with automatic escalators, semi-formal Tier 3 specs
(Pre/Post/Frame, optional `TR-n`, decision tables, `## Verification`
traceability) with read-only `falsify-spec` before approval, spec lifecycle
draft→approved→implemented (flipping to implemented only after `spec-review`),
vertical slices (types → guards → tests + traceability in the same slice, no
TDD), exactly one merge gate = `just verify`, Popperian `spec-review`, and
mandatory retrospectives that convert escaped counterexamples into mechanical
checks. Full text: AGENTS.md. Working docs live in docs/ (specs/, plans/,
BACKLOG.md, SHORTCUTS.md). Git: never commit to main; branches per
AGENTS.md's Isolation mode (single: branch in main checkout; worktree:
one worktree per CR, main checkout stays on main).

<!-- Append session learnings below this line. Keep facts one line each;
     prune stale or contradicted entries instead of stacking corrections. -->
