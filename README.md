# agent-skills

[Agent Skills](https://agentskills.io) for AI coding agents.

## Skills

- **[design-principles](skills/design-principles/SKILL.md)**: makes the agent decide by the principles of the repository's owner, kept in `docs/principles.md` or `docs/principles/*.md`, before it asks. It proposes a new principle and writes it only after the owner's yes.
- **[project-goals](skills/project-goals/SKILL.md)**: makes the agent measure a request against the goals of the repository, kept in `docs/goals.md` or `docs/goals/*.md`, before it builds and before it says the work is done.
- **[empirical-research](skills/empirical-research/SKILL.md)**: tests a new request or an idea against the principles and the goals, with a command and its result behind every claim.
- **[calibrate](skills/calibrate/SKILL.md)**: finds the principles and the goals of a repository with its owner. It reads the owner's past messages in Claude Code and Codex, tests each candidate, and asks about one at a time. The first run reads the last 30 days, and the next ones bring only what is new.
- **[handoff](skills/handoff/SKILL.md)**: writes a handoff file with the state of the task, so a fresh conversation can pick up the work, and replies with the text to paste there. With `--goal-prompt`, `--goal`, or `-g`, `goal-prompt` writes that text for `/goal`, also for an issue link or an order that you write with the option.
- **[goal-prompt](skills/goal-prompt/SKILL.md)**: writes the text of a `/goal` from an issue link, an order, or what the conversation left open, with the result, the proof, the limits, and where to stop. It asks one round of questions first, each with a recommended answer, and an "ok" accepts them all. Then type `/goal` and paste the text.
- **[video](skills/video/SKILL.md)**: makes a video with [HyperFrames](https://github.com/heygen-com/hyperframes), narrated with `edge-tts`.

`design-principles`, `project-goals`, and `empirical-research` hold only the method: the principles and the goals stay in each repository. A principle is one sentence. A goal is a number, with the command that measures it, its value today and its limit. The three names come from the skills that [Lauren Tan](https://x.com/poteto/status/2137630422595231887) described; the text here is not hers.

## Install

```bash
npx skills add ribeirogab/agent-skills --skill handoff
```

Replace `handoff` with the skill you want. `empirical-research` reads `design-principles` and `project-goals`, so install the three together. `calibrate` writes the files that these skills read, and is optional. `handoff` reads `goal-prompt` for its goal option, so install those two together. `handoff` takes the folder of the `handoff` skill of [Matt Pocock's skills](https://github.com/mattpocock/skills), which it adapts: install only one of the two.

Works with Claude Code, Codex, Cursor, Gemini CLI, GitHub Copilot, and other agents that support Agent Skills.

`calibrate` needs Python 3 and Git. The agent that runs it reads your Claude Code and Codex messages about the repository, so they go to its model provider.

`video` needs Python 3, `ffmpeg`, `edge-tts`, and Node.js for `npx hyperframes`.

### Claude Code plugin

Run this in Claude Code:

```
/plugin install ribeirogab --marketplace ribeirogab/agent-skills
```

The skills then have the `ribeirogab:` prefix, for example `/ribeirogab:handoff`.

## Usage

Your agent uses a skill when your request matches it. To call one by name, type `/handoff` in Claude Code or `$handoff` in Codex.

An agent with many skills installed can miss `design-principles`, `project-goals`, and `empirical-research` on an ordinary request. To make it use them every time, name the three in your agent instructions, such as `AGENTS.md` or `CLAUDE.md`.

The narration voice of `video` comes from `~/.config/ribeirogab/config.json`. See [the settings](skills/video/config.md).

## Versioning

The version of the `ribeirogab` plugin is in [`.claude-plugin/plugin.json`](.claude-plugin/plugin.json). The skills I no longer use are in [`archive/skills`](archive/skills), as the `ribeirogab-archive` plugin, and its version is in its entry in [`.claude-plugin/marketplace.json`](.claude-plugin/marketplace.json). Each is a date, `YYYY.MM.DD-N`, where `N` counts the releases of that day. Every pull request that changes a plugin's skills sets its version to the current date. Claude Code users get an update only when the version changes.

## License

[MIT](LICENSE). [NOTICE](NOTICE) lists the files adapted from other projects and their licenses.
