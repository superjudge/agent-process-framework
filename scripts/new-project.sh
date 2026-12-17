#!/usr/bin/env bash
# Create a new project from this template, targeting one agent host.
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
DEST="$PWD/$NAME"
[ -e "$DEST" ] && { echo "'$DEST' already exists" >&2; exit 1; }

mkdir -p "$DEST"
mkdir -p "$DEST/docs/specs" "$DEST/docs/plans"
cp -r "$SRC/AGENTS.md" "$SRC/Justfile" "$SRC/.gitignore" "$DEST/"
sed -i "s/^Isolation mode: single$/Isolation mode: $MODE/" "$DEST/AGENTS.md"
cp "$SRC/docs/SHORTCUTS.md" "$DEST/docs/SHORTCUTS.md"
# BACKLOG is generated fresh, not copied: the source file accumulates
# this repo's own candidate ideas, which don't belong in a new project.
cat > "$DEST/docs/BACKLOG.md" <<'EOB'
# Backlog

Ideas, requirements, and observations not yet committed to a CR.
Everything here is *candidate* work: writing it down implies no commitment
to do it, no schedule, and no owner.

Lightweight on purpose — one line per item, optional context. Items that
gain weight graduate: move them into a CR (docs/specs/) and delete the
line here, noting the CR number. Items that lose relevance get deleted
outright, no ceremony.

Items sourced from a retrospective (skills/retrospective) that are
check-adding work land in SHORTCUTS.md instead when they're debt payment;
here when they're new capability.

## Entries

<!-- one line per item, oldest last; format: - <idea> (context: <why>) -->
EOB
cp "$SRC/docs/specs/0000-template.md" "$DEST/docs/specs/0000-template.md"
cp "$SRC/docs/plans/0000-template.md" "$DEST/docs/plans/0000-template.md"
[ -d "$SRC/.github" ] && cp -r "$SRC/.github" "$DEST/.github"
[ -d "$SRC/.woodpecker" ] && cp -r "$SRC/.woodpecker" "$DEST/.woodpecker"
cp -r "$SRC/skills/". "$DEST/skills/"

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
    cp -r "$SRC/skills/". "$DEST/.agents/skills/"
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
    cp "$SRC/adapters/lumo/SKILL.md" "$DEST/skills/project-process/SKILL.md"
    mkdir -p "$DEST/.lumo/plugins/project-process"
    cp "$SRC/adapters/lumo/plugin.json" "$DEST/.lumo/plugins/project-process/plugin.json"
    cp "$SRC/adapters/lumo/config.json" "$DEST/.lumo/config.json"
    # Seed curated project memory: orientation line pointing at AGENTS.md
    # (the versioned canon), so a fresh session is oriented before any
    # session learnings accumulate below it.
    mkdir -p "$DEST/.lumo"
    cp "$SRC/adapters/lumo/memory.md" "$DEST/.lumo/memory.md"
    echo "note (lumo): run 'lumo trust' once inside the project to enable" \
         "the project-process plugin"
    ;;
esac

echo "created $NAME (host: $HOST, isolation: $MODE)"
echo "next:"
echo "  cd $NAME && git init && \$EDITOR Justfile   # fill in real lint/build/test"
