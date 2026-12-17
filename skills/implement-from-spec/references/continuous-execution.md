# Continuous Execution Mode (Opt-In SDD-Lite)

Load this reference **ONLY** when the user explicitly opts into continuous or
unattended multi-slice execution (for example:
`"run all slices straight through"`). The default for `implement-from-spec` remains interactive per-slice
checkpoints.

## 1. Compaction-safe progress ledger

Conversation memory does not survive compaction. Track progress in a
git-ignored scratch ledger inside the repository (never committed):

- Ledger path: `.popperpowers/ledger/<NNNN>-progress.md`
- Line 1 identity: `# Popperpowers ledger — CR-NNNN: <cr path>`
- Record after each slice: `Slice <N>: complete (<commit7>, just verify green)`
- Record any mid-slice Rulings (also mirrored into the CR's `## Amendments`
  section per `rules/AGENTS.md`) and any deferred Part 2 `Minor` items.
- **After compaction or session resume:** trust the ledger file and `git log`
  over memory; never re-run slices already marked complete in the ledger.

## 2. Optional fresh per-slice subagents

When slices are cleanly decoupled (e.g. via `templates/plan-template.md`'s
`Consumes`/`Produces` blocks), you may dispatch a fresh implementer (`self`)
per slice and a fresh critic (`research`) per review using
[antigravity-tools.md](antigravity-tools.md):

- Keep dispatches focused: pass the CR path, slice text, `Consumes`/`Produces`
  contracts, and relevant Rulings — never accumulated session history.
- Keep your own coordinator context clean: have workers verify via
  `just verify`, update the CR's `## Verification` traceability rows in the same
  slice, and return concise status + commit SHA + any Rulings.

## 3. Rulings, not stalls (exact pause triggers)

Do not pause between slices for routine `"should I continue?"` check-ins.
Pause and escalate to the user **ONLY** when any of these four triggers hits:

1. One of `rules/AGENTS.md`'s **4 Stop conditions** (irreversible/destructive
   op, security-sensitive action, out-of-worktree side effect, or spec so
   broken every path is a guess).
2. **`systematic-debugging` 3-failed-fixes breaker (`INV-4`)** — 3 fix attempts
   failed on the same bug; stop before fix #4 to question architecture.
3. **`spec-review` Round 3 breaker (`INV-5`)** — blocking findings remain
   unresolved after Round 3's scoped re-review.
4. **Judgment/scope review dispute (`CR-0002 EDGE-5`)** — a Part 2 `Important`
   or scope trade-off where implementer and reviewer disagree and user
   arbitration is required.

All other ambiguities are settled against the CR and recorded as dated Rulings in
both the CR's `## Amendments` section and the progress ledger.

## 4. Exhaustive final summary & pre-cleanup deletion

When all slices pass `spec-review` and fresh `just verify`, and `Status` flips
to `implemented`:

1. Present exhaustive **`Rulings I made`** (all dated Rulings in order, with
   cost-if-wrong) and **`Deferred minors`** lists in your final summary so none
   are lost when the scratch ledger disappears.
2. Delete **ONLY** this CR's finished `.popperpowers/ledger/<NNNN>-progress.md`
   file (and prune `.popperpowers/ledger/` / `.popperpowers/` if empty)
   **immediately before** invoking `finish-work` cleanup so the finished
   ledger never blocks `git worktree remove`. Leave any sibling CR ledgers
   untouched.
