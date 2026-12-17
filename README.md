# popperpowers (`agent-process-framework`)

A native Antigravity process plugin that enforces spec-driven development
anchored on lightweight formal contracts, Popperian falsification, and a
single mechanical verification gate (`just verify`).

Licensed under the MIT License — see [LICENSE](LICENSE).
SPDX-License-Identifier: MIT

## The process (fixed)

- **Heavy front, light middle, automated back.** Lightweight formal contracts
  (`Requires`/`Ensures`/`Unchanged`, optional state transitions `TR-n`,
  decision tables) + Popperian small-scope falsification before approval
  (`skills/falsify-spec`); freeform implementation (`types → guards → tests`);
  fully automated verification.
- **Tiered sizing with escalators.** Requests are sized before implementation
  into Tier 1 (just do it), Tier 2 (5-line mini-spec), or Tier 3 (numbered CR);
  contract/invariant changes and redesign/migration/rework always escalate to
  Tier 3 (see [rules/AGENTS.md](rules/AGENTS.md)).
- **No TDD.** Tests are written after/beside implementation, derived from the
  spec's enumerated invariant (`INV-n`), transition (`TR-n`), and edge-case
  (`EDGE-n`) lists and tracked in the CR's `## Verification` traceability
  table. Property/fuzz testing and static type constraints are preferred for
  invariants.
- **Vertical slices.** Implementation proceeds in slices; each slice ends
  verified. Tests and traceability rows land in the same slice as the code
  they cover — never retrofitted at the end.
- **Contract first** whenever two sides exist (backend/frontend, modules).
- **Review is Popperian spec-falsification, not generic code review.** The diff
  is attacked for minimal counterexamples against `INV-n`, `TR-n`,
  Pre/Post/Frame contracts, and the CR's traceability table before flipping
  Status to `implemented`.
- **Escaped bugs feed back.** Every escaped bug updates the spec template or
  tooling so the bug class becomes mechanically caught.
- **Exactly one gate to merge: `just verify`.** `fmt` + `lint` (deny warnings) +
  `build` + `test`. Same command in CI.

## Installing & initializing a project

Install `popperpowers` globally in Antigravity from this repository:

```bash
agy plugin install https://github.com/superjudge/agent-process-framework
# or from a local checkout:
agy plugin install /path/to/agent-process-framework
```

Once installed, invoke the `init-project` skill inside any new or existing
repository. It adds a thin `AGENTS.md` containing the activation marker and
isolation mode, creates `docs/specs/` and `docs/plans/`, and copies starter
`Justfile`, `docs/BACKLOG.md`, `docs/SHORTCUTS.md`, and `.gitignore` files
without overwriting existing files.

- **Marker-gated activation:** Full CR, isolation-mode, and `just verify`
  enforcement activates automatically ONLY in repositories whose root
  `AGENTS.md` declares `Process: popperpowers`. Unmarked repositories stay
  untouched.
- **Three isolation modes** (`Isolation mode: direct | branch | worktree`,
  with legacy `single` aliased to `branch`):
  - `direct`: small, single-developer repositories; commits on `main` permitted,
    gated by `just verify`.
  - `branch` (default): work on `cr/NNNN-...` / `chore/...` branches cut from
    `main`.
  - `worktree`: parallel CR worktrees (`../<repo>-wt-NNNN`), keeping `main`
    untouched.

## Lifecycle hooks

`hooks.json` registers two zero-dependency Node.js ESM (`>= 20`) hooks:

- **`SessionStart`** (`hooks/session-start.mjs`): in marked repositories,
  injects a concise startup orientation (isolation mode, git branch/worktree,
  open `draft`/`approved` CRs, and any invalid-mode warning). Fails open
  (`{}`) in unmarked repositories.
- **`PreToolUse`** (`hooks/pre-tool-use.mjs`, matcher `run_command`): in
  marked repositories, emits `"decision": "force_ask"` (never `"deny"`) on
  destructive git commands (`push -f`/`--force`/`--force-with-lease`/`+refspec`,
  `worktree remove -f`, `reset --hard`, `clean -f`) and on `main`/`master`
  commits when `Isolation mode` is `branch` or `worktree`.

## Layout

```text
.antigravity-plugin/plugin.json native Antigravity plugin manifest
hooks.json                      root Antigravity hook manifest
hooks/                          SessionStart + PreToolUse Node ESM handlers
rules/AGENTS.md                 canonical plugin process rules (< 24 KB)
skills/                         8 lifecycle skills (init, brainstorm, falsify, implement, review, finish, debug, retro)
templates/                      plugin-owned spec/plan templates & starter files
.agents/skills.json             local skill discovery pointer for self-hosting
AGENTS.md                       this repo's thin project config + marker
Justfile                        self-verify gate (fmt + lint + build + test)
scripts/validate-plugin.mjs     plugin manifest, hook, rule-size, and skill check
tests/                          automated Node test suite (node --test)
docs/specs/                     this repo's own CR specifications
.github/workflows/              CI: GitHub Actions (primary on GitHub origin)
.woodpecker/                    CI: Woodpecker (Codeberg fallback)
```

## Self-hosting

This repo runs its own process: changes of any substance get a numbered spec
under `docs/specs/`, and `just verify` gates merges (`fmt` prettier + `lint`
markdownlint & `validate-plugin.mjs` + `build` `node --check` + `test`
`node --test` & offline `lychee`), locally and in CI.

## Acknowledgments

Several process concepts — systematic root-cause debugging, test-falsification guards, the
ruling ledger, enumerated stop conditions, fresh verification gates, two-part structural &
reasonable-person review discipline, workspace/worktree finish safety, optional continuous
multi-slice execution, the spike concept, and plugin-root distribution — were adapted from
[Superpowers](https://github.com/obra/superpowers) (MIT-licensed), reshaped for this project's
spec/CR, formal contract, and externally-enforced-gate idiom.
