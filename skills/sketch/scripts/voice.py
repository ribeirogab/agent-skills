import concurrent.futures
import hashlib
import json
import pathlib
import re
import shutil
import subprocess
import sys
import wave

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import config

RATE_HZ = 48000
LEAD = 0.5
GAP = 0.3
TAIL = 0.9


def tts_command():
    found = shutil.which("edge-tts") or next((str(path) for path in [pathlib.Path("~/.local/bin/edge-tts").expanduser()] if path.exists()), None)
    if not found:
        sys.exit("edge-tts is missing. Install it with: pipx install edge-tts")
    return found


def respelled(text, respell):
    for word, spoken in respell.items():
        text = re.sub(rf"(?<!\w){re.escape(word)}(?!\w)", spoken, text, flags=re.IGNORECASE)
    return text


def synth(tts, voice, cache, text):
    spoken = respelled(text, voice["respell"])
    key = hashlib.sha1(f"{voice['name']}{voice['rate']}{spoken}".encode()).hexdigest()[:16]
    wav = cache / f"{key}.wav"
    if wav.exists():
        return wav
    mp3 = cache / f"{key}.mp3"
    for _ in range(4):
        subprocess.run([tts, "--voice", voice["name"], f"--rate={voice['rate']}", "--text", spoken, "--write-media", str(mp3)], capture_output=True)
        if mp3.exists() and mp3.stat().st_size > 2000:
            break
    else:
        sys.exit(f"edge-tts failed for: {spoken}")
    trim = "silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse"
    subprocess.run(["ffmpeg", "-nostdin", "-loglevel", "error", "-y", "-i", str(mp3), "-af", trim, "-ac", "1", "-ar", str(RATE_HZ), "-c:a", "pcm_s16le", str(wav)], check=True)
    return wav


def pcm_of(path):
    with wave.open(str(path)) as handle:
        return handle.readframes(handle.getnframes())


def main():
    if len(sys.argv) != 2:
        sys.exit("usage: voice.py <video folder with narration.json>")
    folder = pathlib.Path(sys.argv[1]).resolve()
    story = json.loads((folder / "narration.json").read_text())
    voice = config.voice(story.get("lang", "en"))
    cache = folder / "cache"
    assets = folder / "project" / "assets"
    cache.mkdir(exist_ok=True)
    assets.mkdir(parents=True, exist_ok=True)
    tts = tts_command()
    lines = list(dict.fromkeys(line for segment in story["segments"] for line in segment["say"]))
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        wavs = dict(zip(lines, pool.map(lambda text: synth(tts, voice, cache, text), lines)))
    pcm = bytearray()

    def silence(seconds):
        pcm.extend(b"\x00\x00" * int(round(seconds * RATE_HZ)))

    def now():
        return len(pcm) / 2 / RATE_HZ

    timeline = []
    silence(LEAD)
    for index, segment in enumerate(story["segments"]):
        start = 0.0 if index == 0 else now()
        cues = []
        for line_index, text in enumerate(segment["say"]):
            if line_index:
                silence(GAP)
            cues.append(round(now() - start, 3))
            pcm.extend(pcm_of(wavs[text]))
        silence(TAIL)
        timeline.append({"id": segment["id"], "start": round(start, 3), "duration": round(now() - start, 3), "cues": cues})
    raw = cache / "vo_raw.wav"
    with wave.open(str(raw), "wb") as handle:
        handle.setnchannels(1)
        handle.setsampwidth(2)
        handle.setframerate(RATE_HZ)
        handle.writeframes(bytes(pcm))
    subprocess.run(["ffmpeg", "-nostdin", "-loglevel", "error", "-y", "-i", str(raw), "-af", "loudnorm=I=-17:TP=-1.5:LRA=11", "-ar", str(RATE_HZ), "-ac", "1", str(assets / "vo.wav")], check=True)
    (folder / "timing.json").write_text(json.dumps({"total": round(now(), 3), "voice": voice["name"], "rate": voice["rate"], "segments": timeline}, indent=1))
    words = sum(len(text.split()) for text in lines)
    print(f"voice {voice['name']} {voice['rate']}: {len(timeline)} segments, {now():.1f} s, {words} words")


if __name__ == "__main__":
    main()
