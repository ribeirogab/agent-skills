# The sketch video

A narrated, animated video of the page, for a person who watches first and reads after. It is made in HyperFrames and narrated in the user's language, with the voice that [config.md](config.md) gives for it, and no music. Work in `<folder>/video/`.

The page is the only source: the video shows and says nothing the page lacks. When the video needs a screen or a number the page lacks, add it to the page first, then build and check the page again.

## 1. Write the narration

Write `<folder>/video/narration.json`:

```json
{
  "lang": "<the user's language tag, such as en or pt-BR>",
  "segments": [
    { "id": "summary", "section": "section:summary", "say": ["Today, the back office opens a legacy order without its items.", "…"] }
  ]
}
```

One segment per section, each with the section's anchor in `section` and its sentences in `say`, one string per sentence. At most 450 words in all, two to three minutes, in this order, skipping a section the page lacks:

1. **Summary:** today, then after.
2. **How it works:** the real example through each step, in 80 words or more. Carry the example into the later segments.
3. **Screens:** each screen today and after.
4. **Architecture:** one diagram that grows box by box as each box is said.
5. **Data model:** the new or changed tables and columns, and the migration note that matters most.
6. **Delivery:** the steps, each with its check.
7. **Risks:** at most 2, each with its mitigation.
8. **Decided for you:** one sentence with the total, such as "Seven choices were mine, and the page shows how to change each one." Its screen shows the short name of every decision; never read a row or an override aloud.

Write each sentence as the voice reads it, with the spoken spelling of each identifier and date: "legacy order items" for `legacy_order_items`, "December 9" for `12/09`. A word the voice still misreads goes in `respell` in [config.md](config.md).

**Done when** this check prints `PASS`:

```bash
python3 <skill>/scripts/check_sketch.py <folder>/sketch.html --repo <each repository> --narration <folder>/video/narration.json
```

## 2. Voice it

```bash
cd <folder>/video && HYPERFRAMES_NO_TELEMETRY=1 npx --yes hyperframes@0.10.10 init project --example blank --non-interactive --skip-skills
python3 <skill>/scripts/voice.py <folder>/video
```

`voice.py` speaks with the voice, rate and respellings that the settings give for the narration's `lang`, and writes `project/assets/vo.wav` and `timing.json`: the start and length of each segment, and in `cues` the second each sentence starts. It needs `edge-tts` (`pipx install edge-tts`) and `ffmpeg`. When one is missing, name it and stop.

## 3. Build the scenes

Copy the page's screens into `project/assets/`. Then write `<folder>/video/build.py`, one function per segment, each returning its scene. [`scripts/scenes.py`](scripts/scenes.py) holds everything else:

```python
import pathlib
import sys

sys.path.insert(0, "<skill>/scripts")
from scenes import C, Video, heading, scene_file, wire, wire_js

video = Video(pathlib.Path(__file__).parent)


def summary():
    css = "#root .line { position: absolute; left: 120px; font-size: 40px; }"
    body = heading("summary", "Summary") + '<div class="line" id="today" style="top:220px">Today, the order opens without its items.</div>'
    js = f"rise('#today', {video.cue('summary', 0)});"
    return scene_file("summary", css, body, js, video.exit_time("summary"))


video.build([("summary", summary)])
```

- `video.cue(segment, sentence, word)` is the second a word is said: time each element to enter as it is said.
- The animation helpers inside a scene are `inn`, `rise`, `pop`, `grow`, `draw`, `wipe`, `wipeDown`, `out` and `to`. `wire` and `wire_js` draw an arrow that grows.
- `C` holds the page's light palette: `added` green, `changed` orange, `removed` red, `accent` blue.
- Animate the page's content, never a still of it: the diagram grows, the screen moves from today to after, table rows enter, and each number appears as it is said.
- 1920×1080, text at 28px or more, nothing outside the frame.

Run `python3 <folder>/video/build.py`, then `cd <folder>/video/project && HYPERFRAMES_NO_TELEMETRY=1 npx --yes hyperframes@0.10.10 check`.

**Done when** `check` ends with `Check passed`.

## 4. Render and look

Render in the foreground; a render in the background stalls:

```bash
cd <folder>/video/project && HYPERFRAMES_NO_TELEMETRY=1 npx --yes hyperframes@0.10.10 render -o <folder>/video/<slug>.mp4 -w 3 --crf 24
ffmpeg -loglevel error -y -i <folder>/video/<slug>.mp4 -vf "fps=1/8,scale=480:-1,tile=4x6" -frames:v 1 <folder>/video/contact.png
```

Read `contact.png`: every scene has its content on screen, nothing overlaps or is cut. Fix `build.py`, build and render again.

**Done when** the MP4 is under 15 MB and the contact sheet shows every scene clean.
