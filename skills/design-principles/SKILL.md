---
name: design-principles
description: The principles by which the owner of this repository decides, kept in `docs/principles.md` or in `docs/principles/*.md`. Read before you choose between ways of doing something, before you discard an idea or a tool, and before you ask the owner any question.
---

# Design principles

The principles answer "which one would the owner choose?". This skill says how to read them, use them and propose one. The content belongs to each repository and never enters this skill.

## 1. Read

The principles are in one of these places, or in both, in the repository you are working in:

- `docs/principles.md`: all of them in one file.
- `docs/principles/*.md`: one file per principle or per subject.

Read everything that exists, in full, before the first choice and before the first question. When both exist, both hold. Principles of the owner that the session's instructions already carry hold together with them.

When neither exists, say so to the owner in one line and decide without citing any principle. Do not create the file or the folder.

## 2. Decide by them

For each choice, and for each question you would ask the owner:

1. Look for the principle that answers it.
2. When one answers, follow the answer, name the principle and go on without asking.
3. When none answers, look at the goals (skill `project-goals`) and then at a test (skill `empirical-research`).
4. Only what is left becomes a question for the owner: once, with your recommendation.

A direct order of the owner outranks a principle. When the order goes against a principle, follow the order and say so in the delivery.

## 3. Show

In your reply to the owner, write two short lists:

- **Decided by the principles:** each choice, with the name of the principle.
- **Only you can answer:** the questions that no principle, no goal and no test answered.

## 4. Propose, never adopt

Only the owner adds, changes or removes a principle, one at a time. The list is short on purpose.

A principle answers many questions. A sentence that answers one question only is a rule, and its place is the documentation of that subject.

When an answer or a correction of the owner shows a new principle, propose it to the owner, at most one per delivery:

1. The sentence, in one line.
2. The case it came from, in the owner's words.
3. Two other decisions of this repository that it would answer, and one that it would still get wrong.
4. The file it would enter.

When `docs/calibration.md` exists, it lists what the owner refused: do not propose it again, and add there what the owner refuses now. Do not write any principles file before the owner's yes to the proposal. An ok or an approval that answers something else is not that yes. Ask whether the principle may enter, and take a plain yes: do not ask for a special phrase. With no answer, repeat the proposal once, in the delivery, and do not propose another one while this one waits. Until the yes, the sentence is not a principle, and no file of the repository records it. The yes already approves the principle. After the yes, write it in a commit of its own, on the branch you are on, without opening another branch and without asking for another word before it holds. Use the form the repository already uses:

- `docs/principles/` exists: a new file in the folder, or the file of the subject.
- Only `docs/principles.md` exists: that file.
- Neither exists: create `docs/principles.md`.
