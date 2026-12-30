# blueprint in Claude Code

blueprint uses neutral words for tools. Map each one with the table below. If the skill asks for something the table lacks, do the step with the closest tool and say so in one line.

`<skill>` is the folder of the blueprint `SKILL.md`, with links resolved (`realpath`).

| The skill says | In Claude Code |
| --- | --- |
| Spawn a subagent | `Agent` with `subagent_type: "general-purpose"`, no `model`, and `effort` set to the level from `<skill>/effort.md`. The brief's first line is `Read <skill>/worker.md before anything else.` |
| A read-only subagent | `subagent_type: "Explore"`. It keeps `Bash`, so the brief also says "do not edit files". |
| Spawn several subagents at once | One message with one `Agent` call each. |
| Wait for the subagents | Pass `run_in_background: false` when the next step needs the result. Otherwise they notify you when they finish. |
