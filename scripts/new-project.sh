#!/usr/bin/env bash
# Create a new project from this template, targeting one agent host.
# The ONLY payload source is the repo's template/ staging tree
# (CR-0003): every emitted byte originates from template/ or this
# script's shim code. Never reference the live process docs
# (AGENTS.md, docs/, skills/) — see spec 0003's INV-1/INV-4.
# Usage: new-project.sh NAME HOST        (HOST: claude | opencode | antigravity | lumo)
set -euo pipefail

usage() { echo "usage: $0 NAME claude|opencode|antigravity|lumo [single|worktree]" >&2; exit 1; }
[ $# -ge 2 ] && [ $# -le 3 ] || usage
NAME=$1
HOST=$2
MODE=${3:-single}
case "$MODE" in single | worktree) ;; *) echo "unknown mode '$MODE'" >&2; exit 1 ;; esac

case "$HOST" in
  claude | opencode | antigravity | lumo) ;;
  *) echo "unknown host '$HOST' (supported: claude, opencode, antigravity, lumo)" >&2; exit 1 ;;
esac
[[ "$NAME" =~ ^[A-Za-z0-9._-]+$ ]] || { echo "bad project name '$NAME'" >&2; exit 1; }

SRC="$(cd "$(dirname "$0")/.." && pwd)"
TPL="$SRC/template"
[ -d "$TPL" ] || { echo "template/ staging tree missing — run inside the framework repo" >&2; exit 1; }
DEST="$PWD/$NAME"
[ -e "$DEST" ] && { echo "'$DEST' already exists" >&2; exit 1; }

mkdir -p "$DEST"
cp "$TPL/AGENTS.md" "$TPL/Justfile" "$TPL/.gitignore" "$DEST/"
sed -i "s/^Isolation mode: single$/Isolation mode: $MODE/" "$DEST/AGENTS.md"
mkdir -p "$DEST/docs"
cp "$TPL/docs/BACKLOG.md" "$TPL/docs/SHORTCUTS.md" "$DEST/docs/"
mkdir -p "$DEST/docs/specs" "$DEST/docs/plans"
cp "$TPL/docs/specs/0000-template.md" "$DEST/docs/specs/0000-template.md"
cp "$TPL/docs/plans/0000-template.md" "$DEST/docs/plans/0000-template.md"
cp -r "$TPL/skills/". "$DEST/skills/"

# Host-specific shim
case "$HOST" in
  claude)
    printf '# Instructions live in AGENTS.md; this file only points there\n\n@AGENTS.md\n' > "$DEST/CLAUDE.md"
    ;;
  opencode)
    # OpenCode discovers AGENTS.md natively; no pointer needed.
    # Skills are copied into skills/ verbatim below; OpenCode reads
    # SKILL.md frontmatter (name/description) from its own discovery
    # paths, so reference the repo skills/ layout from AGENTS.md.
    ;;
  antigravity)
    # Antigravity reads AGENTS.md natively as a rule and discovers
    # skills under .agents/skills/<name>/SKILL.md (Agent Skills open
    # standard) — copy skills there too. Skills stay one level deep.
    mkdir -p "$DEST/.agents/skills"
    cp -r "$TPL/skills/". "$DEST/.agents/skills/"
    ;;
  lumo)
    # Lumo Code has no AGENTS.md-style rules file; it loads skills from
    # skills/ (Agent Skills standard) and memory from .lumo/memory.md.
    # Two-layer bridge so the rules arrive even on routine tasks:
    #   1. skills/project-process  — the pointer skill (read AGENTS.md)
    #   2. a local plugin whose user_prompt hook injects the same
    #      pointer as additional_context on every prompt. Needs one
    #      `lumo trust` per project (it runs a command).
    mkdir -p "$DEST/skills/project-process"
    cp "$TPL/lumo/SKILL.md" "$DEST/skills/project-process/SKILL.md"
    mkdir -p "$DEST/.lumo/plugins/project-process"
    cp "$TPL/lumo/plugin.json" "$DEST/.lumo/plugins/project-process/plugin.json"
    cp "$TPL/lumo/config.json" "$DEST/.lumo/config.json"
    # Seed curated project memory: orientation line pointing at AGENTS.md
    # (the versioned canon), so a fresh session is oriented before any
    # session learnings accumulate below it.
    mkdir -p "$DEST/.lumo"
    cp "$TPL/lumo/memory.md" "$DEST/.lumo/memory.md"
    echo "note (lumo): run 'lumo trust' once inside the project to enable" \
         "the project-process plugin"
    ;;
esac

echo "created $NAME (host: $HOST, isolation: $MODE)"
echo "next:"
echo "  cd $NAME && git init && \$EDITOR Justfile   # fill in real lint/build/test"
