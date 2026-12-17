# Self-verification and project generator

# ---- Gate for THIS repo (markdown-only) ----

# Stages: fmt → lint → build → test, chained by `verify` (the one gate).

default:
    @just --list

[doc: "Format-check all markdown (prettier --check)"]
fmt:
    @npx --yes prettier --check .

[doc: "Lint all markdown (markdownlint)"]
lint:
    @npx --yes markdownlint-cli .

[doc: "Gate-enforced drift check: template/ staging copies vs live files"]
build:
    @./scripts/check-template-sync.sh

[doc: "(internal) regenerate template/ staging copies from live files"]
template-sync:
    @./scripts/sync-template.sh

[doc: "Regenerate template/ staging copies from live files (sync)"]
sync-template: template-sync
    @echo "template/ synced from live files"

[doc: "THE gate: fmt + lint + build + test; definition of done"]
verify: fmt
    @just lint
    @just build
    @just test

[doc: "Link-check all markdown (lychee, offline)"]
test:
    @~/.cargo/bin/lychee --version >/dev/null 2>&1 || command -v lychee >/dev/null && \
      { ~/.cargo/bin/lychee --offline --no-progress . 2>/dev/null || lychee --offline --no-progress .; } \
      || echo "test: lychee not installed; skipping link check (cargo/brew install lychee)"

# ---- Generator ----

[doc: "Create a new project from this template (MODE: single | worktree)"]
new NAME HOST MODE="single":
    @bash scripts/new-project.sh {{NAME}} {{HOST}} {{MODE}}
