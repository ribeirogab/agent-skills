# agent-skills

[Agent Skills](https://agentskills.io) for AI coding agents.

## Skills

- **[goal-prompt](skills/goal-prompt/SKILL.md)**: asks a few questions about an issue or a conversation, then writes a `/goal` prompt with done criteria you can check.
- **[checkpoint](skills/checkpoint/SKILL.md)**: writes a handoff document so a fresh session can pick up the work, and replies with a resume prompt. With `--goal-prompt`, it replies with a `/goal` prompt instead.
- **[blueprint](skills/blueprint/SKILL.md)**: plans a change end to end, what will be done and how, as an HTML page and a narrated video. It implements nothing.
- **[sketch](skills/sketch/SKILL.md)**: sketches a change before the code as a short HTML page you read in five minutes, with the choices it made for you and how to override each one. `--video` adds a narrated video. It implements nothing.
- **[video](skills/video/SKILL.md)**: makes a video with [HyperFrames](https://github.com/heygen-com/hyperframes), narrated with `edge-tts`.

## Install

```bash
npx skills add ribeirogab/agent-skills --skill goal-prompt
```

Replace `goal-prompt` with the skill you want. `checkpoint --goal-prompt` reads `goal-prompt`, and `blueprint` reads `video` for its video, so install those pairs together.

Works with Claude Code, Codex, Cursor, Gemini CLI, GitHub Copilot, and other agents that support Agent Skills.

`blueprint`, `sketch`, and `video` need Python 3. `video` and `sketch --video` also need `ffmpeg`, `edge-tts`, and Node.js for `npx hyperframes`.

### Claude Code plugin

Run this in Claude Code:

```
/plugin install ribeirogab --marketplace ribeirogab/agent-skills
```

The skills then have the `ribeirogab:` prefix, for example `/ribeirogab:goal-prompt`.

## Usage

Your agent uses a skill when your request matches it. To call one by name, type `/goal-prompt` in Claude Code or `$goal-prompt` in Codex. `checkpoint` and `blueprint` start only when you call them by name.

The narration voice of `video` and `sketch` comes from `~/.config/ribeirogab/config.json`, and so does the page theme of `sketch`. See [the settings](skills/sketch/config.md).

## My workflow

This is how I use these skills, together with [Matt Pocock's skills](https://github.com/mattpocock/skills):

1. `/grill-with-docs`: answer questions until the plan is clear.
2. `/to-spec` and `/to-tickets`: turn the plan into an issue and sub-issues.
3. `/goal-prompt <issue>`: write the goal, then run it with `/goal`.

## Archived skills

These skills are no longer maintained. They stay in [`archive/skills`](archive/skills) so that existing installs keep working and updating.

- **[show-design](archive/skills/show-design/SKILL.md)**: turns a planned change into an HTML design doc with diagrams, the file tree, and the data model. You review it with inline comments before you write the spec.
- **[how-it-works](archive/skills/how-it-works/SKILL.md)**: builds an HTML walkthrough of a feature, a user flow, or a whole product, screen by screen, from real screenshots.
- **[delivery-coordinator](archive/skills/delivery-coordinator/SKILL.md)**: makes the agent the coordinator of a delivery split into stages. It shows you the plan, and after your ok it runs one worker per stage, relays their questions, and asks for your ok before each production deploy.

`npx skills add ribeirogab/agent-skills --skill show-design` still installs one, and `npx skills update` still updates it. In Claude Code they are a separate plugin, with the `ribeirogab-archive:` prefix:

```
/plugin install ribeirogab-archive --marketplace ribeirogab/agent-skills
```

`show-design` and `how-it-works` need Python 3.

To archive a skill, move its folder from `skills/` to `archive/skills/`, set both plugin versions to the current date, and move its line to this list.

## Versioning

The version of the `ribeirogab` plugin is in [`.claude-plugin/plugin.json`](.claude-plugin/plugin.json), and the version of `ribeirogab-archive` is in its entry in [`.claude-plugin/marketplace.json`](.claude-plugin/marketplace.json). Each is a date, `YYYY.MM.DD-N`, where `N` counts the releases of that day. Every pull request that changes a plugin's skills sets its version to the current date. Claude Code users get an update only when the version changes.

## License

[MIT](LICENSE). [NOTICE](NOTICE) lists the files adapted from other projects and their licenses.
