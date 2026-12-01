# Effort per role

Every subagent runs on the session's model. Its effort comes from its role, so routine work and checks cost less than the work they check. `harness/` says how each app takes the level.

| Role | Effort |
| --- | --- |
| Reader that grounds facts from files, code, the record or a thread | medium |
| Draft of a plan or a design, one stance each | high |
| Judge of drafts, with a fresh context and a hidden rubric | high |
| Writer of prose the user reads: a blueprint, a narration script | high |
| Mechanical work: scene data from a written script, renames, file moves | low |
| Check: a script run, a frame look, a transcript diff | low |

The levels are `low`, `medium`, `high` and `xhigh`. Raise a role one level, up to `xhigh`, only for a one-way door: a migration, a public API, deleted data. A check always runs at `low`.

Give every subagent paths, not pasted text: the brief, the facts file, the output path. Each one reads only what its role needs.
