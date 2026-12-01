# Personal settings

The narration settings live outside the repository. `<skill>/scripts/config.py` reads them from `$RIBEIROGAB_CONFIG`, else `${XDG_CONFIG_HOME:-~/.config}/ribeirogab/config.json`, with `<skill>` the folder of this file. Every key is optional.

```json
{
  "voices": {
    "pt": {
      "name": "pt-BR-AntonioNeural",
      "rate": "+10%",
      "respell": { "nginx": "engine x" }
    }
  }
}
```

| Key | Meaning | Default |
| --- | --- | --- |
| `voices.<lang>.name` | The edge-tts voice that `video` narrates with in that language. `<lang>` is a tag such as `pt` or `pt-BR`; the exact tag wins over its prefix. A multilingual voice, such as `en-US-BrianMultilingualNeural`, reads any language. | a built-in voice per language |
| `voices.<lang>.rate` | The speech rate, such as `+10%`. | `+0%` |
| `voices.<lang>.respell` | Words the voice misreads, each with a spelling it reads right. The narration audio uses the respelling; the script and the screen keep the real word. | none |

The variables `RIBEIROGAB_VOICE` and `RIBEIROGAB_RATE` override the file.

```bash
python3 <skill>/scripts/config.py voice <lang>
python3 <skill>/scripts/config.py show
```
