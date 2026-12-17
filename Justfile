# Self-verification for the popperpowers plugin repository

# ---- Gate for THIS repo ----
# Stages: fmt → lint → build → test, chained by `verify` (the one gate).

default:
    @just --list

[doc: "Format-check all markdown, JSON, and JS files (prettier --check)"]
fmt:
    @npx --yes prettier --check .

[doc: "Lint markdown (markdownlint) and validate popperpowers plugin structure"]
lint:
    @npx --yes markdownlint-cli .
    @node scripts/validate-plugin.mjs

[doc: "Syntax-check all Node ESM hooks and scripts"]
build:
    @node --check hooks/session-start.mjs hooks/pre-tool-use.mjs hooks/lib/workspace.mjs scripts/validate-plugin.mjs

[doc: "Run automated Node tests and offline markdown link check (lychee)"]
test:
    @node --test tests/*.test.mjs
    @~/.cargo/bin/lychee --version >/dev/null 2>&1 || command -v lychee >/dev/null && \
      { ~/.cargo/bin/lychee --offline --no-progress . 2>/dev/null || lychee --offline --no-progress .; } \
      || echo "test: lychee not installed; skipping link check (cargo/brew install lychee)"

[doc: "THE gate: fmt + lint + build + test; definition of done"]
verify: fmt
    @just lint
    @just build
    @just test
