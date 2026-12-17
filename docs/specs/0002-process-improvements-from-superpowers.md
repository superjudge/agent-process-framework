# 0002 — Process improvements adopted from Superpowers

Status: implemented
Date: 2026-12-16
Author: Johan Liseborn

## Problem

A structured comparison with the Superpowers skills library (brainstorm
session, 2026-12-16) surfaced four gaps in our process that our own
working history has already exhibited:

1. Mid-slice deviations from a spec are currently handled only at
   review time ("spec drift" is a _finding_); there is no lightweight
   discipline for recording a deviation _when it is made_, and session
   traces are not durable (compaction loses them).
2. AGENTS.md never enumerates the conditions under which the agent must
   stop and ask the human; stop-worthy situations are implicit folklore.
3. There is no sanctioned concept for exploratory throwaway work; the
   process implicitly forces every experiment through CR ceremony or
   leaves it unsanctioned and dirty.
4. There is no discipline for _receiving_ review feedback; the observed
   default agent behaviors (instant agreement, "You're absolutely
   right!", implementing before verifying the claim) degrade review
   into rubber-stamping.
5. (Folded) The ">3 files" clause in the spec threshold is a
   file-count proxy doing almost no unique work: mechanical multi-file
   changes are wrongly forced to spec (false positive), while the real
   risk cases are already caught by the contract/invariant clauses.
   A tiered sizing judgment evaluated at request time replaces it.

## Constraints

- Fundamental principles stay intact: exactly one gate (`just verify`),
  external/mechanical enforcement preferred over persuasive prose,
  no TDD, specs as enumerated lists, CR as the unit of work.
- Attribution: ideas adapted from the Superpowers skills library
  (github.com/obra/superpowers, MIT-licensed) are credited in an
  Acknowledgments section in README.md; the affected process docs cite
  it once, not per-item. License compatibility: MIT code/docs reused
  or adapted into this MIT-licensed repo with attribution satisfies
  both licenses; nothing is copied verbatim without a source note.
- Changes are process documentation only; no code, no CI, no license
  or hosting surface.
- Any borrowed mechanic must be re-expressed in OUR idiom (enumerated
  lists, CR-centric) — not copied verbatim from Superpowers'
  skill/hook idiom.
- All edits land in files the generator already copies to new projects,
  or the generator must be updated to match (AGENTS.md, skills/).

## Contracts

- `AGENTS.md`:
  - Section "When a spec is required" replaced by a three-tier sizing
    ladder with explicit step-up rule and automatic escalators
    (see Invariants for tier definitions).
  - New section "Stop conditions" — enumerated list.
  - "Implementation" section gains a Ruling-ledger requirement.
  - New "Spikes" subsection under Implementation.
- `skills/implement-from-spec/SKILL.md`: gains the ruling-ledger
  procedure (what qualifies as a ruling, where it is recorded, format).
- `skills/spec-review/SKILL.md`: gains a "receiving findings" section
  (verify-before-implement, permitted pushback, no sycophancy).
- No new skills; no generator structural change beyond copying what
  already exists (paths unchanged → no generator edit needed).

## Invariants

- INV-1: The tier ladder is evaluated when the request arrives, before
  any implementation, and the chosen tier is stated to the user.
- INV-2: Escalators override sizing: any change touching a public
  contract, an invariant, or triggered by redesign/migration/rework
  vocabulary is Tier 3 regardless of estimated size.
- INV-3: A work item that outgrows its chosen tier triggers a stop and
  re-sizing (explicit step-up), never silent growth.
- INV-4: Every mid-implementation deviation from an approved CR is
  recorded in that CR's Amendments section at the time it is made,
  with date, what, why, and cost-if-wrong ("Ruling"). No unledgered
  deviations.
- INV-5: Spike work is quarantined: never merges, produces no CR,
  output disappears unless the user explicitly promotes it (promotion
  = a new request through the normal ladder).
- INV-6: A review finding is implemented only after it has been
  verified against the codebase (reproduced or located); unverified
  agreement is forbidden.
- INV-7: Pushback on a review finding is permitted and expected when
  the finding is wrong, breaks something, or violates a CR/non-goal —
  expressed as a technical statement, never as performative agreement
  or apology.

## Edge cases

- EDGE-1: Request is ambiguous between tiers → take the higher tier
  (mini-spec beats none; numbered spec beats mini-spec). Ambiguity is
  never resolved downward.
- EDGE-2: Work starts Tier 1 and turns out to alter a contract →
  escalator fires mid-flight: stop, record ruling (if continuing the
  slice) or re-size upward, never continue silently.
- EDGE-3: A ruling turns out wrong after the fact → it is superseded
  by a new ruling in the Amendments section (dated), not erased; the
  ledger is append-only.
- EDGE-4: A spike discovers it wants to be real work → stop the spike,
  promote via the ladder as a new request; spike artifacts may be
  referenced but the CR work starts fresh.
- EDGE-5: Reviewer and implementer disagree after pushback → resolve
  by blast radius: if the disagreement is over a _finding of fact_
  ("this contradicts EDGE-3", "this test doesn't cover INV-2"), the
  implementer decides and records the resolution as a ruling in the
  CR's Amendments section (same discipline as EDGE-3). If the
  disagreement is over a _judgment call that changes what gets built_
  (scope, a rejected finding the reviewer insists on, an in-flight
  design trade-off), the user arbitrates; neither party implements or
  rejects unilaterally.
- EDGE-6: Deviation discovered during review instead of at
  implementation time → existing spec-drift finding path (CR-0001-era
  behavior) still applies; the ruling ledger reduces, not replaces,
  the review-time check.

## Architectural decisions

- ADR-0003: Sizing is a stated judgment call at request time (tiered
  ladder with escalators), replacing file-count thresholds as a spec
  trigger; mechanical escalators (contract, invariant, redesign
  vocabulary) remain authoritative.
  - Context: file count is a weak proxy that generates both false
    positives (mechanical sweeps) and negotiable escape hatches;
    Superpowers demonstrated request-time tier evaluation with
    explicit step-up handling.
  - Consequences: agents must state their sizing call; reviewers can
    challenge an undersized call; the ">3 files" trigger disappears
    from AGENTS.md and generated projects' process docs alike.

## Non-goals

- No runtime enforcement (hooks blocking unledgered rulings, etc.) —
  mechanical enforcement of these process rules is future work,
  listed in Backlog.
- No adoption of Superpowers' TDD discipline (deliberately rejected;
  our tests-in-slice stance stands).
- No subagent-dispatch machinery (task briefs, per-task reviewers,
  SDD workspaces) — valuable for heavy multi-session execution but
  out of scope for this documentation-only CR.
- No change to the four existing skills' structure beyond the two
  targeted additions.

## Amendments

- 2026-12-16: Ruling — generator changes (CLAUDE.md shim lint fix,
  README.md added to copy list) exceeded the CR's declared "no
  generator edit needed" surface, discovered via smoke tests during
  implementation. Why: both defects pre-dated this CR but were latent
  (the shim never linted, README never shipped); fixing them here was
  the cheapest correct path and matches the CR's intent that generated
  projects carry the amended process docs. Cost-if-wrong: if the shim
  fix is wrong, generated claude projects fail lint on first verify;
  if README copying is unwanted, revert the one-line copy addition —
  both are one-command reverts.

## Verification plan

- `just verify` green (lint over edited markdown).
- Review walk: each INV/EDGE above mapped to the specific text in
  AGENTS.md / skills that realizes it, or explicitly covered by the
  diff.
- Generator smoke test in /tmp: generated project contains the new
  AGENTS.md sections and the amended skills.

## Slice plan

1. AGENTS.md: sizing ladder replaces threshold list; Stop conditions
   section; ruling-ledger line in Implementation; Spikes subsection.
2. skills/implement-from-spec: Ruling-ledger procedure section.
3. skills/spec-review: Receiving findings section.
4. README: Acknowledgments section crediting Superpowers (MIT).
5. Verify + generator smoke test → push → PR → merge.
