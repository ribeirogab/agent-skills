import json
import os
import pathlib
import sys

DEFAULT_VOICES = {
    "en": "en-US-AndrewNeural",
    "pt": "pt-BR-AntonioNeural",
    "es": "es-ES-AlvaroNeural",
    "fr": "fr-FR-HenriNeural",
    "de": "de-DE-ConradNeural",
    "it": "it-IT-DiegoNeural",
}


def config_path():
    explicit = os.environ.get("RIBEIROGAB_CONFIG")
    if explicit:
        return pathlib.Path(explicit).expanduser()
    base = os.environ.get("XDG_CONFIG_HOME") or "~/.config"
    return pathlib.Path(base).expanduser() / "ribeirogab" / "config.json"


def load():
    path = config_path()
    if not path.exists():
        return {}
    return json.loads(path.read_text())


def voice(lang):
    voices = load().get("voices", {})
    prefix = lang.split("-")[0].lower()
    entry = voices.get(lang) or voices.get(prefix) or {}
    name = os.environ.get("RIBEIROGAB_VOICE") or entry.get("name") or DEFAULT_VOICES.get(prefix, DEFAULT_VOICES["en"])
    rate = os.environ.get("RIBEIROGAB_RATE") or entry.get("rate") or "+0%"
    return {"lang": lang, "name": name, "rate": rate, "respell": entry.get("respell", {})}


def main():
    if len(sys.argv) < 2 or sys.argv[1] not in {"voice", "show"}:
        sys.exit("usage: config.py voice <lang> | show")
    command = sys.argv[1]
    if command == "voice":
        print(json.dumps(voice(sys.argv[2]), ensure_ascii=False))
    else:
        print(json.dumps({"path": str(config_path()), "config": load()}, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
