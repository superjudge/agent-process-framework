#!/usr/bin/env bash
# check-template-sync.sh — fail `verify` if template/ staging copies have
# drifted from what sync-template.sh would regenerate (INV-2, EDGE-1/2/3
# of CR-0003). Compares CONTENT of live-canonical files and DIRECTORY
# LISTINGS (missing/extra skills files are drift).
set -euo pipefail
cd "$(dirname "$0")/.."

fail=0
check() { # live_path template_path
  if ! cmp -s "$1" "$2"; then
    echo "DRIFT: $2 differs from $1 (run: just sync-template)" >&2
    fail=1
  fi
}

check AGENTS.md template/AGENTS.md
check docs/specs/0000-template.md template/docs/specs/0000-template.md
check docs/plans/0000-template.md template/docs/plans/0000-template.md

# Directory listings (EDGE-3: new/deleted skills must be caught)
diff <(cd skills && find . -type f | sort) \
     <(cd template/skills && find . -type f | sort) >/dev/null \
  || { echo "DRIFT: template/skills/ listing differs from skills/ (run: just sync-template)" >&2; fail=1; }

# .agents/skills mirror (antigravity dogfooding): full recursive compare
# — content AND structure must match skills/ exactly.
diff -r skills .agents/skills >/dev/null 2>&1 \
  || { echo "DRIFT: .agents/skills/ differs from skills/ (run: just sync-template)" >&2; fail=1; }

[ "$fail" -eq 0 ] && echo "template sync: OK" || exit 1
