---
name: spec-review
description: Critique a diff against its CR spec (invariants, edge cases, contracts, non-goals) before merge. Use when reviewing completed work that has a spec. Not a generic code review; don't use for unspecced diffs.
---

# Spec review

Input: a diff (staged, branch, or described) plus its CR at
`docs/specs/NNNN-…`. This is a *critique against the spec*, not a style
review — the linter owns style.

## Procedure

Walk these lists from the CR, in order, and attack the diff with each:

1. **Invariants (INV-n)** — for each: "how could this diff violate it?"
   Think states, not happy paths: concurrent callers, restart, partial
   failure, bad input. Each INV must map to a test, or to an explicit
   exclusion. Unmapped and unexcluded = finding.
2. **Edge cases (EDGE-n)** — for each: handled / tested / excluded-in-CR?
   An edge case quietly dropped from the CR during implementation is a
   worse finding than unhandled code: the doc lied.
3. **Contracts** — does the implemented interface match the CR's pasted
   signatures exactly? Any invented endpoint/type/schema not in the CR
   is a finding, however reasonable it seemed.
4. **Non-goals** — did the diff do anything the CR listed as out of
   scope? Doing forbidden work is a finding even if the work is good.
5. **Spec drift** — did reality force the code away from the CR? Then
   the CR is amended FIRST (status back to draft if unapproved, or a
   superseding CR), then the code. Diff and doc must match at merge.

Also check ADR hygiene:

- Any new durable decision in the diff that isn't recorded with an
  ADR-nnnn in the CR → finding (record it).
- Next ADR number correctness: grep docs/ for the highest ADR-nnnn; the
  CR's new decisions must continue from it.

## Output format

Findings only, each tied to a specific INV/EDGE/contract/non-goal item:

    FINDING [EDGE-3]: HTTP 429 response not handled in retry loop
      (client/retry.go:42). CR lists it; no test covers it.

No findings in a category → say so explicitly per category. A review that
says "looks fine" without walking the lists did not happen.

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
6. **Test every fix.** A fix without its test is not a fix. When done,
   re-run `just verify` — the gate is not waived for review fixes.
