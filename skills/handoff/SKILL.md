---
name: handoff
description: Passes the work of this conversation to a fresh conversation, with a handoff file that holds the state of the task and the text ready to paste, which is a `/goal` text with `--goal` or `--g`. Use when the owner's message starts with "handoff", or when the owner asks to pass the work to another conversation or session. The conversation that receives a handoff does not use this skill, it only reads the file and continues.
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
5. **Closed by the agent:** each decision that you closed yourself for a `/goal` text (section 5), which the owner can still correct.
6. **Already tried:** what did not work and why, so the next agent does not repeat it.
7. **Where it is:** the repository, the branch, the worktree, the issue, the folders, and what was left running.
8. **Waits for the owner:** each question with no answer yet that you did not close, and each approval that is missing.

When this conversation used a skill that the next agent also needs, name the skill.

## 3. What stays out

- What is already in another file: a spec, a plan, an issue, a commit, a diff, the principles and the goals of the project. Give the path or the link.
- A password, a key, a token or personal data.
- The history of the conversation. The next agent needs the state, not the road to it.

## 4. Reply

Reply with the path of the handoff and, in one code block, the text ready to paste in the new conversation. With `--goal` or `--g`, follow section 5. Without them:

- **The work continues as it is, and this conversation has a `/goal` text that is not met yet,** running or only written: reply with that `/goal` text again, with only its result, criteria, limits and stopping place, in the form of section 5. When the owner changed a criterion later, the text carries the new criterion.
- **The owner said what the next conversation is for:** reply with that request, in the owner's words and in the form the owner uses for a request, with the line `Handoff: <path> (read it first)` right below it.
- **Neither:** reply with a resume text, which says to read the handoff first and names the first thing to do.

In every case, with the option or without it:

- Write the text in the language of the conversation, the words `read it first` of the Handoff line included; only the word `Handoff:` stays as it is.
- Say in one line outside the block when the text is for `/goal`, because the block does not say it.
- Outside the block, do not repeat the content of the handoff, except the list of decisions of section 5.

When a `/goal` runs in this conversation, the turn comes back after the reply. Ask the owner, once and with the question tool, whether the work continues here or in the new conversation, and do not return to the task before the answer. If it is the new conversation, ask the owner to end the goal of this one (`/goal clear` in Claude Code).

## 5. With `--goal` or `--g`

With `--goal` or `--g` in the message (`—goal` and `—g` too, because some keyboards join the two hyphens), the text to paste is always a `/goal` text: the result that an agent pursues, turn after turn, until it is proven.

What comes with the option says what the goal is for: a link, or the owner's words. With nothing else, or with words that only say where to stop, a `/goal` text of this conversation that is not met yet goes again, by the first case of section 4. When there is none, the goal is for what this conversation left open.

1. **Read the source in full.** For a link: the body, the comments, the parts it is divided in, and the pull requests linked to it. Find in the repository the real commands that prove the result.
2. **Close the open decisions yourself,** by what the owner already said, by the principles and the goals of the project, and by what you would recommend. Ask before you write the text only what you cannot assume: spending money, deleting something that Git does not bring back, or a fact that only the owner has. Ask everything at once, each question with your recommendation. An approval that is missing is not yours to close: the goal stops right before it, unless the owner gave it in this message.
3. **Write the text** in the form that the session's rules give for a `/goal`. When they give none, use this one, with at most 150 words:

   ```text
   <the result, in one sentence>

   Handoff: <path> (read it first)
   source: <link, when there is one>

   done when:
   - <one to three states, each with the evidence that proves it, such as a command and its result>

   limits:
   - <what the agent would cross without being told, when there is something>

   when only my step is left, ask me once with the question tool and end the turn.
   when I change a decision that a criterion names, my latest message replaces that criterion.

   stop at: <where the work stops>
   ```

   In any form:
   - Do not write `/goal` in the text: the owner adds it when pasting.
   - Make it easy to read: a blank line between the parts, and each item on its own line.
   - Start each line and each item with a lowercase letter. Names, acronyms, code and the word `Handoff:` keep their own case.
   - The Handoff line comes right after the result.

   The text says what must be true at the end, the limits and where to stop. It never says how to work: no steps, and no line about splitting the work, subagents or who checks it. That is for the agent that runs it to decide, unless the owner asked for it in this message. When the owner said where to stop, such as merged or in production, that is where the goal stops, even when the form says another place.
4. **Below the block, list the decisions you closed yourself,** one line each, so that the owner corrects what is wrong. When the owner corrects one, update the handoff and send the whole block again.
