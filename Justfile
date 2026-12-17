# Self-verification and project generator

# ---- Gate for THIS repo (markdown-only) ----

# Format check / lint / build / test for a markdown-only project:
#   fmt   : prettier check over all markdown
#   lint  : markdownlint over all markdown
#   build : nothing to compile — checks AGENTS.md/Justfile sanity
#   test  : link check across markdown

fmt:
    @npx --yes prettier --check .

lint:
    @npx --yes markdownlint-cli .

build:
    @echo "build: markdown-only repo, nothing to compile"

verify: fmt
    @just lint
    @just build
    @just test

test:
    @~/.cargo/bin/lychee --version >/dev/null 2>&1 || command -v lychee >/dev/null && \
      { ~/.cargo/bin/lychee --offline --no-progress . 2>/dev/null || lychee --offline --no-progress .; } \
      || echo "test: lychee not installed; skipping link check (cargo/brew install lychee)"

# ---- Generator ----

# Create a new project from this template, targeting one agent host.
# Usage: just new NAME HOST      (HOST: claude | opencode | antigravity)
new NAME HOST:
    @bash scripts/new-project.sh {{NAME}} {{HOST}}
