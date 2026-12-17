# Memory

Notes Lumo Code keeps across sessions. Edit freely.

## Process orientation (seeded by the generator; AGENTS.md is the canon)

This project follows the process rules in AGENTS.md at the repo root:
spec-required threshold (by examples, not a bare number), spec lifecycle
draft→approved→implemented with amendment-CRs, vertical slices with tests
written in the same slice (no TDD), exactly one merge gate = `just verify`,
spec-critique review against the CR's invariant/edge-case lists, and
mandatory retrospectives that convert escaped bugs into mechanical checks.
Full text: AGENTS.md. Working docs live in docs/ (specs/, plans/,
BACKLOG.md, SHORTCUTS.md). Git: never commit to main; branches per
AGENTS.md's Isolation mode (single: branch in main checkout; worktree:
one worktree per CR, main checkout stays on main).

<!-- Append session learnings below this line. Keep facts one line each;
     prune stale or contradicted entries instead of stacking corrections. -->
