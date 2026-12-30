# blueprint in Codex

blueprint uses neutral words for tools. Map each one with the table below. If the skill asks for something the table lacks, do the step with the closest tool and say so in one line.

`<skill>` is the folder of the blueprint `SKILL.md`, with links resolved (`realpath`).

| The skill says | In Codex |
| --- | --- |
| Spawn a subagent | `spawn_agent` with the brief, then `wait` for it. The brief's first line is `Read <skill>/worker.md before anything else.` When the tool takes a reasoning effort, pass the level from `<skill>/effort.md`. Otherwise write `Effort: <level>` as the brief's second line. When the session has no subagent tools, run the step yourself, in order, and say so once. |
| A read-only subagent | The brief says "do not edit files". Check `git status` afterward. |
| Spawn several subagents at once | One `spawn_agent` call each, then one `wait` for all of them. |
