---
name: blueprint
description: Plan a change end to end, what will be done and how, as a page and a narrated video.
argument-hint: "Issue link or text, or nothing for the change discussed here. --no-video for no video."
disable-model-invocation: true
---

# Blueprint

Turn a change into a blueprint that says what will be done and how. The user validates it, and an agent builds from it. Do NOT interview the user. Take what the conversation settled and decide the rest yourself. Implement nothing.

The source is the conversation, an issue link or a short request. For an issue, read its body, every comment, the sub-issues and the linked pull requests.

`<skill>` is the folder of this file, with links resolved (`realpath`), and `<skill>/harness/` maps the tool names to this app. Save everything in a folder named with a short kebab-case slug of the change, inside the temporary directory of the user's OS (`$TMPDIR`, else `/tmp`; `%TEMP%` on Windows) - not the current workspace. `<folder>` below is that folder.

The output is `blueprint.html`, one page for the user and for the agents that build from it, and a narrated video that explains what will be done. `--no-video` skips the video.

## 1. Collect the decisions

Write `<folder>/brief.md` with:

- the change, in the user's words;
- each decision and constraint the user stated, with their words;
- the repositories the change touches;
- the defaults in the repository's `AGENTS.md`, `CLAUDE.md`, `docs/` and `GLOSSARY.md`, and in the ADRs of the area. A default there counts as a decision.

**Ready when:** `brief.md` lists every decision the user made, with their words.

## 2. Read the code

List every system the change touches: entry points, modules, routes, jobs, queues, external services and the schema source.

- When the change stays in one area, read it yourself.
- Otherwise, spawn two read-only subagents in parallel at the reader effort of `<skill>/effort.md`. Give each one the path of `brief.md`. The first explains how the code works today, for a senior engineer new to it, with file and line pointers, and writes `<folder>/facts-how.md`. The second reads the commits, pull requests and issues behind the code and explains why it works this way. It quotes the authors, marks its inferences and writes `<folder>/facts-why.md`. Read both files.

Settle each unknown with a probe: a command, a file, a schema query or a throwaway prototype in `<folder>`. Never prototype in the repository.

Collect the evidence the page shows, in `<folder>`:

- **Screens.** When the change alters what a person sees or reads, such as a screen, an email, a message or an error, capture each one today and after, at the size people use it. Run `npm install --prefix <folder> playwright-core` and launch Chromium with `executablePath` set to the output of `HYPERFRAMES_NO_TELEMETRY=1 npx --yes hyperframes browser path`. Capture from the running app, a staging URL or the design prototype. Take the after from the prototype when it has that state. Otherwise replace the changed texts and elements in the page at capture time, or build a throwaway HTML mock in `<folder>`, and label that after as a mock-up. Outline the changed parts in the after. Write the capture as `<folder>/screens/capture.mjs`, so it reruns when the plan changes. When no screen can be reached, write the texts of today and after as a table.
- **Numbers.** When the change moves money or volume, changes how many records, people or requests meet a behavior, or touches records that exist today, measure it with read-only queries on the real data the session can reach, on the day you write. Measure the total of a recent period, the breakdown by what drives it, such as product and period, how many records come out better, worse or the same, the records in flight, and the gap to any number the conversation accepted. Keep each query with its result. Never write to the data. When the session reaches no data, write the queries and list the numbers under Unproven.

**Ready when:** each decision maps to the code it changes, each path you will show exists on disk or is new, each screen the change alters has a today and an after image, and each number has its query.

## 3. Pick the design

Read `<skill>/principles.md`. Sketch two designs of the types, signatures, module boundaries and data model, and pick one by the principles the change triggers.

When the change has several valid designs, such as two data models, or cannot be undone, such as a migration, a public API or deleted data, run an arena in place of the two sketches:

1. Write `<folder>/rubric.md` with 3 to 6 criteria that a good design for this change meets. Take them from the principles the change triggers where they fit. The drafts never read it.
2. Spawn 2 or 3 drafts in parallel at the draft effort. Give each one the paths of `brief.md`, the facts files, `<skill>/principles.md` and `<skill>/sections.md`, its own stance and its own output path `<folder>/drafts/<n>.html`. A stance is a principle from the index, such as Subtract Before You Add or Outcome-Oriented Execution, or a priority, such as the safest rollout. Each draft ends with the designs it rejected and why.
3. Spawn one read-only judge at the judge effort, with the paths of the drafts and `rubric.md`. It scores each draft on each criterion and names the best one.
4. Read every draft and score it against the rubric yourself. Compare your scores with the judge's. Take as the base the draft that a maintainer can extend most easily. Copy into it, by hand, the one or two best parts of the other drafts. When the drafts agree, say so and copy nothing. When they disagree on the basic design, the brief was too loose. Tighten it and run the drafts once more.

Decide each choice the conversation left open. Use a probe first, then the existing convention, then the smallest change. Record each one for "Decided for you" with its reason, the principle that decided it when one did, and the words the user types to override it.

**Ready when:** one design is picked, and each decision is either the user's, with their words, or yours, with its reason and override.

## 4. Write `blueprint.html`

Write the content of `<folder>/blueprint.html` by `<skill>/sections.md`. Apply the rules of `<skill>/unslop.md` to the prose.

## 5. Build the page and check it

```bash
python3 <skill>/scripts/build_page.py <folder>/blueprint.html --lang <the user's language tag> --agent-label "<'decided by the agent' in the user's language>"
python3 <skill>/scripts/check_blueprint.py <folder>/blueprint.html --repo <each repository the change touches>
```

`build_page.py` wraps the content into the page, in place. The page is in the user's language and has a table of contents, the diagrams, the change markers, a highlighted "Decided for you" and a light and a dark theme. `check_blueprint.py` checks that the Summary and Changes sections exist, that "Decided for you" has an Override column, that each `file:` path exists or is marked `data-change="added"`, and that each image exists next to the page and has an alt text. Fix each failure, then build and check again. When the session has a browser, open the page and check that every diagram draws.

## 6. Make the video

Skip this step when the user passed `--no-video`. Otherwise read `<skill>/../video/SKILL.md`, or load the `video` skill when that file is missing, and follow it, with `<folder>/video` as the folder and the user, as an engineer, as the audience. The user watches the video first and opens the page after it. The video explains what will be done, simply and directly: after it, the user knows what the change does and how it works, and opens the page for the details. When the file is missing and no `video` skill is installed, print `Skipped: the video. video is not installed.` and go on to the reply.

- Keep the narration at 1000 words or fewer in all, about six minutes. Say each point once, in plain words.
- Open with Summary: what happens today and what happens after.
- Always narrate How it works, in 120 words or more. Walk its worked example from real data through each step, with the real values of each rule. Carry that example into the later sections.
- Narrate Architecture when the page has it, as one diagram that gains parts scene by scene. Say what each part does in the change.
- Narrate Screens, Numbers, Data model, Contracts, Edge cases and Risks when the page has them. Show each screen today and after, with the changed part marked. Put each number you say on screen. Say each risk with its mitigation.
- Close with Decided for you: one screen with the short name of every decision and the agent label, and one sentence that says how many decisions there are and that the page has their overrides. Never read a row or an override aloud.
- Narrate no other section: Changes, Delivery, Out of scope and Extra context for agents stay on the page. Show nothing the page lacks. When the video needs a screen or a number the page does not have, add it to the page first.
- Give each segment of `narration.json` a `section` key with the anchor of the section it narrates, such as `"section": "section:screens"`.

Before `voice.py`, run the check of step 5 with `--narration <folder>/video/narration.json`. It fails when the narration passes 1000 words, does not open with Summary, does not close with Decided for you, gives How it works fewer than 120 words, skips Architecture when the page has it, narrates a section that stays on the page or that the page lacks, takes more than one sentence on Decided for you, or reads an override. Fix each failure and run it again.

## 7. Reply

The user watches the video, then opens the page, and reads little else. Reply with these parts, in the user's language, and nothing more:

1. The video, shown in the chat: `![<title of the change>](<absolute path of the MP4>)`. Apps that render Markdown media, such as T3 Code, show a player; a terminal shows the path. With `--no-video`, skip it.
2. The page, as one list item: `- <link>: <"read the page" in the user's language>`.
3. Only when a probe contradicted the conversation or the issue: one list item per finding, three at most, each one line of 15 words or fewer with the real number or name, such as `- 117 orders a day, not 50: the backfill takes 6 to 7 nights`.
4. One line: how many decisions Decided for you holds, and that sending a row's Override phrase changes it.

Leave out the rest: no recap of the page, no list of the decisions, no list of files. When the session's rules say how to share a page or what else a reply must say, follow them. When the user replies with an override, update `blueprint.html`, build the page again, make the video again and reply the same way. Start implementation only on the user's explicit order.
