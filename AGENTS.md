# AGENTS.md

You are working in a project that follows a spec-driven process. These rules
are canonical. Host-specific memory files (CLAUDE.md etc.) only point here;
do not duplicate rules there.

## When a spec is required

Write a numbered spec before implementing if ANY of these hold:

- The change touches more than 3 files, or adds/modifies a public contract
  (API route, exported function, schema, wire format, config surface).
- The change introduces or alters an invariant (something that must always
  be true).
- You cannot say in two sentences what "done and correct" means for it.
- The user or the ticket uses words like "redesign", "migration", "rework".

Otherwise: skip the spec, implement directly, and still pass `verify`.

When unsure: write a 5-line mini-spec (Problem / Approach / Done-when).
That cost is near zero; a wrong guess on a big change is not.

## The spec (see specs/0000-template.md)

Numbered `NNNN-short-title.md` in `specs/`. Sections are mandatory and the
invariants and edge-case sections MUST be enumerated lists, not prose —
they are the checklist the review step walks.

Status lifecycle: `draft → approved → implemented`. Editing an
`implemented` spec is forbidden; open a new CR that supersedes it and mark
the old one's Status line `superseded by NNNN`.

Non-goals and open-questions sections exist for a reason: unresolved
questions must not silently leak into implementation. If a spec hits an
open question mid-implementation, stop and resolve it in the doc first.

## Implementation

- Work in vertical slices: a thin end-to-end increment that ends with
  `just verify` green. Never a long unverifiable stretch.
- No TDD. Tests are written after/beside the code of the SAME slice,
  derived from the spec's edge-case and invariant list. Preference order:
  property/fuzz tests for invariants, example tests for edge cases.
  Retro-fitting tests at the end is a violation of this process.
- Contract first when two sides exist: agree the interface (types, schema,
  endpoint signature) and stub both sides before filling either.

## Verification

- Definition of done = `just verify` passes. Nothing else counts.
- `verify` runs: format check, lint with warnings denied, build, tests.
  CI runs the identical command. Do not weaken checks to pass; fix the code.
- Trivial changes (docs, comments) may use `just verify-light` if defined.

## Review discipline

Before merging, critique the diff **against the spec, not in general**:

1. Walk the spec's invariant list; for each, ask "how could this diff
   violate it?"
2. Walk the edge-case list; for each, ask "is it handled, tested, or
   deliberately excluded in the spec?"
3. Check non-goals were actually not done.
4. Anything found → fix, or amend the spec if the spec was wrong (then it
   wasn't implemented yet; amend before marking `implemented`).

Generic style comments are noise here; the linter owns style.

## Post-merge retrospective (for escaped bugs)

If a bug escapes to production/usage: write a short note in the relevant
spec or `specs/retros/`, and — mandatory — convert the bug class into a
mechanically-caught check: a new property test, a lint rule, an assert, or
a `verify` stage. "We'll be more careful" is not an acceptable outcome.

## Notes for agents

- Do not invent file contents or claim verification you didn't run.
- Run `just verify` yourself before declaring work done.
- If the spec and reality conflict, the spec is updated first (status
  rules above), then the code.
