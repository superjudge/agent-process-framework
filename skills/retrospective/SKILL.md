---
name: retrospective
description: Post-mortem an escaped bug into a mechanical catch (test, lint rule, or verify stage) and record the trace in docs/retros/. Use when a bug reached production/users/usage, or when the user asks to retro a failure. Don't use for ordinary in-development bug fixes.
---

# Retrospective

Trigger: a bug escaped to users/production, or the user asks to retro it.
Ordinary bugs caught by the process do not get retros; the retrospective
exists because the process already failed once.

## Procedure

1. **Trace the escape.** Write `docs/retros/YYYY-MM-DD-<slug>.md`:
   - What happened (symptom, user-visible impact)
   - Root cause chain (not "human error" — name the missing mechanism)
   - What minimal counterexample falsified our spec or implementation
     (smallest input/state sequence reproducing the failure), and why
     didn't `falsify-spec`, `spec-review`, or property tests generate it?
   - Which artifact SHOULD have caught it and why it didn't:
     CR missing an edge case, frame condition, or forbidden `TR-n`?
     Spec-falsification or spec-review step not walked? Verify gap?
     Contract ambiguity? Test written as example when a property test
     or static type constraint was needed?

2. **Convert to a mechanical catch.** Mandatory — "we'll be more
   careful" is not an acceptable outcome of this skill. Pick the
   cheapest check that makes this bug CLASS (not this instance)
   impossible to ship again:
   - encode the escaped counterexample as a permanent regression/property
     test (most invariants and transitions)
   - a static type constraint (make the illegal state unrepresentable)
   - a new lint rule (structural mistakes)
   - an assert/runtime guard (defense in depth for data corruption)
   - a new stage in `just verify` (whole-class gate)
   - a template edit (if the CR template itself was deficient — e.g.
     this escaped because a section is routinely left empty, tighten
     its guidance in [spec-template.md](../../templates/spec-template.md))

3. **Implement the catch now** — in this same session, verified green
   via `just verify`. A retro whose check is "TODO" is not done.

4. **Feed back to the process.** If the escape reveals a process bug
   (not a code bug), propose the change to `rules/AGENTS.md` / `skills/` /
   `templates/` in the retro file, and apply it if the user agrees.

## Anti-patterns

- Blame-oriented retros. The target is the mechanism, never the person.
- Retro-without-artifact: a document and no changed check.
- Instance-fix disguised as class-fix: if the new test would not have
  caught yesterday's variant of this bug, it is the wrong check.
