# Backlog

Ideas, requirements, and observations not yet committed to a CR.
Everything here is *candidate* work: writing it down implies no commitment
to do it, no schedule, and no owner.

Lightweight on purpose — one line per item, optional context. Items that
gain weight graduate: move them into a CR (docs/specs/) and delete the
line here, noting the CR number. Items that lose relevance get deleted
outright, no ceremony.

Items sourced from a retrospective (skills/retrospective) that are
check-adding work land in SHORTCUTS.md instead when they're debt payment;
here when they're new capability.

## Entries

<!-- one line per item, oldest last; format: - <idea> (context: <why>) -->

- Integrate generator smoke tests into `just verify` itself (a smoke
  test that catches template bugs but isn't part of the gate gets
  forgotten — evidenced by the specs-leak bug surviving months).
- Document/decide what generated projects should contain from the
  template repo's docs: templates only (current fix) vs. seed
  examples — the README's "start at skills/brainstorm-spec" implies a
  blank slate, which the fixed generator now honors.
