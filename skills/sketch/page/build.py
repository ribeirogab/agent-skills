import argparse
import datetime
import html
import json
import pathlib
import re
import sys

KIT = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(KIT.parent / "scripts"))
import config

MAIN_OPEN = '<main class="design" id="design">'
MAIN_CLOSE = '</main>\n<header class="topbar sd-ui">'
THEMES = KIT / "themes"
DEFAULT_THEME = "warm"
APPEARANCES = ("dark", "light")
TOKENS = {
    "--bg": ("canvas",),
    "--surface": ("surface",),
    "--surface-2": ("secondary", "surfaceRaised"),
    "--text": ("text",),
    "--muted": ("textMuted", "mutedForeground"),
    "--border": ("border",),
    "--accent": ("accent",),
    "--on-accent": ("accentForeground",),
    "--bar": ("chrome",),
    "--bar-border": ("toolbarBorder", "border"),
    "--removed": ("error",),
    "--removed-soft": ("errorSurface",),
    "--changed": ("warning",),
    "--changed-soft": ("warningSurface",),
}
DERIVED = {
    "--accent-soft": "color-mix(in oklab, var(--accent) 18%, var(--bg))",
    "--faint": "color-mix(in oklab, var(--muted) 65%, var(--bg))",
}

PAGE = """<!doctype html>
<html lang="{lang}"{theme_only}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="description" content="{title}. The content is the main element; the styles and scripts around it only render the page.">
<title>{title}</title>
<style>body{{visibility:hidden}}</style>
<script>
{theme_js}
</script>
</head>
<body data-slug="{slug}" data-build="{build}" data-agent-label="{agent_label}">
{main_open}
{content}
{main_close}
<span class="meta">{meta}</span>
<span class="actions">{links}</span>
</header>
<nav class="toc" id="toc" aria-label="Contents"></nav>
<style>
{css}
</style>
<style id="theme">
{theme_css}
</style>
<script type="module">
{js}
</script>
</body>
</html>
"""


def content_of(text):
    if text.lstrip().lower().startswith("<!doctype html>"):
        start = text.index(MAIN_OPEN, text.index("<body")) + len(MAIN_OPEN)
        return text[start:text.rindex(MAIN_CLOSE)].strip()
    fragment = text.strip()
    if fragment.startswith(MAIN_OPEN):
        return fragment[len(MAIN_OPEN):fragment.rindex("</main>")].strip()
    return fragment


def title_of(content):
    found = re.search(r"<h1[^>]*>(.*?)</h1>", content, re.DOTALL)
    return html.unescape(re.sub(r"<[^>]+>", "", found.group(1))).strip() if found else "Page"


def topbar_meta(parts):
    slug, *rest = [html.escape(part) for part in parts]
    return f'<span class="slug">{slug}</span>' + "".join(f'<span class="dot">·</span>{part}' for part in rest)


def topbar_links(links):
    return "".join(
        f'<a class="bar-button" href="{html.escape(url)}" target="_blank" rel="noopener">{html.escape(label)}</a>'
        for label, url in links
    )


def chosen_theme(flag):
    return flag or config.load().get("page", {}).get("theme") or DEFAULT_THEME


def theme_file(name):
    named = THEMES / f"{name}.json"
    if named.is_file():
        return named
    path = pathlib.Path(name).expanduser()
    if path.is_file():
        return path
    known = ", ".join(sorted(theme.stem for theme in THEMES.glob("*.json")))
    raise SystemExit(f"no theme {name!r}: use one of {known}, or the path of a theme JSON file")


def palettes(theme):
    found = {theme["appearance"]: theme["colors"]}
    for appearance, colors in theme.get("variants", {}).items():
        found.setdefault(appearance, colors)
    return found


def declarations(colors):
    picked = {token: next((colors[key] for key in keys if key in colors), None) for token, keys in TOKENS.items()}
    lines = [f"  {token}: {value};" for token, value in picked.items() if value]
    lines += [f"  {token}: {value};" for token, value in DERIVED.items()]
    return "\n".join(lines)


def appearances(theme):
    return {appearance: colors for appearance, colors in palettes(theme).items() if appearance in APPEARANCES}


def theme_css(theme):
    return "\n".join(
        f':root[data-theme="{appearance}"] {{\n{declarations(colors)}\n  color-scheme: {appearance};\n}}'
        for appearance, colors in appearances(theme).items()
    )


def theme_only(theme):
    found = list(appearances(theme))
    return f' data-theme-only="{found[0]}"' if len(found) == 1 else ""


def arguments():
    parser = argparse.ArgumentParser(description="Wrap a page's content into the sketch page kit, in place.")
    parser.add_argument("page", type=pathlib.Path)
    parser.add_argument("--lang", default="en")
    parser.add_argument("--agent-label", default="decided by the agent")
    parser.add_argument("--meta", action="append", help="One item of the top bar; the first one leads. Default: the folder's name and the build time.")
    parser.add_argument("--link", action="append", nargs=2, metavar=("LABEL", "URL"), default=[], help="A link in the top bar.")
    parser.add_argument("--theme", help="A theme of page/themes, or the path of a theme JSON file. Default: page.theme in the settings of config.md, then warm.")
    return parser.parse_args()


def main():
    options = arguments()
    target = options.page.resolve()
    content = content_of(target.read_text())
    now = datetime.datetime.now(datetime.timezone.utc)
    meta = options.meta or [target.parent.name, now.astimezone().strftime("%Y-%m-%d %H:%M")]
    theme = json.loads(theme_file(chosen_theme(options.theme)).read_text())
    page = PAGE.format(
        lang=html.escape(options.lang),
        theme_only=theme_only(theme),
        theme_css=theme_css(theme),
        title=html.escape(title_of(content)),
        slug=html.escape(meta[0]),
        build=now.strftime("%Y%m%dT%H%M%S%fZ"),
        agent_label=html.escape(options.agent_label),
        main_open=MAIN_OPEN,
        main_close=MAIN_CLOSE,
        content=content,
        meta=topbar_meta(meta),
        links=topbar_links(options.link),
        theme_js=(KIT / "theme.js").read_text().strip(),
        css=(KIT / "page.css").read_text().strip(),
        js=(KIT / "page.js").read_text().strip(),
    )
    target.write_text(page)
    print(f"built {target}")


if __name__ == "__main__":
    main()
