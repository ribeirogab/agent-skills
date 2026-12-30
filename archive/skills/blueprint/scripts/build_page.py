import datetime
import html
import pathlib
import re
import sys

ASSETS = pathlib.Path(__file__).resolve().parent.parent / "assets"
MAIN_OPEN = '<main class="design" id="design">'

PAGE = """<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="description" content="Blueprint: {title}. The plan is the content of the main element; the style and script after it only render the page.">
<title>{title}</title>
<style>body{{visibility:hidden}}</style>
<script>try{{var theme=localStorage.getItem("blueprint:theme");if(theme)document.documentElement.dataset.theme=theme}}catch(error){{}}</script>
</head>
<body data-slug="{slug}" data-build="{build}" data-agent-label="{agent_label}">
{main_open}
{content}
</main>
<header class="topbar sd-ui">
<span class="meta"><span class="slug">{slug}</span><span class="dot">·</span>built {built}</span>
<span class="actions">
<button class="bar-button" id="theme-toggle" type="button" data-tip="Switch theme" aria-label="Switch theme"></button>
</span>
</header>
<nav class="toc" id="toc" aria-label="Contents"></nav>
<style>
{css}
</style>
<script type="module">
{js}
</script>
</body>
</html>
"""


def content_of(text):
    start = text.find(MAIN_OPEN)
    if start < 0:
        return text.strip()
    start += len(MAIN_OPEN)
    return text[start:text.index("</main>", start)].strip()


def title_of(content):
    found = re.search(r"<h1[^>]*>(.*?)</h1>", content, re.DOTALL)
    return html.unescape(re.sub(r"<[^>]+>", "", found.group(1))).strip() if found else "Blueprint"


def main():
    if len(sys.argv) < 2:
        sys.exit("usage: build_page.py <blueprint.html> [--lang <tag>] [--agent-label <text>]")
    target = pathlib.Path(sys.argv[1]).resolve()
    options = dict(zip(sys.argv[2::2], sys.argv[3::2]))
    content = content_of(target.read_text())
    now = datetime.datetime.now(datetime.timezone.utc)
    page = PAGE.format(
        lang=html.escape(options.get("--lang", "en")),
        title=html.escape(title_of(content)),
        slug=html.escape(target.parent.name),
        build=now.strftime("%Y%m%dT%H%M%S%fZ"),
        built=now.strftime("%Y-%m-%d %H:%M UTC"),
        agent_label=html.escape(options.get("--agent-label", "decided by the agent")),
        main_open=MAIN_OPEN,
        content=content,
        css=(ASSETS / "blueprint.css").read_text().strip(),
        js=(ASSETS / "blueprint.js").read_text().strip(),
    )
    target.write_text(page)
    print(f"built {target}")


if __name__ == "__main__":
    main()
