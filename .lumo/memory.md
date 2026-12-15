# Memory

Notes Lumo Code keeps across sessions. Edit freely.

- agent-template repo: generator model (just new NAME HOST → claude|opencode shim), verify gate = just verify, spec lifecycle draft→approved→implemented with amendment-CRs, no TDD, specs as enumerated invariant/edge-case lists. Scaffold committed 2821300.
- agent-template: hosts = claude|opencode|antigravity; antigravity needs no rules shim (reads AGENTS.md) but skills copied to .agents/skills/; SHORTCUTS.md = dated not-now ledger with revisit triggers; plans/0000-template.md for multi-slice CRs; CR folded over ADR concept (decision records as CR subtype).
- agent-template: docs/ holds specs+plans+SHORTCUTS.md (AGENTS.md/Justfile/skills stay at root); ADR numbers global across CRs in each CR's "Architectural decisions" section; 4 skills total (brainstorm-spec, implement-from-spec, spec-review, retrospective); test stage = lychee linkcheck if installed; CI workflow was DENIED by user — do not add .github/workflows without asking again.
- agent-template: CI verify workflow (.github/workflows/verify.yml, actions/checkout + setup-just + just verify) approved by user after earlier mistaken deny; docs/BACKLOG.md added for uncommitted ideas (graduates into CRs; distinct from SHORTCUTS.md debt ledger); also removed stale adapters/ dir from README layout.
- agent-template: lumo host added — Lumo Code has no AGENTS.md-style rules injection; generator emits skills/project-process/SKILL.md bridging to AGENTS.md; Lumo reads skills/ directly and memory at .lumo/memory.md (gitignored).
- agent-template lumo host is now two-layer: skills/project-process pointer skill + .lomo local plugin (user_prompt hook injecting AGENTS.md pointer, needs lumo trust); adapter templates live in adapters/lumo/ in this repo; hook JSON tested end-to-end.
- agent-template lumo host is two-layer: skills/project-process pointer skill + .lumo local plugin (user_prompt hook injecting AGENTS.md pointer, needs lumo trust); adapter templates live in adapters/lumo/ in this repo; hook JSON tested end-to-end.
- agent-template git isolation: universal baseline = never commit to main, branches cr/NNNN-* or chore/*; Isolation mode declared in AGENTS.md (single|worktree), set by generator 3rd arg, worktree convention ../<repo>-wt-NNNN one per CR, verify inside worktree, merge-order rule; committed 1a1815a.
