---
name: goal-prompt
description: Writes the text of a `/goal`, ready to paste, from a link, from the owner's words or from what this conversation left open, after one round of questions with a recommended answer each. Use when the owner asks for a goal prompt or for the text of a `/goal`, and when the skill `handoff` sends you here. Do not use it when the owner pastes or runs a `/goal`, because that is work to do.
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

## 2. Ask one round of questions

Before you write the text, ask the owner once, in one round, and wait for the answer. First look for the answers in what the owner already said, in the source, in the repository and in the principles and the goals of the project.

- Start with one line of what you already understood, so that the owner corrects what is wrong.
- Then, numbered, only the decisions that are still open and that change the text, each with the answer you recommend: how far the goal goes, how to prove the result, what stays untouched. Three questions at most: close the smaller ones yourself and put them in the first line.
- When nothing is open, ask only whether what you understood is right.
- End by saying that an "ok" accepts everything.

Ask in the reply and end the turn. When a `/goal` runs in this conversation, ask with the question tool.

An "ok", or an answer such as "you decide", accepts your recommendations: write the text, and do not start the work. Ask again only when the answer opens a decision that you cannot assume, such as spending money, deleting something that Git does not bring back, or a fact that only the owner has.

Skip the round when you only send again a `/goal` text that this conversation already has, or when the owner asked for no questions.

An approval that is missing is not yours to close: the goal stops right before it, unless the owner gave it.

## 3. What the text says

The text says what must be true at the end, the limits and where to stop. It never says how to work: no steps, and no line about splitting the work, subagents or who checks it. That is for the agent that runs it to decide, unless the owner asked for it in this message.

- Each criterion is true or false, is one that the agent reaches and proves alone inside the limits, and leaves its evidence in the conversation: a command and its result, a link or a commit. What only the owner can do or see goes in the delivery, never in a criterion. Name an account or an AI in a criterion only when the owner asked for it.
- The place where the goal stops is also a state that the agent reaches alone, such as a pull request open with its checks green.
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

when only my step is left, say what is missing and stop: this goal is met.
when I change a decision that a criterion names, my latest message replaces that criterion.

stop at: <where the work stops>
```

In any form:

- Write the text in the language of the conversation, the labels and the words `read it first` included; only the word `Handoff:` stays as it is.
- Do not write `/goal` in the text: the owner adds it when pasting.
- Make it easy to read: a blank line between the parts, and each item on its own line.
- Start each line and each item with a lowercase letter. Names, acronyms, code and the word `Handoff:` keep their own case.
- The Handoff line comes right after the result. Leave it out when there is no handoff file, and leave out every other part that has nothing to say. The two sentences about the owner, which begin with "when", always stay.

## 5. Reply

Reply with the text in one code block, and say in one line outside it that the text is for `/goal`, because the block does not say it.

When you closed a decision that the owner did not see in the round, list it below the block, in one line. When the owner corrects something, send the whole block again.

When a `/goal` already runs in this conversation, the turn comes back after the reply. Ask the owner once, with the question tool, what to do with the new text, and do not write it again.
