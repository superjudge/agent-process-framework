#!/usr/bin/env bash
# check-template-sync.sh — fail `verify` if template/ staging copies have
# drifted from what sync-template.sh would regenerate (CR-0003 INV-2,
# EDGE-1/2/3; CR-0004 INV-1). Compares CONTENT and STRUCTURE recursively.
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

# template/skills/: full recursive compare — content AND structure
# (CR-0003 EDGE-2/3, CR-0004 INV-1).
diff -r skills template/skills >/dev/null 2>&1 \
  || { echo "DRIFT: template/skills/ differs from skills/ (run: just sync-template)" >&2; fail=1; }

# .agents/skills mirror (antigravity dogfooding): full recursive compare
# — content AND structure must match skills/ exactly.
diff -r skills .agents/skills >/dev/null 2>&1 \
  || { echo "DRIFT: .agents/skills/ differs from skills/ (run: just sync-template)" >&2; fail=1; }

[ "$fail" -eq 0 ] && echo "template sync: OK" || exit 1
