---
name: checkpoint
description: Compact the current conversation into a handoff document for another agent to pick up.
argument-hint: "What will the next session be used for? Add --goal-prompt for a /goal prompt."
disable-model-invocation: true
---

Write a handoff document summarising the current conversation so a fresh agent can continue the work. Save to the temporary directory of the user's OS (`$TMPDIR`, else `/tmp`; `%TEMP%` on Windows) - not the current workspace.

Include a "suggested skills" section in the document, naming which skills the next agent should call the Skill tool for.

Do not duplicate content already captured in other artifacts (specs, plans, ADRs, issues, commits, diffs). Reference them by path or URL instead.

Redact any sensitive information, such as API keys, passwords, or personally identifiable information.

If the user passed arguments, treat them as a description of what the next session will focus on and tailor the doc accordingly.

## Resume prompt

Reply with the handoff path, then the prompt that resumes the work in a new session, in one code block ready to paste. The prompt tells the agent to read the handoff first and names the first thing to do.

## With `--goal-prompt`

Reply with the handoff path, then a `/goal` prompt in place of the resume prompt. When this conversation already has a `/goal` prompt, reuse it. Otherwise read `<skill>/../goal-prompt/SKILL.md`, or load the skill `goal-prompt` (`ribeirogab:goal-prompt` in the plugin) when that file is missing, and follow it, with the handoff as its source. When neither is available, reply with the resume prompt instead and name the command that installs it: `npx skills add ribeirogab/agent-skills --skill goal-prompt`. The `/goal` prompt has one line `Handoff: <path> (read it first)`, right after its first line: add it when it is missing.

`<skill>` is the folder of this file, with links resolved (`realpath`).
