# 0003 — Template staging area for the generator

Status: superseded by 0006
Date: 2026-12-16
Author: Johan Liseborn

## Problem

`scripts/new-project.sh` builds a new project by copying files from the
template repo's live tree — with growing per-file exceptions (specs and
plans already trimmed to templates; BACKLOG.md generated inline;
LICENSE and README dropped entirely). Two failures have already
escaped: the generator shipped this repo's real CRs into new projects,
and BACKLOG.md still leaks this repo's accumulated entries. Root cause:
there is no boundary between "files of this repo" and "payload of the
generator." Every future edit to a process doc risks silently changing
what new projects receive, and each fix so far has been another
hand-maintained carve-out — a pattern that predicts the next leak.

## Constraints

- Fundamental principles stay intact: exactly one gate (`just verify`),
  external/mechanical enforcement, no TDD, enumerated specs, CR as the
  unit of work.
- The generator remains dependency-free bash (no new runtime tools in
  the gate or the generator).
- Generated projects must still work for all four hosts (claude,
  opencode, antigravity, lumo) with no behavior change beyond what this
  CR specifies.
- Duplication introduced by a staging area must be kept in sync
  mechanically, not by vigilance (the whole point is removing
  vigilance-dependence).

## Contracts

- New directory `template/` (singular — the whole folder is the
  template of a new project) at the repo root, containing EXACTLY the
  files a generated project receives, laid out as the generated tree:
  - `template/AGENTS.md` (with the isolation-mode placeholder kept
    sed-replaceable)
  - `template/Justfile` — a GATE SKELETON, not this repo's Justfile:
    - defines `fmt`, `lint`, `build`, `test`, `verify` (verify chains
      the other four, matching AGENTS.md's documented pipeline); each
      recipe is `@echo` + exit 1, so an undefined gate FAILS LOUDLY
      rather than pretending to pass
    - bare `just` prints the recipe listing (default recipe calling
      `@just --list`); every recipe carries a description rendered by
      `--list`, using ONE convention uniformly: the `[doc: "…"]`
      attribute (just ≥1.9; plain inline `#` comments on the recipe
      line are NOT rendered by `--list` — this was verified
      empirically and the spec corrected from its original
      inline-comment assumption, ruling 2026-12-17)
    - commented-out recipe blocks for common stacks (Rust: cargo fmt
      --check / clippy -- -D warnings / cargo test; Go: gofmt/go vet /
      go build ./... / go test ./...; TypeScript/Node: prettier+tsc /
      eslint / vitest run; markdown-only: prettier+markdownlint /
      lychee)
    - no `new` recipe, no generator references
  - `template/.gitignore`
  - `template/docs/{BACKLOG.md, SHORTCUTS.md}` — pristine, zero
    entries
  - `template/docs/specs/0000-template.md`,
    `template/docs/plans/0000-template.md`
  - `template/skills/**` (all host-shared skills)
  - `template/lumo/**` — the former `adapters/lumo/*` payload
    (SKILL.md → generated `skills/project-process/`, plugin.json →
    `.lumo/plugins/project-process/`, config.json → `.lumo/`,
    memory.md → `.lumo/`), moved wholesale into staging
- Host shims that are pure generation (claude's `CLAUDE.md` printf,
  directory scaffolding, the isolation-mode sed) stay code in the
  generator: they are the mechanism, not payload. There is exactly ONE
  payload root (`template/`); `adapters/` ceases to exist as a
  shipping source and is deleted.
- `scripts/new-project.sh` copies from `template/` only; it must not
  reference `$SRC/AGENTS.md`, `$SRC/docs/`, `$SRC/skills/`, or
  `$SRC/adapters/` (the live trees) at all.
- Sync rule (the duplication is TWO files, not N): the live `AGENTS.md`
  is the canon. A `just` recipe (`just sync-template`) regenerates the
  staging copies from the live files at any time; it is run as part of
  `just verify`'s build stage, FAILING if any staging copy differs from
  what regeneration would produce. Drift is thereby caught by the
  existing gate, with zero new tools.
- No other files gain staging copies (README, LICENSE, real specs,
  plans, BACKLOG content, SHORTCUTS content: never shipped).

## Invariants

- INV-1: Every byte in a generated project's tree originates from
  `template/` or the generator's shim-generation code — never from the
  live process docs or `adapters/`.
- INV-2: `template/AGENTS.md` and the live `AGENTS.md` are always
  byte-identical apart from nothing (the sed happens on the copy, after
  copying); `just verify` fails on any divergence.
- INV-3: `template/docs/BACKLOG.md` and `template/docs/SHORTCUTS.md`
  contain no entries — only their intro/format text.
- INV-3b: The template Justfile's `verify` recipe fails (exit 1) until
  the project owner defines real recipes; it must never exit 0 in
  skeleton state.
- INV-4: Adding a file to `template/` is the ONLY way to change what
  `just new` emits (plus explicit shim code); no ambient leakage path
  exists.
- INV-5: A new project's spec numbering starts at 0001 for its first
  real CR (template occupies 0000 only).

## Edge cases

- EDGE-1: Someone edits the live AGENTS.md and forgets about
  template/ → verify's sync check fails with a diff, naming the file;
  fix is running `just sync-template` (or rejecting the drift).
- EDGE-2: Someone edits a file in `template/` directly and it
  diverges from the live canon → same check fails; staging copies are
  never hand-edited, the live files are.
- EDGE-3: A new skill is added to `skills/` → `just sync-template`
  copies it into `template/skills/`; the check compares directory
  listings too, not just contents of known files (missing/extra files
  = failure).
- EDGE-4: Generated project is created while the repo has uncommitted
  process-doc changes → permitted; the template/ state tracks the
  committed gate (last verify-green state), which is the intended
  semantics: you generate from the last _verified_ process state.
- EDGE-5: `just new` is run twice with different modes (single then
  worktree) → only the isolation-mode line differs; no other
  divergence (placeholder is the single sed target).

## Architectural decisions

- ADR-0004: The generator draws exclusively from a staged `template/`
  tree that is kept in sync with the live process docs by a
  gate-enforced sync recipe, not by convention or vigilance.
  - Context: two escaped leaks (specs, BACKLOG entries) showed that
    copy-with-carve-outs converges on hidden coupling; hand-editing
    generated file contents inside the script is worse (invisible in
    reviews of the docs themselves).
  - Consequences: every future process-doc change must end with a
    sync (cheap, gated); the generator script loses all knowledge of
    individual file paths except the `template/` root and shim logic;
    drift between live and staged trees is impossible to commit
    without failing the gate; `adapters/` is retired (moved into
    `template/lumo/`), leaving one payload root.

## Non-goals

- No templating engine (jinja, envsubst) — files are copied verbatim;
  the single isolation-mode placeholder stays a sed.
- No restructuring of `skills/`, or the process docs themselves.
- No auto-detection of the new project's stack by the generator (no
  sniffing Cargo.toml/package.json to pre-select recipe examples) — the
  skeleton ships all commented examples uniformly; the OWNER picks.
- No user-facing flags for selecting subsets of the template (e.g.
  "without CI") — the whole staging tree ships, always.

## Open questions

None. (Was: sync check in build stage vs. its own stage — resolved:
build stage, 2026-12-16. The build stage already runs unconditionally
and "assemble artifacts" is its logical role; a separate stage would
add ordering ceremony for no additional guarantee.)

## Amendments

Append-only. A deviation from this spec that is needed mid-slice is
recorded here at the time it is made: date, what, why, cost-if-wrong.

- 2026-12-17 — Recipe-description mechanism corrected: the spec said
  "inline `recipe: # desc`"; reality (just 1.59, verified empirically)
  is that `--list` renders only the `[doc: "…"]` attribute. Both
  Justfiles rewritten to the attribute form; one uniform convention
  preserved. Cost-if-wrong: none — the listing contract is met either
  way; only the mechanism line changed.
- 2026-12-17 — Mid-slice-1 execution slip: live AGENTS.md/skills/docs
  templates were briefly `git mv`-ed INTO template/, contradicting
  INV-2 (live = canon). Caught within the slice, restored; no commit
  carried the wrong layout. Cost-if-wrong: had it landed, the sync
  script would have had no source — detectable at first verify run.
- 2026-12-17 — This chore branch absorbs the pre-CR generator fixes
  (commit range 774004a…97daa66, originally chore/generator-specs-leak
  scope): they are superseded by slice 2's wholesale rewrite and land
  with this CR instead of a separate PR. Cost-if-wrong: branch name
  understates content; merge commit preserves full history.

## Verification evidence

- `just verify` locally: sync check green on a synced tree.
- Property-style check (manual this slice, scripted next): mutate a
  staging copy → verify fails; run sync-template → verify green.
- Smoke tests per host: claude, opencode, antigravity, lumo — generated
  tree matches the CONTRACT's list exactly, BACKLOG/SHORTCUTS pristine,
  spec numbering headroom correct.
- Generator script greps clean: no `$SRC/docs`, no `$SRC/skills`, no
  `$SRC/AGENTS.md`, no `$SRC/adapters` references.

## Slice plan

1. Create `template/` mirroring the contract's tree (incl. moving
   `adapters/lumo/*` → `template/lumo/*` and deleting `adapters/`);
   populate from live files; add `just sync-template` + gate check;
   normalize the live Justfile's recipe descriptions to the single
   inline-comment convention (fixing the mixed rendering).
2. Rewrite `scripts/new-project.sh` to copy from `template/` only.
3. Edge-case tests from the list; generator grep audit.
4. Verify + full host smoke matrix → push → PR → merge.
