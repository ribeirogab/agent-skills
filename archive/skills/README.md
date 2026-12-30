# Archived skills

These are skills I no longer use. They are not maintained. They stay here so that installs made with `npx skills` keep working and updating. In Claude Code they left the `ribeirogab` plugin: install `ribeirogab-archive`, below, to keep them.

- **[goal-prompt](goal-prompt/SKILL.md)**: asks a few questions about an issue or a conversation, then writes a `/goal` prompt with done criteria you can check.
- **[checkpoint](checkpoint/SKILL.md)**: writes a handoff document so a fresh session can pick up the work, and replies with a resume prompt. With `--goal-prompt`, it replies with a `/goal` prompt instead. [`handoff`](../../skills/handoff/SKILL.md) replaces it.
- **[blueprint](blueprint/SKILL.md)**: plans a change end to end, what will be done and how, as an HTML page and a narrated video. It implements nothing.
- **[sketch](sketch/SKILL.md)**: sketches a change before the code as a short HTML page you read in five minutes, with the choices it made for you and how to override each one. `--video` adds a narrated video. It implements nothing.
- **[show-design](show-design/SKILL.md)**: turns a planned change into an HTML design doc with diagrams, the file tree, and the data model. You review it with inline comments before you write the spec.
- **[how-it-works](how-it-works/SKILL.md)**: builds an HTML walkthrough of a feature, a user flow, or a whole product, screen by screen, from real screenshots.
- **[delivery-coordinator](delivery-coordinator/SKILL.md)**: makes the agent the coordinator of a delivery split into stages. It shows you the plan, and after your ok it runs one worker per stage, relays their questions, and asks for your ok before each production deploy.

## Install

`npx skills add ribeirogab/agent-skills --skill goal-prompt` still installs one, and `npx skills update` still updates it. `checkpoint --goal-prompt` reads `goal-prompt`, and `blueprint` reads [`video`](../../skills/video/SKILL.md) for its video, so install those pairs together.

In Claude Code they are a separate plugin, with the `ribeirogab-archive:` prefix:

```
/plugin install ribeirogab-archive --marketplace ribeirogab/agent-skills
```

The video of `blueprint` comes from the `video` skill of the `ribeirogab` plugin, so install both plugins.

`checkpoint` and `blueprint` start only when you call them by name.

`blueprint`, `sketch`, `show-design`, and `how-it-works` need Python 3. `sketch --video` and the video of `blueprint` also need `ffmpeg`, `edge-tts`, and Node.js for `npx hyperframes`. The narration voice and the page theme of `sketch` come from `~/.config/ribeirogab/config.json`; see [the settings](sketch/config.md).

## Archive a skill

Move its folder from `skills/` to `archive/skills/`, set both plugin versions to the current date, and move its line from the main [README](../../README.md) to the list above.
