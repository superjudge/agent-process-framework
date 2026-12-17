# 0005 — Lightweight formal contracts, Popperian falsification, and traceability

Status: implemented
Date: 2026-12-17
Author: Johan Liseborn

## Problem

The framework already uses enumerated invariants (`INV-n`), edge cases (`EDGE-n`), contract-first
stubbing, and property-based tests instead of TDD. Auditing the process against lightweight formal
methods (Design by Contract, Alloy, TLA+, decision tables) and Karl Popper's falsification
principle exposes four concrete gaps:

1. **No pre-approval falsification pass on the spec itself:** `skills/brainstorm-spec/SKILL.md`
   goes straight from drafting a CR to presenting it to the user. The spec author inherits their own
   blind spots, allowing contradictions, vague predicates, and unstated assumptions to reach
   `approved` status.
2. **Incomplete behavioral contracts:** `docs/specs/0000-template.md` captures interface shapes
   (signatures/types/schemas) but omits pre/post-conditions and frame conditions (_what must not
   change_), provides no home for state machines/transitions (`TR-n`) or vocabulary predicates when
   a change is stateful, and relies on a flat `EDGE-n` list that misses multi-flag combinations.
3. **Implementation skips the static enforcement hierarchy:** `AGENTS.md` and
   `skills/implement-from-spec/SKILL.md` jump from contracts to code and tests without directing
   agents to encode invariants in types first, runtime guards/assertions second, and tests third.
4. **Volatile traceability and premature freeze:** `implement-from-spec` asks the agent to check
   `INV-n`/`EDGE-n` coverage mentally and flip status to `implemented` before `spec-review` runs,
   leaving no durable per-ID verification table in the CR and conflicting with review-time Rulings
   (`CR-0002 EDGE-5`).

## Constraints

- Core principles stay intact: one gate (`just verify`), external/mechanical enforcement, no TDD,
  3-tier sizing ladder with escalators, CR as the unit of work, and append-only Rulings (`CR-0002`).
- Tier 1 and Tier 2 changes remain lightweight; all added semi-formal structure applies only to
  Tier 3 (numbered CRs).
- Plain Markdown with light natural-language/predicate phrasing only — no custom formal DSL.
- All four supported hosts (`claude`, `opencode`, `antigravity`, `lumo`) must receive the updated
  process docs and new skill via `template/` and `just sync-template` with zero generator script
  changes (`scripts/new-project.sh` already copies `template/skills/` wholesale).
- Single-context hosts (without subagent spawning) must still be able to run every skill cleanly;
  fresh-context critic isolation is preferred when supported, never a hard runtime dependency.

## Contracts

- `docs/specs/0000-template.md`:
  - `## Contracts`: retain exact signatures/types/schemas/error modes and add optional per-operation
    **Requires (Pre)**, **Ensures (Post)**, and **Unchanged (Frame)** clauses for non-trivial
    behavior.
  - New conditional `## Domain model & state` section (_omit entirely if stateless or purely
    structural_, matching `## Architectural decisions`):
    - **Vocabulary & predicates:** exact definitions of domain terms (no vague "valid"/"active").
    - **States & transitions (`TR-1`, `TR-2`, …):** initial state, allowed `A → B` transitions with
      trigger/guard, and forbidden transitions numbered in the same `TR-n` series tagged
      `[FORBIDDEN]` (e.g., `TR-3 [FORBIDDEN]: implemented → draft`) so every forbidden transition is
      individually traceable.
  - `## Edge cases`: add rule — when behavior depends on 2+ flags, roles, modes, or states, include
    a complete Markdown decision table (including impossible/forbidden rows) with an `ID` column
    assigning `EDGE-n` directly to each non-happy-path, boundary, or impossible row (avoiding
    duplicate bullets below the table).
  - Replace `## Verification plan` with `## Verification`, containing the verification plan bullets
    and a **Traceability** table stub:

    ```markdown
    | ID     | Enforced at (type/guard/code) | Verified by (test/check) | Status  |
    | ------ | ----------------------------- | ------------------------ | ------- |
    | INV-1  |                               |                          | pending |
    | TR-1   |                               |                          | pending |
    | EDGE-1 |                               |                          | pending |
    ```

    - Closed `Status` vocabulary: `pending | verified | excluded`.
    - `Enforced at`: concrete `path:line`, type/enum definition, runtime guard, or (for doc/process
      CRs) normative doc/script path.
    - `Verified by`: any mechanical check exercised by `just verify` (property/fuzz/example test,
      compile-time type/exhaustiveness check in `build`, lint rule, or gate/smoke check); for
      `excluded`, records the exclusion rationale (and Ruling ref if added mid-implementation).

  - _Unchanged (Frame):_ `Status` lifecycle values, mandatory sections (`Problem`, `Constraints`,
    `Invariants` (`INV-n`), `Non-goals`, `Open questions`), and conditional/omittable
    `Architectural decisions` (`ADR-nnnn`) retain their existing semantics.
- New skill `skills/falsify-spec/SKILL.md`:
  - Frontmatter: `name: falsify-spec` and a single-purpose `description` targeting `draft` CRs
    before approval.
  - Strictly **read-only** Popperian small-scope falsification pass (Alloy Small-Scope Hypothesis) —
    assume the draft spec has a fatal flaw and hunt for the smallest concrete instance (e.g., 2–3
    entities, 2 states, 1 failure/boundary) across five attack vectors:
    1. Contract/Invariant violation (an input/state that satisfies `Requires` yet breaks `Ensures`
       or an `INV-n`)
    2. Frame leak (unspecified or contradicted `Unchanged` side effects)
    3. Undefined state/transition or missing decision-table cell (including `[FORBIDDEN]` `TR-n`)
    4. Mutual contradiction across `INV-n`, `TR-n`, `Contracts`, `Constraints`, and `Non-goals`
    5. Vague predicate or hidden ambiguity that two implementers would resolve differently
  - Output format: enumerated `COUNTEREXAMPLE [<ID or section>]: <minimal scenario> → <what breaks>`
    items, or explicit per-vector _"No counterexample found within small scope"_.
  - Recommends running in a fresh read-only critic context/subagent separate from the spec author
    when the host supports it; works as an explicit separate critic pass when not.
  - _Requires:_ a `draft` CR at `docs/specs/NNNN-…`.
  - _Ensures:_ emits a structured falsification report covering all five vectors.
  - _Unchanged (Frame):_ edits **no files** (neither code nor the CR doc itself), never changes CR
    `Status`, and never runs on `approved`, `implemented`, or `superseded by NNNN` specs.
- `skills/brainstorm-spec/SKILL.md`:
  - Step 3 updated to cover Pre/Post/Frame, conditional `Domain model & state` (`TR-n` including
    `[FORBIDDEN]`), decision tables with inline `EDGE-n` IDs for 2+ axes, and `## Verification`
    traceability stub.
  - New Step 4 (**Falsify before presenting**): invoke `skills/falsify-spec` (in a fresh read-only
    critic context when supported). For every `COUNTEREXAMPLE` emitted:
    - Confirm against the draft: refine the draft CR or log unresolved items in `## Open questions`.
    - Disputed/false-positive items may not be silently dropped — present the critic's item and the
      author's rebuttal alongside the draft for the user to decide.
    - If substantive contract/invariant edits are made, run at most one re-falsification pass (cap:
      2 passes total; remaining tensions move to `## Open questions`).
- `skills/implement-from-spec/SKILL.md`:
  - Before coding: reread `Contracts` (Pre/Post/Frame), `Domain model & state` (`TR-n`, if present),
    `Invariants`, and `Edge cases`.
  - Slice loop:
    - Apply enforcement hierarchy: **types first** (make illegal states unrepresentable) → **runtime
      guards/assertions second** → **tests third** (property/fuzz for `INV-n`/`TR-n`, examples for
      `EDGE-n`).
    - Cite `CR-NNNN INV-k` / `TR-k` / `EDGE-k` in test names or concise guard comments.
    - Populate the corresponding `## Verification` traceability rows to `verified` (or pre-approved
      `excluded`) in the same slice. Marking a previously planned check `excluded` mid-slice
      requires a dated Ruling in `## Amendments` (`CR-0002 INV-4`); skipping a required behavior is
      never a valid `excluded` status.
  - Finish: confirm every `INV-n`, `EDGE-n`, and `TR-n` row in `## Verification` is `verified` or
    legitimately `excluded` (zero `pending` rows) and **leave `Status: approved`** ready for
    `spec-review`. Only after `spec-review` passes with zero unresolved findings and `just verify`
    is green does the implementer flip `Status: approved → implemented` as the final pre-merge step.
- `skills/spec-review/SKILL.md`:
  - Recommend fresh reviewer context separate from the implementer when supported.
  - Reframe critique around Popperian falsification: for each `INV-n`, `TR-n` (allowed and
    `[FORBIDDEN]`), and `Contract` (`Requires`/`Ensures`/`Unchanged`), attempt to construct a
    minimal concrete counterexample (`inputs + state sequence + file:line`); report a `FINDING` with
    the falsifying scenario, or a concise per-category corroboration summary when no counterexample
    is found (updating the existing `## Output format` accordingly).
  - Accept compile-time type/exhaustiveness checks and gate checks run by `just verify` alongside
    runtime tests when evaluating `INV-n`/`TR-n` coverage.
  - Audit the CR's `## Verification` traceability table (for CRs using the CR-0005 template; earlier
    in-flight `approved` CRs with `## Verification plan` are grandfathered): every `INV-n`,
    `EDGE-n`, and `TR-n` must have a non-`pending` row matching real enforcement + verification (or
    a pre-approved / Ruling-backed `excluded` rationale); missing, `pending`, or unbacked rows =
    `FINDING`.
  - Confirm `Status` is still `approved` during review; after all findings are resolved and
    `just verify` is green, the implementer flips `Status` to `implemented` before merge.
- `skills/retrospective/SKILL.md`:
  - Step 1 asks what minimal counterexample escaped and why `falsify-spec`, `spec-review`, or
    property tests did not generate it.
  - Step 2 explicitly includes turning the escaped counterexample into a permanent regression/
    property test or static/runtime guard.
- `AGENTS.md`:
  - `## The spec`: clarify that mandatory sections must be filled while conditional sections
    (`Domain model & state`, `Architectural decisions`) are omitted when not applicable; document
    Pre/Post/Frame contracts, `TR-n` (allowed and `[FORBIDDEN]`), decision tables, the pre-approval
    `falsify-spec` pass, and the exact `approved` edit & freeze boundary (while `approved`,
    populating `## Verification` traceability rows to `verified` and appending Rulings to
    `## Amendments` are normal implementation steps; normative sections cannot be silently edited;
    `Status` flips `approved → implemented` only after `spec-review` passes, freezing the entire
    CR).
  - `## Implementation`: add enforcement hierarchy (`types → guards → tests`) and ID-citation rule.
  - `## Review discipline`: state Popperian falsification framing (counterexample hunt across
    `INV-n`, `TR-n`, `Requires`/`Ensures`/`Unchanged`, plus traceability audit; fresh context
    preferred).
- `docs/plans/0000-template.md`:
  - Include `TR-n` alongside `INV-n`/`EDGE-n` and note sequencing riskiest invariants first.
- `README.md` & `template/lumo/{SKILL.md,plugin.json,memory.md}`:
  - Articulate lightweight formal contracts + Popperian falsification in `README.md` (`## The
process`, `## Layout`) and update Lumo orientation/hook copy to mention `falsify-spec` and
    traceability.
- Sync via `just sync-template` so `template/` and `.agents/skills/` carry all 5 skills and updated
  templates.

## Invariants

- INV-1: Every live-canonical process change (`AGENTS.md`, all 5 skills under `skills/`,
  `docs/specs/0000-template.md`, `docs/plans/0000-template.md`) is byte-identical in `template/` and
  `.agents/skills/` and enforced by `just verify`.
- INV-2: Tier 1 and Tier 2 sizing rules in `AGENTS.md` remain unchanged — semi-formal sections,
  `falsify-spec`, and the traceability matrix apply only to Tier 3 CRs.
- INV-3: Conditional spec sections (`## Domain model & state`, `## Architectural decisions`) are
  explicitly documented as omittable in both `AGENTS.md` and `docs/specs/0000-template.md`, never
  forced as empty boilerplate.
- INV-4: Every `INV-n`, `EDGE-n`, and `TR-n` (both allowed and `[FORBIDDEN]`) in a CR-0005+ spec
  follows an unambiguous lifecycle: `brainstorm-spec` → `falsify-spec` (read-only) → `approved` →
  `implement-from-spec` (populates `## Verification` rows, keeps `approved`) → `spec-review` (audits
  counterexamples + traceability while `approved`) → implementer flips `implemented` (frozen) before
  merge.
- INV-5: CR immutability and `CR-0002 INV-4` (no unledgered deviations) have zero contradiction with
  per-slice traceability updates: transitioning a row from `pending` to `verified` requires no
  Ruling; transitioning a previously planned check to `excluded` mid-slice requires a Ruling; once
  `implemented`, the entire CR is frozen.
- INV-6: Generated projects for all 4 hosts (`claude`, `opencode`, `antigravity`, `lumo`) receive
  all 5 skills (including `falsify-spec`) and the updated spec/plan templates, with `antigravity`
  mirroring all 5 skills into `.agents/skills/`.

## Edge cases

- EDGE-1: Stateless or documentation-only CR (such as this CR itself) → `## Domain model & state`
  is omitted cleanly; `## Verification` traceability table lists only `INV-n` and `EDGE-n` (no
  empty `TR-*` placeholder rows).
- EDGE-2: Single-context host without subagent support (e.g., plain CLI session) → `falsify-spec`
  and `spec-review` still work via an explicit separate critic pass without failing or blocking on
  subagent tooling.
- EDGE-3: `falsify-spec` emits a `COUNTEREXAMPLE` that is unresolvable without user input, OR
  disputed by the spec author → unresolvable items go to `## Open questions` (blocking `approved`);
  disputed items are presented with the author's rebuttal to the user (never silently dropped);
  re-falsification after edits is capped at 2 passes total.
- EDGE-4: Implementer marks a `## Verification` row `verified` (with test, compile-time type check,
  or gate check in `just verify`) while `approved` → permitted with no Ruling; skipping a planned
  check (`excluded` mid-slice) requires a dated Ruling in `## Amendments`; dropping a specified
  behavior is never a valid `excluded` status.
- EDGE-5: Invariant enforced strictly at compile time (illegal state unrepresentable in the type
  system) → marked `Status: verified` citing the type definition in `Enforced at` and the compiler/
  `build` check in `Verified by` (not misclassified as `excluded` or flagged by `spec-review`).
- EDGE-6: `just new` smoke check across all 4 hosts (`claude`, `opencode`, `antigravity`, `lumo`) →
  every generated project includes `skills/falsify-spec/SKILL.md`, updated `AGENTS.md`, and updated
  `docs/specs/0000-template.md` (with `## Verification` table); `antigravity` mirrors all 5 skills
  into `.agents/skills/`; `lumo` emits valid JSON in `.lumo/plugin.json` and `.lumo/config.json`.
- EDGE-7: In-flight `approved` CR drafted under the pre-CR-0005 template (e.g., in `worktree` mode,
  using `## Verification plan` without a traceability table) → grandfathered during `spec-review`,
  which audits its `INV-n`/`EDGE-n` lists directly without failing it for missing the new table.

## Architectural decisions

- ADR-0006: Tier 3 specifications anchor correctness on lightweight semi-formal contracts (Pre/Post/
  Frame, conditional `Domain model & state` with allowed + `[FORBIDDEN]` `TR-n`, decision tables
  with inline `EDGE-n` IDs) and an in-CR `## Verification` traceability table (`pending | verified |
excluded`), expressed in plain Markdown with no custom DSL.
  - Context: LLMs excel at checking structured contracts, truth tables, and explicit checklists,
    while rigid formal DSLs waste reasoning budget on syntax and flat prose specs miss frame
    conditions and state-space combinations.
  - Consequences: Tier 3 CRs carry richer behavioral contracts and durable traceability in git;
    Tier 1/2 stay fast; existing implemented CRs (`0001`–`0004`) are not retroactively rewritten.
- ADR-0007: Pre-approval spec falsification lives in a dedicated read-only 5th skill
  (`skills/falsify-spec`), distinct from `brainstorm-spec` and `spec-review`.
  - Context: Separating Spec Author from a read-only Spec Critic breaks self-confirmation bias
    (Popperian falsification / Alloy Small-Scope Hypothesis), and single-purpose skills trigger more
    reliably across all 4 hosts' YAML-frontmatter discovery than overloaded dual-mode skills.
  - Consequences: The framework ships 5 lifecycle skills (`brainstorm-spec`, `falsify-spec`,
    `implement-from-spec`, `spec-review`, `retrospective`), each mapped 1-to-1 to a distinct
    process gate; `scripts/sync-template.sh` and `scripts/new-project.sh` propagate it
    automatically.

## Non-goals

- No formal proof assistant, model checker, or custom DSL parser (no Alloy/TLA+/Z runtime tooling).
- No retroactive edits to already-implemented CRs (`0001`–`0004`), and no mandatory backfill of
  already-`approved` in-flight CRs (`EDGE-7`).
- No changes to Tier 1 or Tier 2 sizing rules.
- No changes to `scripts/new-project.sh`, `scripts/sync-template.sh`, or
  `scripts/check-template-sync.sh` (they already handle arbitrary skills under `skills/`).
- No integration of generator smoke tests into `just verify` (still tracked in `docs/BACKLOG.md`).

## Open questions

None.

## Amendments

- 2026-12-17: Ruling — added a doc/process-CR carve-out to `Verified by` across
  `docs/specs/0000-template.md`, `AGENTS.md`, `skills/implement-from-spec/SKILL.md`, and
  `skills/spec-review/SKILL.md` (allowing concrete file/diff checks or pre-approved manual smoke
  checks independently audited during `spec-review`, matching `Enforced at`'s existing doc/process
  carve-out), because CR-0005's fresh `spec-review` showed that requiring every row to map strictly
  to `just verify` broke doc-only CRs and encouraged premature `"spec-review"` claims.
  Cost-if-wrong: low — applies strictly to doc/process CRs; code CRs still require mechanical checks
  in `just verify`.
- 2026-12-17: Ruling — `EDGE-6` cites `.lumo/plugin.json` shorthand, whereas
  `scripts/new-project.sh:67-69` emits `.lumo/plugins/project-process/plugin.json` and
  `.lumo/config.json`. Verified against the actual emitted path in the 4-host `/tmp` smoke test.
  Cost-if-wrong: none — typo in spec text only; generator path unchanged.

## Verification

- `just verify` green (`fmt`, `lint`, `build`, `test`) confirming formatting, markdownlint,
  byte-identical sync across `skills/`, `template/skills/`, and `.agents/skills/` (all 5 skills),
  and offline link checking.
- 4-host generator smoke test in `/tmp` verifying `INV-6` / `EDGE-6` (including Lumo JSON validity
  for `HOST=lumo`).
- Fresh read-only `spec-review` subagent critique verifying `INV-1`..`INV-6` and `EDGE-1`..`EDGE-7`
  against the branch diff.

### Traceability

| ID     | Enforced at (type/guard/code)                                                                   | Verified by (test/check)                                                                                                  | Status   |
| ------ | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | -------- |
| INV-1  | `scripts/check-template-sync.sh`, `scripts/sync-template.sh`                                    | `just verify` (`build` stage recursive diff across `template/` and `.agents/skills/`)                                     | verified |
| INV-2  | `AGENTS.md` (`## Sizing`)                                                                       | `git diff main -- AGENTS.md` (`## Sizing` untouched; zero Tier 1/2 edits)                                                 | verified |
| INV-3  | `AGENTS.md:91-93`, `docs/specs/0000-template.md:30-32,88`                                       | Direct diff check (`Domain model & state` and `ADRs` explicitly omittable) + `just verify`                                | verified |
| INV-4  | `AGENTS.md:100-114`, `skills/{brainstorm-spec,falsify-spec,implement-from-spec,spec-review}`    | Direct lifecycle diff check (read-only `falsify-spec`, `approved` preserved until post-review flip) + fresh `spec-review` | verified |
| INV-5  | `AGENTS.md:104-114`, `docs/specs/0000-template.md:109-121`, `skills/implement-from-spec:43-55`  | Direct diff check (`pending → verified` no Ruling; mid-slice `excluded` requires Ruling; `implemented` frozen)            | verified |
| INV-6  | `template/` synced from live canon, `scripts/new-project.sh`                                    | 4-host `/tmp` smoke test (`claude`, `opencode`, `antigravity`, `lumo`) + `just verify`                                    | verified |
| EDGE-1 | `docs/specs/0000-template.md` (`Domain model & state`, `Traceability`)                          | `just verify` + CR-0005 itself omits `Domain model & state` and `TR-*` rows                                               | verified |
| EDGE-2 | `skills/falsify-spec/SKILL.md:16-20`, `skills/spec-review/SKILL.md:12-14`                       | Direct file check confirming explicit single-context critic-pass fallback in both skills                                  | verified |
| EDGE-3 | `skills/brainstorm-spec/SKILL.md:47-59`                                                         | Direct file check confirming `Open questions`, rebuttal presentation, and 2-pass cap                                      | verified |
| EDGE-4 | `AGENTS.md:104-111`, `skills/implement-from-spec/SKILL.md:43-55`, `skills/spec-review:43-49`    | Direct file check confirming no-Ruling `verified`, Ruling-required `excluded`, never for unimplemented behavior           | verified |
| EDGE-5 | `docs/specs/0000-template.md:114-118`, `skills/implement-from-spec:36-48`, `skills/spec-review` | Direct file check confirming compile-time `build` type/exhaustiveness checks count as `verified`                          | verified |
| EDGE-6 | `template/` (5 skills, updated `AGENTS.md` & `0000-template.md`), `template/lumo/*.json`        | 4-host `/tmp` smoke test + `json.load` on `.lumo/plugins/project-process/plugin.json` & `.lumo/config.json`               | verified |
| EDGE-7 | `skills/spec-review/SKILL.md:40-43`                                                             | Direct file check confirming pre-CR-0005 `approved` CR grandfathering rule                                                | verified |

## Slice plan

1. **Templates & new skill:** update `docs/specs/0000-template.md` and `docs/plans/0000-template.md`,
   add `skills/falsify-spec/SKILL.md`, run `just sync-template`; verify `just verify` green and
   populate Slice 1 traceability rows.
2. **Existing skills & canonical rules:** update `AGENTS.md`, `skills/brainstorm-spec/SKILL.md`,
   `skills/implement-from-spec/SKILL.md`, `skills/spec-review/SKILL.md`,
   `skills/retrospective/SKILL.md`, `README.md`, and `template/lumo/{SKILL.md,plugin.json,memory.md}`;
   run `just sync-template`; run 4-host `/tmp` smoke test and `just verify`; complete traceability
   table, run `spec-review`, then flip Status to `implemented`.
