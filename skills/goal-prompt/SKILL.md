---
name: goal-prompt
description: Writes the text of a `/goal`, ready to paste, from a link, from the owner's words or from what this conversation left open, with the result, the proof, the limits and where to stop. Use when the owner asks for a goal prompt or for the text of a `/goal`, and when the skill `handoff` sends you here. Do not use it when the owner pastes or runs a `/goal`, because that is work to do.
---

# Goal prompt

Write the text of a `/goal`: the result that an agent pursues, turn after turn, until it is proven. The text goes to a fresh agent or to this conversation, and the owner pastes it.

Only write the text. Do not start the work that it describes, until the owner tells you to.

## 1. Find the source

What comes with the request says what the goal is for:

- **A link:** the issue, the pull request or the document.
- **The owner's words:** the order, or the part of the conversation or of the link that the words name.
- **Nothing else, or only where to stop:** when this conversation has a `/goal` text that is not met yet, running or only written, send that one again in the form of section 4, with only its result, criteria, limits and stopping place. When the owner changed a criterion later, the text carries the new one. When there is none, the goal is for what this conversation left open. When nothing is open either, ask the owner what the goal is for.

Read the source in full. For a link: the body, the comments, the parts it is divided in, and the pull requests linked to it. Find in the repository the real commands that prove the result.

## 2. Close the open decisions yourself

Close them by what the owner already said, by the principles and the goals of the project, and by what you would recommend.

Ask before you write the text only what you cannot assume: spending money, deleting something that Git does not bring back, or a fact that only the owner has. Ask everything at once, each question with your recommendation.

An approval that is missing is not yours to close: the goal stops right before it, unless the owner gave it in this message.

## 3. What the text says

The text says what must be true at the end, the limits and where to stop. It never says how to work: no steps, and no line about splitting the work, subagents or who checks it. That is for the agent that runs it to decide, unless the owner asked for it in this message.

- Each criterion is true or false, can be reached inside the limits, and leaves its evidence in the conversation: a command and its result, a link or a commit.
- The text stands alone. A long run loses the older part of the conversation, so write the facts that the agent needs, or point to a file or a link, never to "step 2 above".
- When the owner said where to stop, such as merged or in production, that is where the goal stops, even when the form says another place.

## 4. The form

Write the text in the form that the session's rules give for a `/goal`. When they give none, use this one, with at most 150 words:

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

- Write the text in the language of the conversation, the labels and the words `read it first` included; only the word `Handoff:` stays as it is.
- Do not write `/goal` in the text: the owner adds it when pasting.
- Make it easy to read: a blank line between the parts, and each item on its own line.
- Start each line and each item with a lowercase letter. Names, acronyms, code and the word `Handoff:` keep their own case.
- The Handoff line comes right after the result. Leave it out when there is no handoff file, and leave out every other part that has nothing to say.

## 5. Reply

Reply with the text in one code block, and say in one line outside it that the text is for `/goal`, because the block does not say it.

Below the block, list the decisions you closed yourself, one line each, so that the owner corrects what is wrong. When the owner corrects one, send the whole block again.

When a `/goal` already runs in this conversation, the turn comes back after the reply. Ask the owner once, with the question tool, what to do with the new text, and do not write it again.
