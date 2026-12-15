#!/usr/bin/env bash
# Create a new project from this template, targeting one agent host.
# Usage: new-project.sh NAME HOST        (HOST: claude | opencode)
set -euo pipefail

usage() { echo "usage: $0 NAME claude|opencode" >&2; exit 1; }
[ $# -eq 2 ] || usage
NAME=$1
HOST=$2

case "$HOST" in
  claude | opencode) ;;
  *) echo "unknown host '$HOST' (supported: claude, opencode)" >&2; exit 1 ;;
esac
[[ "$NAME" =~ ^[A-Za-z0-9._-]+$ ]] || { echo "bad project name '$NAME'" >&2; exit 1; }

SRC="$(cd "$(dirname "$0")/.." && pwd)"
DEST="$PWD/$NAME"
[ -e "$DEST" ] && { echo "'$DEST' already exists" >&2; exit 1; }

mkdir -p "$DEST"
cp -r "$SRC/AGENTS.md" "$SRC/Justfile" "$SRC/specs" "$SRC/skills" "$DEST/"

# Host-specific shim
case "$HOST" in
  claude)
    printf '# Instructions live in AGENTS.md; this file only points there.\n@AGENTS.md\n' > "$DEST/CLAUDE.md"
    ;;
  opencode)
    # OpenCode discovers AGENTS.md natively; no pointer needed.
    ;;
esac

echo "created $NAME (host: $HOST)"
echo "next:"
echo "  cd $NAME && git init && \$EDITOR Justfile   # fill in real lint/build/test"
