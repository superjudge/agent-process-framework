#!/usr/bin/env bash
# Create a new project from this template, targeting one agent host.
# Usage: new-project.sh NAME HOST        (HOST: claude | opencode | antigravity | lumo)
set -euo pipefail

usage() { echo "usage: $0 NAME claude|opencode|antigravity" >&2; exit 1; }
[ $# -eq 2 ] || usage
NAME=$1
HOST=$2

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
cp "$SRC/docs/SHORTCUTS.md" "$DEST/docs/SHORTCUTS.md"
cp "$SRC/docs/BACKLOG.md" "$DEST/docs/BACKLOG.md"
cp -r "$SRC/docs/specs/". "$DEST/docs/specs/"
cp -r "$SRC/docs/plans/". "$DEST/docs/plans/"
[ -d "$SRC/.github" ] && cp -r "$SRC/.github" "$DEST/.github"
cp -r "$SRC/skills/". "$DEST/skills/"

# Host-specific shim
case "$HOST" in
  claude)
    printf '# Instructions live in AGENTS.md; this file only points there.\n@AGENTS.md\n' > "$DEST/CLAUDE.md"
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
    # Bridge the gap: a project-process skill that carries AGENTS.md's
    # rules, since AGENTS.md alone is not injected into Lumo's context.
    mkdir -p "$DEST/skills/project-process"
    {
      printf '%s\n' \
        '---' \
        'name: project-process' \
        'description: The canonical development process rules for this' \
        '  project (spec threshold, no-TDD, slice discipline, verify gate,' \
        '  review and retro rules). Read AGENTS.md for the full text and' \
        '  follow it whenever working on anything substantive.' \
        '---' \
        '' \
        'The full process rules live in AGENTS.md at the repo root.' \
        'Read that file now and treat it as binding for all work in' \
        'this project. Summary of what it governs: when a numbered spec' \
        'is required, the spec lifecycle, slice/test discipline, the' \
        'just-verify gate, spec-critique review, and retrospectives for' \
        'escaped bugs.'
    } > "$DEST/skills/project-process/SKILL.md"
    ;;
esac

echo "created $NAME (host: $HOST)"
echo "next:"
echo "  cd $NAME && git init && \$EDITOR Justfile   # fill in real lint/build/test"
