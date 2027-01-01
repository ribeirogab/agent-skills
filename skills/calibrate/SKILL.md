---
name: calibrate
description: Finds the principles and the goals of a repository together with its owner, from the owner's past messages and the repository's files. It tests each candidate, asks the owner about one at a time, and writes only what gets a yes. Use only when the owner calls it by name, or asks to find or define the principles or the goals of a project. When the owner already states a principle or a goal to add, use `design-principles` or `project-goals` instead.
---

# Calibrate

Find how the owner of this repository decides, and write it down with the owner: principles in `docs/principles.md`, goals in `docs/goals.md`.

- **Principle:** one sentence that answers "which one would the owner choose?" in many decisions. A sentence that answers one question only is a rule, and it is not a candidate.
- **Goal:** a number that you measure alone, with its command, its value today and its limit.

Read the skills `design-principles` and `project-goals` first, when they are installed. While this skill runs, its limits, its list of refusals and its commits hold in place of theirs.

`<skill>` is the folder of this file. `<work>` is the folder `calibrate` inside the folder that `git rev-parse --git-common-dir` prints. It is not a temporary folder: it keeps the state between runs, for every worktree, and Git never commits it. Nothing enters the files of the repository before the owner's answer.

## 1. Read what already has an answer

- `docs/principles.md`, `docs/principles/*.md`, `docs/goals.md`, `docs/goals/*.md` and `docs/calibration.md`, the ones that exist, here and in the default branch of the remote after a fetch. `docs/calibration.md` lists what the owner refused.
- The principles that the session's instructions carry.
- `<work>/decisions.md` and `<work>/candidates.md`, from earlier runs.

Do not propose again what entered or was refused, not even in other words.

When `<work>/candidates.md` has a candidate with no answer, go to step 5 with it and do not test it again.

## 2. Read the past

```bash
python3 <skill>/scripts/owner_messages.py
```

The script reads the conversations of Claude Code and Codex about this repository on this computer, since the last run, or the last 30 days in the first one. A big history takes some minutes: give the command a timeout of 10 minutes. When it lists folders that it matched only by name, leave out the messages with the mark of a folder that is another project.

1. Read `<work>/index.md` in full. For each message where the owner chose, refused, corrected or complained, read what came before it with `--show 12,45`.
2. Leave out what is not a decision of the owner: a long text that an agent wrote and the owner only pasted, such as a `/goal`, and the answers to this skill. A proposal that the owner refused in a conversation counts as refused.
3. In the first run, read also the instructions of the repository (`AGENTS.md`, `CLAUDE.md`), its decision records, its `README.md`, and its tests and scripts that measure something.
4. Add each new decision to `<work>/decisions.md`, in groups by what they are about: the date, the options at that moment, what the agent recommended, and what the owner picked, in the owner's words. Never write a password, a token, a phone number or a private detail of a person.
5. Run the script again with `--done`. It moves the date of the last run and deletes the copies of the messages.

In a later run, when there is no new decision and no group waits, reply in one line that there is nothing new, change no file and stop. A group waits when it has two decisions or more and no result written in it.

When this is the first run and no group has two decisions, ask first, together in one use of the question tool: up to 4 short questions about choices that this project will meet, taken from its files, each one with its options and the one you recommend. Write the answers in `<work>/decisions.md` as they arrive. Each answer is enough for a group.

## 3. Write the exam, then the candidates

First the exam. Set half of each waiting group aside, with the decisions where the owner went against the agent first. Write each one in `<work>/exam.md` as a neutral question with the options of that moment, with no answer and no hint of it, and the answers in `<work>/answers.md`.

Then the candidates, from the other half only:

- **Principles, at most 5:** one for each group. Prefer the sentence that would have avoided a correction.
- **Goals, at most 3:** what the owner found slow, heavy, expensive or broken, and what the project cannot lose. Use a command that already exists. Run it three times, note the values, and leave no file of the run in the repository. Suggest a limit, outside that variation, and say where it comes from. When no command measures it, the candidate is the measure to build, and you build it only when the owner orders.

A candidate always comes from a decision of the owner, never only from your reading of the code. The groups that do not fit in these limits wait for the next run.

## 4. Test the principles

A goal does not take the exam: its test is the command.

Give `<work>/exam.md` to fresh agents that did not see this conversation, with one paragraph about the project and the principles it already has. Tell them to use only that text and to pick one option for each question. The agents must carry no memory and no instructions of the owner, because those can hold the answers: in Claude Code, use the agent type `Explore`, or `claude -p --safe-mode` in an empty folder, with `--tools ""` for the exam. Ask one of them first what instructions it carries, and change the kind of agent when it names any of the owner's. Run 3 agents without a new sentence and 3 with each sentence, in parallel. A decision is right when 2 of the 3 pick what the owner picked. When a verdict depends on one decision, run 3 more on each side before you follow it.

For each sentence, follow the first line that fits:

1. **It loses a decision:** make it narrower and test once more. If it still loses, drop it.
2. **It wins a decision:** it is a candidate.
3. **The exam has no decision about its subject:** give a fresh agent a small task that invites the same mistake, with and without the sentence. It is a candidate, with that result.
4. **The agents were already right without it:** it is a candidate when it comes from an answer of the first run. When the owner corrected an agent about this two times or more in the past, real work can mislead more than an exam: do the small task of line 3, and it is a candidate only when the sentence changes the result. If not, drop it.
5. **The agents were wrong with and without it:** try one other wording. If nothing changes, drop it.

Never answer the exam yourself. When the harness has no subagents, start fresh sessions by its command line. When that is not possible either, the candidate says "not tested".

Write the candidates in `<work>/candidates.md`, principles first, each with everything that step 5 shows. In `<work>/decisions.md`, write the result of each dropped group and its number of corrections: it waits again only when the owner corrects an agent about it once more. When everything was dropped, say so in the reply, and stop.

## 5. Ask about one at a time

Ask with the question tool of the harness (`AskUserQuestion` in Claude Code), one candidate in each question. When there is no such tool, ask in the reply and end the turn. The owner may see only the question, so put everything in it, short, in the language of the conversation:

1. Its position, such as "1 of 4", and the sentence. For a goal: what is measured, the command, today's value and the limit.
2. The case it comes from, with the date and the owner's words.
3. For a principle: two other decisions it answers, and one it would still get wrong.
4. For a principle: how many decisions the agents got right with the sentence and without it, and how many times the owner had to correct this in the past. Say when the wording changed after the exam, and when something was not tested.
5. The file it would enter. When the documents of the repository are in another language, the sentence as it will be written.

Give three options: yes, no, and change it, with another wording that you suggest and whether it was tested. Put first the one you recommend, and mark it as recommended.

- When the owner writes another wording, that wording is the yes.
- A question or a doubt is not an answer: reply, and ask about the same candidate again.
- "Later" leaves the candidate in `<work>/candidates.md`.

Do not ask about the next one before the answer to this one.

## 6. Save each answer as it arrives

Each answer goes in a commit of its own, in the language of the documents of the repository. Follow the rules of the repository for branches and pull requests. When it has none, commit on the branch you are on.

- **Yes to a principle:** write it in the form the repository already uses, `docs/principles/` or `docs/principles.md`. When it has none, create `docs/principles.md`. The sentence is the heading. Below it, in at most five lines, where it stops and the case with its date.
- **Yes to a goal:** the same with `docs/goals/` or `docs/goals.md`, as a line of a table: part, what is measured, today with its date, limit, command.
- **No:** a line in `docs/calibration.md`, under the heading "Refused": the date, the sentence or the goal, and the owner's reason when there is one. Do not ask for a reason. Create the file when it does not exist, and say at its top that nothing in it is a principle or a goal.

Then take the candidate out of `<work>/candidates.md` and write the result in its group in `<work>/decisions.md`.

In a public repository, tell the cases without names of people, clients or accounts.

## 7. Finish

Reply in short sentences: what entered and in which file, what the owner refused, what the test dropped, what was not tested, and how many groups wait for another run. Say where the commits are, and that another computer sees them only after a push.
