---
name: handoff
description: Passes the work of this conversation to a fresh conversation, with a handoff file that holds the state of the task and the text ready to paste, which is a `/goal` text with `--goal-prompt`, `--goal` or `-g`. Use when the owner's message starts with "handoff", or when the owner asks to pass the work to another conversation or session. The conversation that receives a handoff does not use this skill, it only reads the file and continues.
---

# Handoff

Write a handoff file so that a fresh agent, which did not read this conversation, continues the work. Then reply with the text that the owner pastes in the new conversation.

The work of this conversation stops at the handoff: do not continue the task in this reply, nor when the turn comes back, until the owner tells you to continue here.

When the owner said what the next conversation is for, such as the next stage or another task, write the handoff for that purpose: the request is the new one, and what this conversation finished goes under "Done".

## 1. Where to save

Save `handoff.md` in the folder of temporary files of the task, never inside the repository:

- When the session's rules say where temporary files go, follow those rules.
- Otherwise, use a folder named after the task in the temporary directory of the system (`$TMPDIR`, else `/tmp`; `%TEMP%` on Windows).

When the task already has a handoff, update that file instead of creating another one. Read a `handoff.md` that exists before you write over it: when it belongs to another task or another conversation, use another folder.

## 2. What goes in

Only the state of the task, in this order, in the language of the conversation. Leave out a part that is empty:

1. **Request:** what the owner asked for, in the owner's words, and when it is done, if the request says so.
2. **Done:** each finished part, with its proof: a commit, a pull request, a link or a path.
3. **Left:** what is left, in order. The first line is the first thing to do.
4. **Owner's decisions:** what the owner decided in this conversation that no file holds yet, in the owner's words.
5. **Already tried:** what did not work and why, so the next agent does not repeat it.
6. **Where it is:** the repository, the branch, the worktree, the issue, the folders, and what was left running.
7. **Waits for the owner:** each question that you already asked the owner in this conversation and that has no answer yet, and each approval that is missing. Do not write a new question here.

When this conversation used a skill that the next agent also needs, name the skill.

## 3. What stays out

- What is already in another file: a spec, a plan, an issue, a commit, a diff, the principles and the goals of the project. Give the path or the link.
- A password, a key, a token or personal data.
- The history of the conversation. The next agent needs the state, not the road to it.

## 4. Reply

Reply with the path of the handoff and, in one code block, the text ready to paste in the new conversation. With the goal option, follow section 5. Without it:

- **The work continues as it is, and this conversation has a `/goal` text that is not met yet,** running or only written: reply with that `/goal` text again, with only its result, criteria, limits and stopping place, each criterion as the owner last changed it, and the line `Handoff: <path> (read it first)` right after the result. Use the form in section 4 of the skill `goal-prompt` when it is installed.
- **The owner said what the next conversation is for:** reply with that request, in the owner's words and in the form the owner uses for a request, with the line `Handoff: <path> (read it first)` right below it.
- **Neither:** reply with a resume text, which says to read the handoff first and names the first thing to do.

In every case, with the option or without it:

- Write the text in the language of the conversation, the words `read it first` of the Handoff line included; only the word `Handoff:` stays as it is.
- Say in one line outside the block when the text is for `/goal`, because the block does not say it.
- Outside the block, do not repeat the content of the handoff, except a decision that the skill `goal-prompt` tells you to list.

When a `/goal` runs in this conversation, save the files, then ask the owner, once and with the question tool, whether the work continues here or in the new conversation, and do not return to the task before the answer. If it is the new conversation, send the reply of this section after the answer, with the block in full, and ask the owner to end the goal of this one (`/goal clear` in Claude Code).

## 5. The goal option

The option has more than one spelling, and all of them mean the same: `--goal-prompt`, `-goal-prompt`, `--goal`, `-goal`, `--g` and `-g`. A dash such as `—` counts as the hyphens, because some keyboards join them.

With the option, the text to paste is always a `/goal` text, and the skill `goal-prompt` writes it. Read that skill, which is in `../goal-prompt/SKILL.md` from the folder of this one, or `ribeirogab:goal-prompt` in the plugin, and follow it in full. What comes with the option in the message, before or after it, is its request: a link, the owner's words, or nothing.

The handoff adds to it:

- Ask the round of questions of that skill first. After the answer, save the handoff file, with what the owner decided or accepted under "Owner's decisions", and put its path in the Handoff line of the text.
- When the owner corrects a decision, update the handoff and send the whole block again.
- When a `/goal` runs in this conversation, ask the question of section 4 in the same round, with the question tool.

When the skill `goal-prompt` is not installed, say so in one line with the command that installs it, `npx skills add ribeirogab/agent-skills --skill goal-prompt`, and reply with the text of section 4 for a message without the option.
