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
