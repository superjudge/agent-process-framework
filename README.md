# agent-process-framework

A generator for new projects that enforce a specific AI-assisted
development process. Not a template you fork: run `just new NAME HOST`
and get a ready directory.

Licensed under the MIT License — see `LICENSE`.
SPDX-License-Identifier: MIT

## The process (fixed)

- **Heavy front, light middle, automated back.** Heavy spec/brainstorm/design
  review; freeform implementation; verification is fully automated.
- **Tiered sizing with escalators.** Requests are sized before implementation
  into Tier 1 (just do it), Tier 2 (5-line mini-spec), or Tier 3 (numbered CR);
  contract/invariant changes and redesign/migration/rework always escalate to
  Tier 3 (see `AGENTS.md`).
- **No TDD.** Tests are written after/beside implementation, derived from the
  spec's enumerated edge-case and invariant list. Property/fuzz testing is
  preferred for invariants.
- **Vertical slices.** Implementation proceeds in slices; each slice ends
  verified. Tests land in the same slice as the code they cover — never
  retrofitted at the end.
- **Contract first** whenever two sides exist (backend/frontend, modules).
- **Review is spec-critique, not generic code review.** The diff is attacked
  against the spec's invariant/edge-case lists specifically.
- **Escaped bugs feed back.** Every escaped bug updates the spec template or
  tooling so the bug class becomes mechanically caught.
- **Exactly one gate to merge: `just verify`.** fmt + lint (deny warnings) +
  build + tests. Same command in CI.

## Layout

    AGENTS.md                   canonical process rules (hosts point here)
    Justfile                    self-verify + the `new` generator entrypoint
    docs/specs/0000-template.md the CR/spec template (numbered convention)
    docs/plans/                 per-CR slice plans for large changes (optional)
    docs/BACKLOG.md             ideas/requirements not yet committed to a CR
    docs/SHORTCUTS.md           dated not-now ledger with revisit triggers (`SC-<n>`)
    skills/                     the process as skill docs, not chat prompts
    .agents/skills/             Antigravity discovery mirror of `skills/` (gate-synced)
    template/                   sole staging payload copied by the generator (CR-0003)
    .github/workflows/          CI: GitHub Actions (primary on GitHub origin)
    .woodpecker/                CI: Woodpecker (Codeberg fallback)
    scripts/new-project.sh      the generator itself (reads `template/` only)
    scripts/sync-template.sh    regenerates `template/` and `.agents/skills/` from live canon
    scripts/check-template-sync.sh  gate drift check run by `just build`

## Self-hosting

This repo runs its own process: changes of any substance get a numbered spec
under `docs/specs/`, and `just verify` gates merges (`fmt` + `lint` + `build` +
`test`: prettier, markdownlint, template-sync drift check, and offline lychee
link check), locally and in CI.

## Creating a project

    just new my-project claude            # or: opencode | antigravity | lumo
    just new my-project claude worktree   # optional 3rd arg: single (default) | worktree

Then `cd my-project`, `git init`, and start at `skills/brainstorm-spec`.

## Acknowledgments

Several process concepts — the ruling ledger, enumerated stop
conditions, the spike concept, and review-reception discipline — were
adapted from [Superpowers](https://github.com/obra/superpowers)
(MIT-licensed), reshaped for this project's spec/CR and
externally-enforced-gate idiom.
