---
name: systematic-debugging
description: >-
  Use when encountering any bug, test failure, build failure, race condition, or
  unexpected behavior during development before proposing fixes. Enforces a
  4-phase falsifiable-hypothesis protocol and stops after 3 failed fixes.
---

# Systematic Debugging

**Core principle:** Always isolate the root cause via falsifiable hypotheses
before attempting a fix. Symptom patches are failures.

```text
NO FIXES WITHOUT ROOT-CAUSE INVESTIGATION FIRST
```

## When to use

- Test failures, build errors, runtime bugs, races, or performance regressions.
- Especially when under time pressure, when "one quick fix" looks obvious, or
  when earlier fix attempts already failed.

## The four phases

Complete each phase before advancing to the next.

### Phase 1: Observe and trace root cause

1. **Read full error messages and logs.** Note exact paths, line numbers, exit
   codes, and warnings.
2. **Reproduce reliably.** Capture the exact minimal steps or command; if
   intermittent, gather instrumentation before guessing.
3. **Inspect recent changes.** Check `git diff`, recent commits, config, and
   environment differences.
4. **Instrument multi-component boundaries.** When failures cross layers (CLI ->
   hook -> git, UI -> API -> store), log inputs/outputs/env at each boundary and
   run once to pinpoint the failing layer.
5. **Trace bad values backward.** Follow [root-cause-tracing.md](references/root-cause-tracing.md)
   up the call chain to the original trigger — fix at the source, never at the
   crash site.

### Phase 2: Compare contracts and working examples

1. Locate similar working code in the repository and read it completely.
2. Compare against the CR's `Contracts` (`Requires`/`Ensures`/`Unchanged`),
   `INV-n`, and `TR-n`.
3. List every difference in inputs, preconditions, state transitions, and
   environment assumptions — never assume a difference cannot matter.

### Phase 3: Falsifiable hypothesis and minimal check

1. State one explicit falsifiable hypothesis in writing:
   `"H: X causes Y because Z; minimal check W falsifies H if ..."`
2. Test one variable at a time using the smallest possible diagnostic probe or
   minimal edit.
3. If disproved, discard the hypothesis and return to Phase 1 — never stack
   speculative fixes on top of a failed guess.

### Phase 4: Falsify the bug, fix once, and harden

1. **Prove failure first.** Write a minimal reproducing test or assertion that
   fails against the broken code (falsifying the implementation before fixing so
   the regression check is proven capable of catching the defect).
2. **Apply one root-cause fix.** No bundled refactoring or `"while I'm here"`
   edits.
3. **Harden across layers (`types → guards → tests`).** Apply
   [defense-in-depth.md](references/defense-in-depth.md) so the bug class
   becomes structurally impossible, and replace timing sleeps with
   [condition-based-waiting.md](references/condition-based-waiting.md) where
   concurrency/async races apply.
4. **Verify fresh.** Run `just verify` after the final edit and read full
   output before claiming the fix works.
5. **Architectural circuit breaker (`>= 3` failed fixes):** Count fix attempts on
   this bug (`Fix #1`, `Fix #2`, `Fix #3`). If **3 fix attempts fail**, **STOP**
   immediately — do **NOT** attempt Fix #4. Each fix revealing coupling or new
   symptoms elsewhere signals a broken architecture; escalate and discuss
   fundamentals with the user.
6. **Retrospective check:** If the bug escaped or exposed a template/gate/skill
   gap, run [retrospective](../retrospective/SKILL.md).

## Red Flags and Rationalizations

| Rationalization / Red Flag                    | Reality                                                  |
| --------------------------------------------- | -------------------------------------------------------- |
| "Quick fix for now, investigate later"        | Symptom patches hide root causes and multiply bugs.      |
| "Change multiple things at once to save time" | You cannot isolate what worked and risk new defects.     |
| "Skip reproduction, I'll verify manually"     | Unreproduced fixes regress silently on the next edit.    |
| "One more fix attempt" after 3 failed fixes   | 3+ failures = architectural defect. Stop; ask user.      |
| "Simple bug, skip Phase 1"                    | Simple bugs have root causes too; Phase 1 takes seconds. |
