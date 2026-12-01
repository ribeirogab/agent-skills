---
name: video
description: Make a video with HyperFrames. Use when the user asks for a video.
---

# Video

Make the video the user asked for with HyperFrames. The form is yours: the number of scenes, the style, the layout, the motion, the length. Ask nothing mid-run. Use no music unless the user asks for it. Put nothing on screen that pulls the eye from the content: no progress bar, timer, slide counter or loading indicator.

`<skill>` is the folder of this file, with links resolved (`realpath`). Save the video's files in a folder named with a short kebab-case slug of the video, inside the temporary directory of the user's OS (`$TMPDIR`, else `/tmp`; `%TEMP%` on Windows) - not the current workspace. When another skill gives you a folder, use that one. `<folder>` below is that folder.

## HyperFrames

Run the CLI as `HYPERFRAMES_NO_TELEMETRY=1 npx --yes hyperframes <command>`. `--help` lists the commands, and `<command> --help` lists the options of each one. Build the project in `<folder>/project`. Render in the foreground:

```bash
HYPERFRAMES_NO_TELEMETRY=1 npx --yes hyperframes render <folder>/project -o <folder>/<name>.mp4 -w 3 --crf 24 --quiet
```

## Narration

Narrate unless the user asked for a silent video or gave the audio. `voice.py` speaks with the voice, rate and respellings that the settings give for the language (`<skill>/config.md`):

1. Write `<folder>/narration.json`: `{"lang": "<the user's language, such as pt-BR>", "segments": [{"id": "<name>", "say": ["<sentence>", "..."]}]}`. A segment is a stretch of the video, such as a scene. `say` holds its sentences in order, one per entry. A segment may carry other keys for the skill that called this one; `voice.py` ignores them.
2. Run `python3 <skill>/scripts/voice.py <folder>`. It writes `project/assets/vo.wav` and `timing.json`, with the start and length of each segment and the time of each sentence inside it.
3. Generate the composition with a script in `<folder>` that reads `timing.json`, so a new narration rebuilds the scenes. Put `assets/vo.wav` in it.

It needs `ffmpeg` and `edge-tts`. When one is missing, name it and stop.

## Reply

Show the video in the chat as `![<title>](<absolute path of the MP4>)`, then its length. Apps that render Markdown media, such as T3 Code, show a player; a terminal shows the path. When the session's rules say how to share a file with the user, follow them.
