---
name: brainstorm-spec
description: >-
  Run the brainstorm-to-spec workflow, producing a numbered CR under docs/specs/
  following templates/spec-template.md. Use when starting feature work or when a
  change warrants discovery and sizing per rules/AGENTS.md.
---

# Brainstorm → Spec

Produce `docs/specs/NNNN-short-title.md` from
[spec-template.md](../../templates/spec-template.md), where NNNN is one greater
than the highest existing spec number in `docs/specs/` (keep leading zeros, e.g.
`0008`).

## Procedure

1. **Understand, triage, and avoid steering.**
   - Read the relevant code/docs first. Never draft against imagined code or ask
     questions the codebase already answers. Cite real paths and signatures.
   - Evaluate `rules/AGENTS.md`'s sizing ladder immediately: if the request is
     already crystal clear and fits Tier 1 or Tier 2, state your sizing call
     and exit `brainstorm-spec` to normal Tier 1/2 execution without CR ceremony.
   - When Tier 3 or underspecified, **get the user describing first** with open
     questions (one question at a time) before offering option menus that steer
     their intent.

2. **Interrogate and pitch competing approaches.** Before drafting the CR:
   - What observable problem does this solve? (If it's a solution in search of
     a problem, say so and stop.)
   - What happens if we don't do this, and what is the smallest version that
     delivers value?
   - What are the **goals**, **non-goals**, and **anti-goals** ("what makes
     this a failure even if it technically works")?
   - What prior CRs or `ADR-nnnn` decisions constrain this? (Grep `docs/`.)
   - Pitch **2–3 concrete competing approaches** with trade-offs and your clear
     recommendation (or explain explicitly why only one viable path exists), and
     let the user pick one before writing the formal CR. Record the chosen
     approach and rejected alternatives in `## Architectural decisions` (when
     durable) or `## Constraints` / `## Non-goals`.

3. **Fill the template honestly.** Every section exists for a downstream
   consumer:
   - _Contracts_ must contain real signatures/types — these get stubbed
     on both sides before implementation fills either. Include light
     `Requires (Pre)`, `Ensures (Post)`, and `Unchanged (Frame)` clauses
     for non-trivial operations.
   - _Domain model & state_: include if stateful (vocabulary predicates,
     initial state, allowed `TR-n` and `[FORBIDDEN]` `TR-n` transitions);
     omit entirely if stateless or purely structural.
   - _Invariants_ must be enumerated (`INV-n`), one per line, phrased so
     a type constraint or property test can be derived directly.
   - _Edge cases_ likewise enumerated (`EDGE-n`). Whenever behavior
     depends on 2+ flags, roles, modes, or states, include a complete
     Markdown decision table (including impossible/forbidden rows) with
     an `ID` column assigning `EDGE-n` directly to each non-happy-path
     row instead of duplicating bullets below.
   - _Non-goals_ protect the review step; put scope temptations here.
   - _Open questions_: park unresolved things here, never silently.
     A spec cannot move to `approved` with open questions.
   - _Verification_: include the verification plan and populate the
     `### Traceability` table stub with `pending` rows for every `INV-n`,
     `TR-n` (when stateful), and `EDGE-n`.

4. **Falsify before presenting.** Run [falsify-spec](../falsify-spec/SKILL.md)
   against the draft CR (in a fresh read-only `research` subagent when
   supported; otherwise as an explicit separate read-only critic pass). For
   every `COUNTEREXAMPLE` emitted:
   - Confirm it against the draft: refine the draft CR or log unresolved
     tensions in `## Open questions`.
   - Disputed/false-positive items may not be silently dropped — present the
     critic's item and your technical rebuttal alongside the draft for the user
     to decide.
   - If substantive contract or invariant edits are made, run at most one
     re-falsification pass (cap: 2 passes total; remaining tensions move to
     `## Open questions`).

5. **Present, don't just write.** Show the draft to the user with the
   sections that need their input (and any disputed falsification items)
   flagged. Disagreements get resolved in the doc.

6. **Leave status at `draft`.** Only the user's approval moves it to
   `approved`, and only with zero open questions remaining.

## Anti-patterns

- Writing prose where an enumerable list or decision table is required.
- Offering a steering menu before the user describes what they want.
- Skipping competing approaches when multiple viable architectures exist.
- A spec that restates the solution without stating the problem.
- Skipping `falsify-spec` or silently dropping its counterexamples.
- "TBD" hidden in prose instead of listed in Open questions.
- Filling Constraints with aspirations instead of real boundaries.
- Including empty `Domain model & state` boilerplate on stateless CRs.
