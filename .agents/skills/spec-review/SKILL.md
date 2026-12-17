---
name: spec-review
description: Run a Popperian falsification critique of a diff against its approved CR spec (invariants, transitions, contracts, edge cases, traceability, non-goals) before merge. Use when reviewing completed work that has a spec. Not a generic code review; don't use for unspecced diffs.
---

# Spec review

Input: a diff (staged, branch, or described) plus its `approved` CR at
`docs/specs/NNNN-…`. This is a _Popperian falsification critique against
the spec_, not a style review — the linter owns style.

Prefer running this skill in a **fresh reviewer context / subagent**
separate from the implementer when your host supports it; on
single-context hosts, run it as an explicit separate critic pass. Confirm
CR `Status` is still `approved` (not prematurely frozen as `implemented`).

## Procedure

Assume the diff has at least one flaw. Walk these lists from the CR in
order and actively attempt to **falsify** the implementation against each:

1. **Invariants (`INV-n`) & Transitions (`TR-n`, allowed and `[FORBIDDEN]`)**
   — for each, try to construct a minimal concrete counterexample
   (`inputs + state sequence + file:line`) that violates it. Think states,
   not happy paths: concurrent callers, restart, partial failure, bad
   input, forbidden state moves. Each `INV-n` and `TR-n` must be verified
   by a mechanical check in `just verify` (property/fuzz/example test,
   compile-time type/exhaustiveness check in `build`, lint rule, or gate
   check), a concrete doc/diff or pre-approved manual smoke check for
   doc/process CRs, or a valid exclusion. Unmapped and unexcluded =
   `FINDING`.
2. **Contracts (`Requires` / `Ensures` / `Unchanged`)** — verify the
   implemented interface matches pasted signatures exactly, and attempt
   to falsify preconditions, postconditions, and frame conditions
   (`Unchanged`: did the diff silently mutate unrelated state?). Any
   invented endpoint/type/schema not in the CR is a `FINDING`, however
   reasonable it seemed.
3. **Edge cases (`EDGE-n` and decision tables)** — for each: handled,
   verified, or legitimately excluded? An edge case quietly dropped from
   the CR during implementation is a worse finding than unhandled code:
   the doc lied.
4. **Traceability audit (`## Verification`)** — for CRs using the
   traceability table (earlier in-flight `approved` CRs using
   `## Verification plan` are grandfathered and audited directly against
   their `INV-n`/`EDGE-n` lists): confirm every `INV-n`, `TR-n`, and
   `EDGE-n` has a non-`pending` row pointing to real enforcement and real
   verification (mechanical check in `just verify`, or concrete doc/diff
   or pre-approved smoke check for doc/process CRs), or to a pre-approved
   / Ruling-backed `excluded` rationale in `Verified by`. Missing,
   `pending`, unbacked, premature, or unledgered `excluded` rows =
   `FINDING`.
5. **Non-goals** — did the diff do anything the CR listed as out of
   scope? Doing forbidden work is a `FINDING` even if the work is good.
6. **Spec drift** — did reality force the code away from the CR without
   a Ruling? Then the CR is amended or a Ruling recorded FIRST (while
   still `approved`), then the code. Diff and doc must match at merge.

Also check ADR hygiene:

- Any new durable decision in the diff that isn't recorded with an
  `ADR-nnnn` in the CR → `FINDING` (record it).
- Next ADR number correctness: grep `docs/` for the highest `ADR-nnnn`;
  the CR's new decisions must continue from it.

## Output format

Report concrete findings tied to specific IDs/contracts, plus a concise
corroboration line for every category with zero findings:

    FINDING [EDGE-3]: HTTP 429 response not handled in retry loop
      (client/retry.go:42). CR lists it; no test covers it.

    Invariants (INV-1..3): No findings — corroborated via types/tests
      (traceability rows verified).

A review that says "looks fine" without walking every category did not
happen. Once all findings are resolved and `just verify` is green, the
implementer flips CR `Status: approved → implemented` before merge.

## Receiving findings (when your work is the diff under review)

1. **READ** the full findings list before responding to any item.
2. **VERIFY before implementing.** Locate each finding in the actual
   code (`path:line`) or reproduce it. If you can't confirm the
   finding is real, treat it as disputed, not accepted.
3. **Respond per item, in order of severity** (blocking → simple →
   complex). Confirmed findings get fixed and tested. Unconfirmed ones
   get pushback: a technical statement of why ("fixing this as
   suggested breaks INV-2 because …"), citing the CR where relevant.
4. **Pushback is legitimate and expected** when a finding is wrong,
   breaks something, conflicts with the CR, or violates YAGNI. Pushing
   back is not resistance — it is review working. Never respond with
   performative agreement ("You're absolutely right!", gratitude) —
   agree because the finding is real, state why otherwise.
5. **Dispute resolution:** factual disagreements ("this doesn't
   actually contradict EDGE-3") are settled by the implementer and
   recorded as a Ruling in the CR. Disagreements that change what gets
   built go to the user. Neither side implements or rejects
   unilaterally beyond that split.
6. **Test every fix.** A fix without its test (or static check) is not a
   fix. Update affected `## Verification` traceability rows and re-run
   `just verify` — the gate is not waived for review fixes.
