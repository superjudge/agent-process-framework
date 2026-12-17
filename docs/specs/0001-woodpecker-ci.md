# 0001 — Woodpecker CI on Codeberg + generator ships it

Status: implemented
Date: 2026-12-15
Author: Johan Liseborn

## Problem

The repo's only CI workflow is `.github/workflows/verify.yml`, but the
repo is hosted on Codeberg, which runs Woodpecker CI and ignores GitHub
Actions. So "the gate also runs in CI" (a fixed process decision) is
currently unenforced: nothing verifies pushes remotely. Generated
projects inherit the same gap — they get a GH workflow their host may
never run.

## Constraints

- Host is Codeberg (Woodpecker CI). GitHub Actions support is kept for
  mirroring, not primary.
- Public repo ⇒ Codeberg shared runners are free.
- The gate is exactly `just verify`; CI must run the identical command,
  not a parallel hand-rolled list.
- No privileged steps, no secrets needed at this stage.
- Must not break the existing GH workflow.

## Contracts

- New file `.woodpecker/verify.yaml` (Woodpecker pipeline format):
  triggers on push to main and on PR; single step `verify` running
  `just verify` inside a container with git/node/cargo present.
- `scripts/new-project.sh`: copies `.woodpecker/` into generated
  projects (same conditional style as `.github`).
- `README.md`: CI section updated to describe both pipelines.
- `AGENTS.md`: when remote CI is configured (any forge), merges into
  `main` happen via the forge's PR/merge mechanism so the required
  status check applies; local merge-to-main is reserved for when no
  remote CI exists.

## Invariants

- INV-1: Locally pushed main and CI-gated main run the identical
  command sequence (`just verify`); CI never contains logic the
  Justfile doesn't have.
- INV-2: A generated project contains working CI config for its
  host's platform regardless of which host shim was applied.

## Edge cases

- EDGE-1: `just` missing in CI container → pipeline must install it
  deterministically (pinned version, not "latest master").
- EDGE-2: lychee in CI → use the pinned prebuilt static binary
  (checksum-verified), not a source build; a checksum failure must
  fail the pipeline.
- EDGE-3: Woodpecker runs on PRs from forks with reduced secrets —
  irrelevant now (no secrets), keep it true.

## Architectural decisions

- ADR-0001: CI configs live per-platform (`.woodpecker/` for Codeberg,
  `.github/` for GitHub mirrors) and both call `just verify`; no
  platform-specific check logic outside the Justfile.
  - Context: single gate principle must survive multi-platform CI.
  - Consequences: adding a third platform = one new thin config, zero
    logic duplication; Justfile becomes the single place gate logic
    can exist.
- ADR-0002: Woodpecker is the primary CI for Codeberg; Forgejo Actions
  compatibility with `.github/` workflows is treated as opportunistic
  (it works, but hosted runners are labelled `codeberg-*` not
  `ubuntu-latest` and are tightly capped, so we do not rely on it).
  Amended: a dual-label `runs-on` matrix was tried to make one file
  serve both forges; reverted — a matrix ALWAYS expands to one job per
  label on each forge, so the foreign label queues forever (observed:
  `codeberg-small` pending on GitHub). Single-label files per platform
  is the honest model; the GH file targets `ubuntu-latest` only and
  Codeberg's gate lives in `.woodpecker/`. Woodpecker (`.woodpecker/`)
  remains the fallback for pipelines that outgrow Actions caps.
  - Context: observed PR hang waiting for an `ubuntu-latest` runner;
    Codeberg docs declare Woodpecker the recommended hosted CI.
  - Consequences: gate logic stays only in the Justfile; the GH-format
    workflow is the portable artifact (GH + Forgejo Actions both consume
    it); Woodpecker kept for heavier pipelines. CI-tool installation
    uses prebuilt release binaries over source builds where available
    (speed + cap-friendliness).

## Non-goals

- Enforcement hooks for the isolation baseline.
- Deploy steps, secrets, releases — not yet.

## Amendments

- 2026-12-15: Added LICENSE (GPL-3.0-or-later). Required for the
  hosted Forgejo Actions eligibility (public + free-libre license per
  Codeberg Terms of Use §2(1)1); GPL-3.0 is on the FSF list the terms
  reference. No invariant impact: license is metadata, not behavior.
- 2026-12-15: Relicensed MIT, same day, before merge — review showed
  GPL's copyleft would encumber GENERATED projects (the generator
  copies template files into them), against the intent that users'
  projects stay freely licensed. MIT + an explicit "generated projects
  are not covered" note in LICENSE achieves the goal without that
  coupling. MIT is OSI-approved and satisfies Codeberg ToS §2(1)1
  equally.
- 2026-12-15: ADR-0002 amended for dual-forge `runs-on` matrix
  (details at ADR).
- 2026-12-15: Process lesson from the GPL→MIT episode: license
  irrevocability binds RECIPIENTS — rights attach to copies that were
  conveyed, not to states of the repo. Since nothing was distributed
  while the GPL LICENSE existed (no push, clone, or fork in that
  window), the relicense is unconditional and no historical GPL
  obligations survive. Rule going forward: irreversible-by-publication
  decisions (licensing, releases, ADRs marked public) must be settled
  BEFORE first push — after publication, license changes require
  migration thinking (existing recipients keep their grants, relicense
  = offer a new license, not withdraw the old).

- 2026-12-17: Closed the base-image open question (`.woodpecker/verify.yaml`
  uses `alpine:3.20` with apk + prebuilt static `lychee`). Also recorded that
  `INV-2` and the generator CI-copy contract are superseded by CR-0003 and
  CR-0004 (`ADR-0005`): generated projects intentionally do not ship CI
  workflows because CI is stack-dependent and owned by the generated project.

## Open questions

None. (Base image resolved to `alpine:3.20` in `.woodpecker/verify.yaml`.)

## Verification plan

- `just verify` locally on this branch (lint + build + lychee over the
  new yaml).
- Real Woodpecker run after push; green required before merge.

## Slice plan

1. `.woodpecker/verify.yaml` + generator copy + README note → local
   verify green → push → observe real CI run → merge.
