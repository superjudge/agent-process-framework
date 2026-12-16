# agent-process-framework

A generator for new projects that enforce a specific AI-assisted
development process. Not a template you fork: run `just new NAME HOST`
and get a ready directory.

Licensed under the MIT License — see `LICENSE`.
SPDX-License-Identifier: MIT

## The process (fixed)

- **Heavy front, light middle, automated back.** Heavy spec/brainstorm/design
  review; freeform implementation; verification is fully automated.
- **Specs above a threshold only.** Trivial changes skip the spec workflow
  (see AGENTS.md for the threshold, defined by examples not a number alone).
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

    AGENTS.md            canonical process rules (hosts point here)
    Justfile             self-verify + the `new` generator entrypoint
    docs/specs/0000-template.md   the CR/spec template (numbered convention)
    docs/plans/          per-CR slice plans for large changes (optional)
    docs/BACKLOG.md      ideas/requirements not yet committed to a CR
    docs/SHORTCUTS.md    dated not-now ledger with revisit triggers
    skills/              the process as skill docs, not chat prompts
    .github/workflows/   CI: GitHub Actions (used when mirroring to GitHub)
    .woodpecker/         CI: Woodpecker — what Codeberg actually runs
    scripts/new-project.sh   the generator itself

## Self-hosting

This repo runs its own process: changes of any substance get a numbered spec
under `docs/specs/`, and `just verify` gates merges (markdownlint + link
check), locally and in CI.

## Creating a project

    just new my-project claude    # or: opencode | antigravity | lumo

Then `cd my-project`, `git init`, and start at `skills/brainstorm-spec`.

## Acknowledgments

Several process concepts — the ruling ledger, enumerated stop
conditions, the spike concept, and review-reception discipline — were
adapted from [Superpowers](https://github.com/obra/superpowers)
(MIT-licensed), reshaped for this project's spec/CR and
externally-enforced-gate idiom.
