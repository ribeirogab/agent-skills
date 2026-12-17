---
name: sketch
description: Sketches a change before the code as a short page, with a narrated video on --video. Use when asked for a sketch.
argument-hint: "Issue link or text, or nothing for the change discussed here. --video adds the narrated video."
---

# Sketch

A **sketch** is the short plan of a change: what it does, how it works, the files and tables it touches, and the choices you made for the user. A person reads it in five minutes and answers with an ok or an override. It is not the full plan of the delivery: say where the work goes and what will likely change, and leave the rest to whoever builds it.

Take what the conversation settled and decide the rest yourself; the user overrides what they disagree with. Implement nothing.

`<skill>` below is the folder of this file, with links resolved (`realpath`). Work in a folder of its own, outside any repository: `sketch-<slug>/` inside the temporary directory of the user's OS (`$TMPDIR`, else `/tmp`; `%TEMP%` on Windows), with `<slug>` a short kebab-case name of the change, unless the user or the session's rules name another place. `<folder>` below is that folder.

The output is `<folder>/sketch.html`. The video comes only with `--video`, or when the user asks for it later about a page that already exists: then go straight to step 6.

## 1. Read the source and the code

The source is the conversation, an issue or a short request. For an issue, read its body, every comment and the linked pull requests, with the tools your session has.

1. List each decision the user stated, with their words.
2. Trace the code the change touches yourself: entry points, modules, routes, jobs, the schema source and the tests.
3. Settle each unknown with a probe: a command, a file, a read-only query, or a throwaway file in `<folder>`. Never write to a database, and never prototype in the repository.

**Done when** each decision maps to the code it changes, and each path you will show exists on disk or is new.

## 2. Collect the evidence

- **Screens.** When the change alters what a person sees, capture each screen today and after. Run `npm install --prefix <folder> playwright-core` and launch Chromium with `executablePath` set to the output of `HYPERFRAMES_NO_TELEMETRY=1 npx --yes hyperframes browser path`. Capture from the running app, a staging URL or the design prototype. When no after exists yet, build a throwaway HTML mock in `<folder>` and capture it; its label says it is a mock-up, in the user's language. Save the files as `<folder>/screens/<name>-<state>.png`.
- **Numbers.** When the change touches records that exist today, or moves money or volume, measure it with read-only queries on the real data your session reaches, on the day you write. Keep each query with its result. When no data is reachable, write the query and say the number is unknown.

**Done when** each screen the change alters has a today and an after image, and each number has its query.

## 3. Decide the open choices

Decide each choice the conversation left open: a probe first, then the repository's convention, then the smallest change. Each one becomes a row of Decided for you, with its reason and the short phrase the user sends to choose the other way.

**Done when** every choice is either the user's, with their words, or yours, with its reason and its override.

## 4. Write the page

Read [SECTIONS.md](SECTIONS.md), then write the content of `<folder>/sketch.html` by it.

## 5. Build and check

```bash
python3 <skill>/page/build.py <folder>/sketch.html --lang <the user's language tag> --agent-label "<'decided by the agent' in the user's language>"
python3 <skill>/scripts/check_sketch.py <folder>/sketch.html --repo <each repository the change touches>
```

`page/build.py`, the skill's page kit, wraps the content into the page in place: side menu, diagrams, change markers, and a light or dark theme with a toggle in the top bar. [config.md](config.md) says how to pick another theme. `check_sketch.py` checks the rules of SECTIONS.md. Fix each `FAIL` line, then build and check again. When your session has a browser, open the page and see that every diagram draws.

**Done when** the check prints `PASS`.

## 6. Make the video

Only with `--video`, or when the user asks for the video of this page. Read [VIDEO.md](VIDEO.md) and follow it.

## 7. Reply

Reply in the user's language with these parts and nothing more:

1. The video, only when step 6 ran: `![<title>](<absolute path of the MP4>)`. Apps that render Markdown media, such as T3 Code, show a player; a terminal shows the path.
2. The page, as one list item: `- <link>: <"read the sketch" in the user's language>`. When the session's rules say how to share a page, follow them; otherwise give the absolute path of `sketch.html`.
3. Only when a probe contradicted the conversation or the issue: one list item per finding, three at most, each one line with the real number or name.
4. One line: how many decisions Decided for you holds, and that sending a row's Override phrase changes it.

When the user sends an override, update the page, build and check again, and reply the same way. Remake the video only when it exists. Implementation starts only on the user's explicit order, or when the workflow that sent you here says so.
