#!/usr/bin/env bash
# sync-template.sh — regenerate template/ staging copies from live files.
# Canon direction: LIVE → template/ for process docs the template repo
# owns; template/-only files (BACKLOG/SHORTCUTS staging, Justfile
# skeleton) are NOT overwritten — they are the pristine payloads.
set -euo pipefail
cd "$(dirname "$0")/.."

# Live-canonical copies
cp AGENTS.md template/AGENTS.md
mkdir -p template/skills
rsync -a --delete skills/ template/skills/
mkdir -p template/docs
cp docs/specs/0000-template.md template/docs/specs/0000-template.md
cp docs/plans/0000-template.md template/docs/plans/0000-template.md

# Pristine payloads (created once by CR-0003; sync must never touch):
#   template/Justfile, template/docs/BACKLOG.md, template/docs/SHORTCUTS.md
echo "synced: AGENTS.md, skills/, specs+plans templates"
