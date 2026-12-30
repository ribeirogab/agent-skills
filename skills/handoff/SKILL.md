---
name: handoff
description: Passes the work of this conversation to a fresh conversation, with a handoff file that holds the state of the task and the text ready to paste. Use when the owner's message starts with "handoff", or when the owner asks to pass the work to another conversation or session. The conversation that receives a handoff does not use this skill, it only reads the file and continues.
---

# Handoff

Write a handoff file so that a fresh agent, which did not read this conversation, continues the work. Then reply with the text that the owner pastes in the new conversation.

The work of this conversation stops at the handoff: do not continue the task in this reply, nor when the turn comes back, until the owner tells you to continue here.

When the owner said what the next conversation is for, such as the next stage or another task, write the handoff for that purpose: the request is the new one, and what this conversation finished goes under "Done".

## 1. Where to save

Save `handoff.md` in the folder of temporary files of the task, never inside the repository:

- When the session's rules say where temporary files go, follow those rules.
- Otherwise, use a folder named after the task in the temporary directory of the system (`$TMPDIR`, else `/tmp`; `%TEMP%` on Windows).

When the task already has a handoff, update that file instead of creating another one.

## 2. What goes in

Only the state of the task, in this order, in the language of the conversation. Leave out a part that is empty:

1. **Request:** what the owner asked for, in the owner's words, and when it is done, if the request says so.
2. **Done:** each finished part, with its proof: a commit, a pull request, a link or a path.
3. **Left:** what is left, in order. The first line is the first thing to do.
4. **Owner's decisions:** what the owner decided in this conversation that no file holds yet, in the owner's words.
5. **Already tried:** what did not work and why, so the next agent does not repeat it.
6. **Where it is:** the repository, the branch, the worktree, the issue, the folders, and what was left running.
7. **Waits for the owner:** each question with no answer yet and each approval that is missing.

When this conversation used a skill that the next agent also needs, name the skill.

## 3. What stays out

- What is already in another file: a spec, a plan, an issue, a commit, a diff, the principles and the goals of the project. Give the path or the link.
- A password, a key, a token or personal data.
- The history of the conversation. The next agent needs the state, not the road to it.

## 4. Reply

Reply with the path of the handoff and, in one code block, the text ready to paste in the new conversation:

- **The work continues as it is, and this conversation has a `/goal` text that is not met yet,** running or only written: reply with the same text, starting with `/goal `, with the line `Handoff: <path> (read it first)` right below its first line. When the owner changed a criterion later, the text carries the new criterion.
- **The owner said what the next conversation is for:** reply with that request, in the owner's words and in the form the owner uses for a request, with the line `Handoff: <path> (read it first)` right below it.
- **Neither:** reply with a resume text, which says to read the handoff first and names the first thing to do.

Write the text in the language of the conversation, the words `read it first` of the Handoff line included; only the word `Handoff:` stays as it is. Outside the block, do not repeat the content of the handoff.

When a `/goal` runs in this conversation, the turn comes back after the reply. Ask the owner, once and with the question tool, whether the work continues here or in the new conversation, and do not return to the task before the answer. If it is the new conversation, ask the owner to end the goal of this one (`/goal clear` in Claude Code).
