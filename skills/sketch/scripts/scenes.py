import json
import pathlib

WIDTH = 1920
HEIGHT = 1080
GAP = 0.3
TAIL = 0.9
END_HOLD = 1.8
EXIT_LEAD = 0.4
GSAP_URL = "https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"

C = {
    "bg": "#f6f6f4",
    "surface": "#ffffff",
    "text": "#1b1b1d",
    "muted": "#6b6b72",
    "border": "#e3e2dd",
    "accent": "#2d5bd7",
    "accent_soft": "#e7edfc",
    "added": "#1f7a35",
    "added_soft": "#e3f2e6",
    "changed": "#a35505",
    "changed_soft": "#fbeedd",
    "removed": "#c02626",
    "removed_soft": "#fbe4e4",
}

SHARED_CSS = """
#root { position: absolute; inset: 0; background: #f6f6f4; color: #1b1b1d; font-family: Inter, sans-serif; overflow: hidden; }
#root .stage { position: absolute; inset: 0; }
#root .h { position: absolute; left: 120px; top: 64px; font-size: 46px; font-weight: 700; letter-spacing: -0.02em; white-space: nowrap; }
#root .h span { display: inline-block; margin-right: 14px; }
#root .abs { position: absolute; }
#root .mono { font-family: 'JetBrains Mono', monospace; }
#root .card { position: absolute; background: #ffffff; border: 2px solid #e3e2dd; border-radius: 16px; box-shadow: 0 1px 2px rgb(0 0 0 / 0.06), 0 10px 28px rgb(0 0 0 / 0.10); }
#root .node { position: absolute; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; border-radius: 14px; border: 3px solid #e3e2dd; background: #ffffff; font-size: 30px; font-weight: 600; line-height: 1.25; }
#root .node small { display: block; font-size: 28px; font-weight: 500; margin-top: 6px; }
#root .added { border-color: #1f7a35; background: #e3f2e6; color: #1f7a35; }
#root .changed { border-color: #a35505; background: #fbeedd; color: #a35505; }
#root .removed { border-color: #c02626; background: #fbe4e4; color: #c02626; }
#root .neutral { border-color: #c9c8c2; background: #ffffff; color: #1b1b1d; }
#root .tag { position: absolute; padding: 6px 16px; border-radius: 8px; font-size: 28px; font-weight: 600; white-space: nowrap; }
#root .label { position: absolute; font-size: 28px; color: #6b6b72; white-space: nowrap; }
#root .muted { color: #6b6b72; }
#root svg.wires { position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; overflow: visible; }
#root svg.wires path.wire { fill: none; stroke-width: 4; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 1; stroke-dashoffset: 1; }
"""

JS_HELPERS = """
const tl = gsap.timeline({ paused: true });
function inn(s, t, d, st) { tl.fromTo(s, { opacity: 0, filter: 'blur(8px)' }, { opacity: 1, filter: 'blur(0px)', duration: d || 0.35, ease: 'power3.out', stagger: st || 0 }, t); }
function rise(s, t, d, st) { tl.fromTo(s, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: d || 0.5, ease: 'expo.out', stagger: st || 0 }, t); }
function pop(s, t) { tl.fromTo(s, { opacity: 0, scale: 0.82, filter: 'blur(6px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.5, ease: 'back.out(1.7)' }, t); }
function grow(s, t, d) { tl.fromTo(s, { opacity: 0, scaleX: 0.6, scaleY: 0.6 }, { opacity: 1, scaleX: 1, scaleY: 1, duration: d || 0.55, ease: 'expo.out' }, t); }
function draw(s, t, d) { tl.fromTo(s, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: d || 0.6, ease: 'power2.inOut' }, t); }
function wipe(s, t, d) { tl.fromTo(s, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: d || 0.5, ease: 'power2.inOut' }, t); }
function wipeDown(s, t, d) { tl.fromTo(s, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: d || 0.6, ease: 'power2.inOut' }, t); }
function out(s, t, d) { tl.to(s, { opacity: 0, filter: 'blur(8px)', duration: d || 0.25, ease: 'power2.in' }, t); }
function to(s, t, v) { tl.to(s, Object.assign({ duration: 0.4, ease: 'power2.inOut' }, v), t); }
"""


def heading(prefix, text):
    words = "".join(f"<span>{word}</span>" for word in text.split())
    return f'<div class="h" id="{prefix}-h">{words}</div>'


def wire(wire_id, points, color, head=True):
    d = "M " + " L ".join(f"{x} {y}" for x, y in points)
    svg = f'<path id="{wire_id}" class="wire" pathLength="1" d="{d}" stroke="{color}"/>'
    if head:
        (x1, y1), (x2, y2) = points[-2], points[-1]
        if x2 > x1:
            tri = f"{x2},{y2} {x2-18},{y2-11} {x2-18},{y2+11}"
        elif x2 < x1:
            tri = f"{x2},{y2} {x2+18},{y2-11} {x2+18},{y2+11}"
        elif y2 > y1:
            tri = f"{x2},{y2} {x2-11},{y2-18} {x2+11},{y2-18}"
        else:
            tri = f"{x2},{y2} {x2-11},{y2+18} {x2+11},{y2+18}"
        svg += f'<polygon id="{wire_id}-head" points="{tri}" fill="{color}"/>'
    return svg


def wire_js(wire_id, t, d=0.6, head=True):
    js = f"draw('#{wire_id}', {t}, {d});"
    if head:
        js += f"inn('#{wire_id}-head', {round(t + d - 0.12, 3)}, 0.15);"
    return js


def scene_file(scene_id, css, body, js, exit_at=None, prefix=None):
    prefix = prefix or scene_id
    exit_js = f"out('#{scene_id}-stage', {exit_at}, 0.3);" if exit_at is not None else ""
    return f"""<template>
<style>{SHARED_CSS}{css}</style>
<div id="root" data-composition-id="{scene_id}" data-width="{WIDTH}" data-height="{HEIGHT}">
<div class="stage" id="{scene_id}-stage">
{body}
</div>
</div>
<script>
{JS_HELPERS}
inn('#{prefix}-h span', 0.05, 0.3, 0.07);
{js}
{exit_js}
window.__timelines["{scene_id}"] = tl;
</script>
</template>
"""


class Video:
    def __init__(self, folder):
        self.folder = pathlib.Path(folder).resolve()
        self.project = self.folder / "project"
        self.timing = json.loads((self.folder / "timing.json").read_text())
        narration = json.loads((self.folder / "narration.json").read_text())
        self.lang = narration.get("lang", "en")
        self.segments = {segment["id"]: segment for segment in self.timing["segments"]}
        self.sentences = {segment["id"]: segment["say"] for segment in narration["segments"]}

    def cue(self, segment_id, index, word=None):
        segment = self.segments[segment_id]
        cues = segment["cues"]
        start = cues[index]
        if index + 1 < len(cues):
            length = cues[index + 1] - start - GAP
        else:
            length = segment["duration"] - TAIL - start
        if word is None:
            return round(start, 3)
        text = self.sentences[segment_id][index]
        position = text.find(word)
        if position < 0:
            raise SystemExit(f"'{word}' not found in {segment_id}[{index}]: {text}")
        return round(start + length * position / len(text), 3)

    def exit_time(self, segment_id):
        return round(self.segments[segment_id]["duration"] - EXIT_LEAD, 3)

    def index(self, scene_ids, total):
        hosts = []
        for scene_id in scene_ids:
            segment = self.segments[scene_id]
            duration = segment["duration"] + (END_HOLD if scene_id == scene_ids[-1] else 0)
            hosts.append(
                f'<div id="{scene_id}" class="clip" data-composition-id="{scene_id}" data-composition-src="compositions/{scene_id}.html" '
                f'data-start="{segment["start"]}" data-duration="{round(duration, 3)}" data-track-index="1" data-track-kind="graphics" '
                f'data-width="{WIDTH}" data-height="{HEIGHT}"></div>'
            )
        host_html = "\n      ".join(hosts)
        return f"""<!doctype html>
<html lang="{self.lang}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width={WIDTH}, height={HEIGHT}" />
    <script src="{GSAP_URL}"></script>
    <style>
      * {{ margin: 0; padding: 0; box-sizing: border-box; }}
      html, body {{ margin: 0; width: {WIDTH}px; height: {HEIGHT}px; overflow: hidden; background: {C["bg"]}; }}
      #root {{ width: 100%; height: 100%; background: {C["bg"]}; font-family: Inter, sans-serif; }}
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="{total}" data-width="{WIDTH}" data-height="{HEIGHT}">
      {host_html}
      <audio id="vo" class="clip" src="assets/vo.wav" data-start="0" data-duration="{self.timing['total']}" data-track-index="2" data-volume="1"></audio>
    </div>
    <script>
      const tl = gsap.timeline({{ paused: true }});
      window.__timelines["main"] = tl;
    </script>
  </body>
</html>
"""

    def build(self, scenes):
        compositions = self.project / "compositions"
        compositions.mkdir(parents=True, exist_ok=True)
        for scene_id, render in scenes:
            (compositions / f"{scene_id}.html").write_text(render())
        total = round(self.timing["total"] + END_HOLD, 3)
        (self.project / "index.html").write_text(self.index([scene_id for scene_id, _ in scenes], total))
        print(f"built {len(scenes)} scenes, {total} s")
