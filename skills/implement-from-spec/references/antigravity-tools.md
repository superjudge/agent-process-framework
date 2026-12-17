# Antigravity Tool Mapping

Skills speak in generic actions ("run in a fresh read-only critic context",
"dispatch a worker", "track steps"). On Antigravity, map those actions to these
tools:

| Skill action                                           | Antigravity tool                                                     |
| ------------------------------------------------------ | -------------------------------------------------------------------- |
| Fresh read-only critic (`falsify-spec`, `spec-review`) | `invoke_subagent` with `TypeName: "research"`                        |
| Fresh write-capable subagent (slice implementer)       | `invoke_subagent` with `TypeName: "self"`                            |
| Continue an existing subagent                          | `send_message` with its `conversationId`                             |
| Live checklist / slice progress tracking               | `update_steps` (never `manage_task`, which controls background jobs) |
| Multiple choice design clarification                   | `ask_question`                                                       |
| Read / edit / write / shell                            | `read_file`, `edit_file`, `write_file`, `run_command`                |

## Notes

- **Read-only critics stay read-only.** Use `TypeName: "research"` for
  `falsify-spec` and `spec-review` so authoring blind spots stay isolated and no
  files can be edited accidentally.
- **Do not confuse `manage_task` with checklists.** `manage_task` lists, reads,
  or kills background `run_command` tasks; use `update_steps` for visible step
  checklists.
- **Hand off large diffs by reference.** Pass file paths, git ranges
  (`git diff main..HEAD`), and the CR path rather than pasting huge logs into
  subagent prompts.
