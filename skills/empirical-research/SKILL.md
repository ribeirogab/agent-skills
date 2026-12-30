---
name: empirical-research
description: Tests a new request or an idea against the owner's principles and goals, with proof. Use when the owner asks for something new, asks whether something is worth doing, and before you claim that something works, does not work or is impossible.
---

# Empirical research

A new request or an idea passes through here before it becomes a claim. The answers come, in this order, from the owner's principles, from the goals, from the repository and from your tests. The owner comes in only for what is left.

A direct order of the owner outranks this skill. When the owner asks for a sample and your questions before you start, do steps 1 to 3 at the size of a sample, show it and stop.

## 1. Read

Read the skills `design-principles` and `project-goals`, and every file they point to that exists: the principles in `docs/principles.md` and in `docs/principles/*.md`, and the goals in `docs/goals.md` and in `docs/goals/*.md`. Read the code and the documentation of the subject of the request.

You are ready when you can say in one sentence what will change for the owner, and which principle and which goal weigh on it, or that none does.

## 2. Answer alone what you can

Write every question you would ask the owner. For each one, in this order:

1. Does a principle answer it? Follow it and note which one.
2. Does a goal answer it? Follow it and note which one.
3. Does a test of a few minutes answer it? Run it and note the result.
4. None of these answers it? It is a question for the owner.

These always stay with the owner: spending money, deleting something that Git does not bring back, starting something beyond the request, and a fact that only the owner has, such as a date, an address or a taste. Never invent such a fact, not even as a recommendation.

## 3. Test before you claim

- Measure today's value of the goals that the request moves, before any option.
- Build the smallest version that works and run it. When there is more than one way, compare the simplest one with the one you prefer, on the same input.
- "It works", "it does not work", "it does not fit" and "it is impossible" need the command you ran and its result. "It should work" is not a result.
- What you did not run is "not tested". Say what is missing to test it.

## 4. Choose

Decide first by the principles, then by the goals, then by what the tests showed. Write the reason in one sentence.

When none of these answers and the choice is yours, say in the delivery that the choice was yours.

The answer is "no" when the best option does not move the measure, makes a goal worse past its limit, or solves a problem that does not show up. Only a test or a count gives a "no", never an opinion.

## 5. Show

In the owner's language, in short and simple sentences, in this order:

1. What you did or propose, in one sentence.
2. **Proven:** each claim with the command and the result, and the goals before and after.
3. **Decided by the principles and the goals:** each choice with the name of the principle or of the goal.
4. **Not tested:** what has no proof.
5. **Only you can answer:** the questions that are left, each with your recommendation.

When the owner's answer shows a new principle, follow "Propose, never adopt" of the skill `design-principles`.
