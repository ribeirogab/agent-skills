import argparse
import html.parser
import json
import pathlib
import re
import sys
import unicodedata

SUMMARY = "section:summary"
DECISIONS = "section:decided-for-you"
HOW_IT_WORKS = "section:how-it-works"
ARCHITECTURE = "section:architecture"
NARRATED = (SUMMARY, HOW_IT_WORKS, ARCHITECTURE, "section:screens", "section:numbers", "section:data-model", "section:contracts", "section:edge-cases", "section:risks", DECISIONS)
NARRATION_WORDS = 1000
HOW_IT_WORKS_WORDS = 120
REMOTE_IMAGE = ("http:", "https:", "data:")


class Scanner(html.parser.HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.sections = []
        self.files = []
        self.images = []
        self.overrides = []
        self.diagrams = 0
        self.words = 0
        self.section = None
        self.headers = {}
        self.override_column = None
        self.column = 0
        self.cell = None
        self.in_script = False

    def handle_starttag(self, tag, attrs):
        attributes = dict(attrs)
        anchor = attributes.get("data-anchor", "")
        if tag == "section" and anchor.startswith("section:"):
            self.section = anchor
            self.sections.append(anchor)
        if anchor.startswith("file:"):
            self.files.append((anchor[5:], attributes.get("data-change", "")))
        if tag == "script":
            self.in_script = True
            if attributes.get("type") == "text/x-mermaid":
                self.diagrams += 1
        if tag == "img":
            self.images.append((attributes.get("src") or "", (attributes.get("alt") or "").strip()))
        if tag == "table":
            self.override_column = None
        if tag == "tr":
            self.column = 0
        if tag in ("th", "td"):
            self.column += 1
            self.cell = ""

    def handle_endtag(self, tag):
        if tag == "script":
            self.in_script = False
        if tag == "th" and self.cell is not None:
            self.end_header(" ".join(self.cell.split()).lower())
        if tag == "td" and self.cell is not None:
            self.end_cell(self.cell.strip())
        if tag in ("th", "td"):
            self.cell = None

    def end_header(self, header):
        if not self.section:
            return
        self.headers.setdefault(self.section, []).append(header)
        if self.section == DECISIONS and header.startswith("override"):
            self.override_column = self.column

    def end_cell(self, text):
        if self.section == DECISIONS and self.column == self.override_column:
            self.overrides.append(text)

    def handle_data(self, data):
        if self.in_script:
            return
        self.words += len(data.split())
        if self.cell is not None:
            self.cell += data


def content_of(text):
    marker = '<main class="design" id="design">'
    start = text.find(marker)
    if start < 0:
        return text
    start += len(marker)
    return text[start:text.index("</main>", start)]


def resolve(path, repos, folder):
    if path.startswith("~"):
        return [pathlib.Path(path).expanduser()]
    if path.startswith("/"):
        return [pathlib.Path(path)]
    return [repo / path for repo in repos] + [folder / path]


def image_problems(images, folder):
    problems = []
    for source, alt in images:
        if not alt:
            problems.append(f"image {source} has no alt text")
        if not source.startswith(REMOTE_IMAGE) and not (folder / source.split("?")[0].split("#")[0]).is_file():
            problems.append(f"image {source} does not exist next to the page")
    return problems


def spoken(text):
    text = unicodedata.normalize("NFKC", text).casefold()
    return " " + " ".join(re.sub(r"[^\w\s]", " ", text).split()) + " "


def words_of(segments):
    return sum(len(line.split()) for segment in segments for line in segment["say"])


def narration_problems(story, scanner):
    segments = story["segments"]
    sections = [segment.get("section") for segment in segments]
    problems = [f"segment {segment['id']} narrates {key}, which the page lacks" for segment, key in zip(segments, sections) if key not in scanner.sections]
    problems += [f"segment {segment['id']} narrates {key}, which stays on the page" for segment, key in zip(segments, sections) if key in scanner.sections and key not in NARRATED]
    if sections[:1] != [SUMMARY]:
        problems.append(f"the narration does not open with {SUMMARY}")
    if DECISIONS in scanner.sections and sections[-1:] != [DECISIONS]:
        problems.append(f"the narration does not close with {DECISIONS}")
    how_it_works = words_of(segment for segment, key in zip(segments, sections) if key == HOW_IT_WORKS)
    if how_it_works < HOW_IT_WORKS_WORDS:
        problems.append(f"{HOW_IT_WORKS} takes {how_it_works} words in the narration; at least {HOW_IT_WORKS_WORDS}, so the video walks its worked example")
    if ARCHITECTURE in scanner.sections and ARCHITECTURE not in sections:
        problems.append(f"no segment narrates {ARCHITECTURE}, which the page has")
    decided = sum(len(segment["say"]) for segment, key in zip(segments, sections) if key == DECISIONS)
    if decided > 1:
        problems.append(f"{DECISIONS} takes {decided} sentences in the narration; at most 1")
    words = words_of(segments)
    if words > NARRATION_WORDS:
        problems.append(f"the narration has {words} words; at most {NARRATION_WORDS}, so the video lasts about six minutes or less")
    said = spoken(" ".join(line for segment in segments for line in segment["say"]))
    problems += [f"the narration reads the override {override}" for override in scanner.overrides if spoken(override).strip() and spoken(override) in said]
    return problems


def main():
    parser = argparse.ArgumentParser(description="Check a blueprint.html against the blueprint skill's rules.")
    parser.add_argument("blueprint", type=pathlib.Path)
    parser.add_argument("--repo", type=pathlib.Path, action="append", help="a repository the blueprint changes; repeat it for each one (default: the current folder)")
    parser.add_argument("--narration", type=pathlib.Path, help="the blueprint video's narration.json; checks its length, its order, that it walks How it works and Architecture, and that it narrates only the sections the video may narrate")
    options = parser.parse_args()
    blueprint = options.blueprint.resolve()
    repos = [repo.resolve() for repo in options.repo or [pathlib.Path.cwd()]]
    scanner = Scanner()
    scanner.feed(content_of(blueprint.read_text()))
    problems = [f"no section:{key} section" for key in ("summary", "changes") if f"section:{key}" not in scanner.sections]
    headers = scanner.headers.get(DECISIONS)
    if headers and not any(header.startswith("override") for header in headers):
        problems.append("Decided for you has no Override column")
    for path, change in scanner.files:
        if change != "added" and not any(candidate.exists() for candidate in resolve(path, repos, blueprint.parent)):
            problems.append(f"file:{path} does not exist; fix it or mark it data-change=\"added\"")
    problems += image_problems(scanner.images, blueprint.parent)
    summary = f"{scanner.words} words, {scanner.diagrams} diagrams, {len(scanner.files)} files, {len(scanner.images)} images"
    if options.narration:
        story = json.loads(options.narration.read_text())
        problems += narration_problems(story, scanner)
        summary += f", {len(story['segments'])} segments"
    for problem in problems:
        print(f"FAIL {problem}")
    print(f"{'FAIL' if problems else 'PASS'}: {summary}")
    sys.exit(1 if problems else 0)


if __name__ == "__main__":
    main()
