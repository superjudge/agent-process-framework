---
name: brainstorm-spec
description: Run the brainstorm-to-spec workflow, producing a numbered CR under docs/specs/ following docs/specs/0000-template.md. Use when a change warrants a spec per AGENTS.md's sizing ladder.
---

# Brainstorm → Spec

Produce `docs/specs/NNNN-short-title.md` from `docs/specs/0000-template.md`,
where NNNN is one greater than the highest existing spec number in
`docs/specs/` (keep leading zeros, e.g. `0007`).

## Procedure

1. **Understand before structuring.** Read the relevant code/docs first.
   Do not draft a spec against imagined code. Cite real paths/signatures.

2. **Interrogate the problem.** Before writing, answer for yourself:
   - What observable problem does this solve? (If it's a solution in
     search of a problem, say so and stop.)
   - What happens if we don't do this?
   - What is the smallest version that delivers value?
   - What did we decide before that constrains this? (Check older specs.)

3. **Fill the template honestly.** Every section exists for a downstream
   consumer:
   - _Contracts_ must contain real signatures/types — these get stubbed
     on both sides before implementation fills either.
   - _Invariants_ must be enumerated, one per line, phrased so a property
     test could almost be derived mechanically.
   - _Edge cases_ likewise enumerated — each becomes a test.
   - _Non-goals_ protect the review step; put scope temptations here.
   - _Open questions_: park unresolved things here, never silently.
     A spec cannot move to `approved` with open questions.

4. **Present, don't just write.** Show the draft to the user with the
   sections that need their input flagged. Disagreements get resolved in
   the doc.

5. **Leave status at `draft`.** Only the user's approval moves it to
   `approved`, and only with zero open questions remaining.

## Anti-patterns

- Writing prose where an enumerable list is required.
- A spec that restates the solution without stating the problem.
- "TBD" hidden in prose instead of listed in Open questions.
- Filling Constraints with aspirations instead of real boundaries.
