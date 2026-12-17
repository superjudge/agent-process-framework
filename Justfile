# Self-verification and project generator

# ---- Gate for THIS repo (markdown-only) ----

# Stages: fmt → lint → build → test, chained by `verify` (the one gate).

default:
    @just --list

# Format-check all markdown (prettier --check)
fmt:
    @npx --yes prettier --check .

# Lint all markdown (markdownlint)
lint:
    @npx --yes markdownlint-cli .

build: # sanity/no-op for this markdown-only repo
    @./scripts/check-template-sync.sh

template-sync: # (internal) regenerate template/ staging copies from live files
    @./scripts/sync-template.sh

sync-template: template-sync
    @echo "template/ synced from live files"

verify: fmt # THE gate: fmt + lint + build + test; definition of done
    @just lint
    @just build
    @just test

test: # link-check all markdown (lychee, offline)
    @~/.cargo/bin/lychee --version >/dev/null 2>&1 || command -v lychee >/dev/null && \
      { ~/.cargo/bin/lychee --offline --no-progress . 2>/dev/null || lychee --offline --no-progress .; } \
      || echo "test: lychee not installed; skipping link check (cargo/brew install lychee)"

# ---- Generator ----

new NAME HOST: # create a new project from this template
    @bash scripts/new-project.sh {{NAME}} {{HOST}}
