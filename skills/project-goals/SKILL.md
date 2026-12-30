---
name: project-goals
description: The goals of this repository, kept in `docs/goals.md` or in `docs/goals/*.md`, the numbers that say whether the project and each part of it are good enough. Read before you build a request, to find or write its measure, and before you say that something is done, got better or got worse.
---

# Project goals

The goals answer "is it good enough yet?". A goal is a number that you measure alone, before and after a change. This skill says how to read the goals and how to measure. The content belongs to each repository and never enters this skill.

## 1. Read

The goals are in one of these places, or in both, in the repository you are working in:

- `docs/goals.md`: all of them in one file.
- `docs/goals/*.md`: one file per part of the project.

Read everything that exists, in full, before you build and before you ask the owner how much something may cost, weigh or take. When both exist, both hold.

When neither exists, say so to the owner in one line. Do not create the file or the folder.

## 2. Measure before

For each goal that the request can move, run the command the goal gives and note today's value. The value written in the file can be old: the value the command shows is the one that counts.

## 3. The measure of a request

1. When the request says when it is done, that is its measure. Turn each part that can become a number or a check into a command that runs.
2. When it does not, write the check before you build: what is measured, with which command, today's value, and the value that means it worked.
3. When only the eye can judge, say so, and show the before and the after all the same.

## 4. Measure after

No goal may get worse past its limit because of a request. Run the same commands after the change and show both values, before and after.

When the request does not fit a goal, stop before you build and show the owner the numbers. Do not change the goal to make it fit.

When the part has no measure, say so and show the result. Build a new measure only when the owner orders it.

## 5. Who changes the goals

Only the owner adds, changes or removes a goal. Propose one in the delivery, with the command, today's value and the file it would enter. When `docs/calibration.md` exists, it lists what the owner refused: do not propose it again, and add there what the owner refuses now. Do not write any goals file before the owner's yes to the proposal. After the yes, write it in the form the repository already uses:

- `docs/goals/` exists: the file of the part, or a new file in the folder.
- Only `docs/goals.md` exists: that file.
- Neither exists: create `docs/goals.md`.

When a request changes the value of a part, update today's value of that goal in the same change.
