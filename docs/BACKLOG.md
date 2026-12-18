# Backlog

Ideas, requirements, and observations not yet committed to a CR.
Everything here is _candidate_ work: writing it down implies no commitment
to do it, no schedule, and no owner.

Lightweight on purpose — one line per item, optional context. Items that
gain weight graduate: move them into a CR (docs/specs/) and delete the
line here, noting the CR number. Items that lose relevance get deleted
outright, no ceremony.

Items sourced from a retrospective (`skills/retrospective`) that are
check-adding work land in `docs/SHORTCUTS.md` instead when they're debt
payment; here when they're new capability.

## Entries

<!-- one line per item, oldest last; format: - <idea> (context: <why>) -->

- Fix `Justfile` `lychee` invocation so link-check failures are not swallowed by the
  `lychee not installed` fallback, and resolve the 7 broken relative links in
  `docs/specs/0007-popperpowers-skill-upgrades.md` (context: `just verify` currently masks
  non-zero `lychee` exits).
- Draw inspiration from Domain-Driven Design (DDD), especially ubiquitous/shared language and
  explicit definitions tying back to semi-formal logic and vocabulary predicates in specs.
- Review Matt Pocock's agent skills and draw inspiration for popperpowers.
- Add explicit guidance around DRY and YAGNI to the process rules/skills.
- Review _The Pragmatic Programmer_ / pragmatic programming principles and draw inspiration.
