import argparse
import html.parser
import json
import pathlib
import re
import sys
import unicodedata

SECTIONS = (
    "section:summary",
    "section:decided-for-you",
    "section:how-it-works",
    "section:screens",
    "section:numbers",
    "section:architecture",
    "section:changes",
    "section:data-model",
    "section:delivery",
    "section:risks",
    "section:out-of-scope",
)
REQUIRED = ("section:summary", "section:how-it-works", "section:changes", "section:delivery", "section:out-of-scope")
SUMMARY = "section:summary"
DECISIONS = "section:decided-for-you"
HOW_IT_WORKS = "section:how-it-works"
ARCHITECTURE = "section:architecture"
DATA_MODEL = "section:data-model"
NARRATED = (SUMMARY, HOW_IT_WORKS, "section:screens", ARCHITECTURE, DATA_MODEL, "section:delivery", "section:risks", DECISIONS)
PAGE_WORDS = 1300
ARCHITECTURE_NODES = 6
NARRATION_WORDS = 450
HOW_IT_WORKS_WORDS = 80
SCHEMA_PATH = re.compile(r"(^|/)(migrations?|drizzle|prisma|schema)(/|\.|$)|\.sql$")
NODE = re.compile(r"^\s*([A-Za-z_][\w-]*)\s*(\[|\(|\{|>)")
NOT_NODE = ("flowchart", "graph", "subgraph", "end", "classDef", "class", "style", "linkStyle", "click", "direction")
REMOTE_IMAGE = ("http:", "https:", "data:")


class Scanner(html.parser.HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.sections = []
        self.files = []
        self.images = []
        self.overrides = []
        self.columns = 0
        self.diagrams = {}
        self.words = 0
        self.section = None
        self.headers = {}
        self.override_column = None
        self.column = 0
        self.cell = None
        self.diagram = None

    def handle_starttag(self, tag, attrs):
        attributes = dict(attrs)
        anchor = attributes.get("data-anchor", "")
        if tag == "section" and anchor.startswith("section:"):
            self.section = anchor
            self.sections.append(anchor)
        if anchor.startswith("file:"):
            self.files.append((anchor[5:], attributes.get("data-change", "")))
        if anchor.startswith("column:"):
            self.columns += 1
        if tag == "script":
            self.diagram = ""
            if attributes.get("type") == "text/x-mermaid":
                self.diagram = anchor or f"diagram:{len(self.diagrams)}"
                self.diagrams[self.diagram] = ""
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
            self.diagram = None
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
        if self.diagram is not None:
            if self.diagram:
                self.diagrams[self.diagram] += data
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


def nodes_of(source):
    return {match.group(1) for line in source.splitlines() if (match := NODE.match(line)) and match.group(1) not in NOT_NODE}


def section_problems(scanner):
    problems = [f"no {key} section" for key in REQUIRED if key not in scanner.sections]
    problems += [f"{key} is not a sketch section; keep it out of the page" for key in scanner.sections if key not in SECTIONS]
    known = [key for key in scanner.sections if key in SECTIONS]
    if known != sorted(known, key=SECTIONS.index):
        problems.append("the sections are out of order; follow SECTIONS.md")
    return problems


def decision_problems(scanner):
    headers = scanner.headers.get(DECISIONS)
    if headers and not any(header.startswith("override") for header in headers):
        return ["Decided for you has no Override column"]
    return []


def file_problems(scanner, repos, folder):
    return [
        f"file:{path} does not exist; fix it or mark it data-change=\"added\""
        for path, change in scanner.files
        if change != "added" and not any(candidate.exists() for candidate in resolve(path, repos, folder))
    ]


def data_model_problems(scanner):
    schema_files = [path for path, _ in scanner.files if SCHEMA_PATH.search(path)]
    problems = []
    if schema_files and DATA_MODEL not in scanner.sections:
        problems.append(f"Changes touches the database ({schema_files[0]}) and the page has no {DATA_MODEL} section")
    if DATA_MODEL in scanner.sections:
        if not any(source.lstrip().startswith("erDiagram") for source in scanner.diagrams.values()):
            problems.append(f"{DATA_MODEL} has no Mermaid erDiagram")
        if not scanner.columns:
            problems.append(f"{DATA_MODEL} has no column:<Entity>.<column> row")
    return problems


def architecture_problems(scanner):
    source = scanner.diagrams.get("diagram:architecture")
    if source is None:
        return []
    count = len(nodes_of(source))
    return [f"diagram:architecture has {count} boxes; at most {ARCHITECTURE_NODES}"] if count > ARCHITECTURE_NODES else []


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
    ordered = [key for key in sections if key in NARRATED]
    if ordered != sorted(ordered, key=NARRATED.index):
        problems.append("the narration is out of order; follow VIDEO.md")
    if sections[:1] != [SUMMARY]:
        problems.append(f"the narration does not open with {SUMMARY}")
    if DECISIONS in scanner.sections and sections[-1:] != [DECISIONS]:
        problems.append(f"the narration does not close with {DECISIONS}")
    how_it_works = words_of(segment for segment, key in zip(segments, sections) if key == HOW_IT_WORKS)
    if how_it_works < HOW_IT_WORKS_WORDS:
        problems.append(f"{HOW_IT_WORKS} takes {how_it_works} words in the narration; at least {HOW_IT_WORKS_WORDS}, so the video walks its example")
    problems += [f"no segment narrates {key}, which the page has" for key in (ARCHITECTURE, DATA_MODEL) if key in scanner.sections and key not in sections]
    decided = sum(len(segment["say"]) for segment, key in zip(segments, sections) if key == DECISIONS)
    if decided > 1:
        problems.append(f"{DECISIONS} takes {decided} sentences in the narration; at most 1")
    words = words_of(segments)
    if words > NARRATION_WORDS:
        problems.append(f"the narration has {words} words; at most {NARRATION_WORDS}, so the video lasts about three minutes or less")
    said = spoken(" ".join(line for segment in segments for line in segment["say"]))
    problems += [f"the narration reads the override {override}" for override in scanner.overrides if spoken(override).strip() and spoken(override) in said]
    return problems


def main():
    parser = argparse.ArgumentParser(description="Check a sketch.html against the sketch skill's rules.")
    parser.add_argument("sketch", type=pathlib.Path)
    parser.add_argument("--repo", type=pathlib.Path, action="append", help="a repository the sketch changes; repeat it for each one (default: the current folder)")
    parser.add_argument("--narration", type=pathlib.Path, help="the video's narration.json; checks its length, its order and the sections it narrates")
    options = parser.parse_args()
    sketch = options.sketch.resolve()
    repos = [repo.resolve() for repo in options.repo or [pathlib.Path.cwd()]]
    scanner = Scanner()
    scanner.feed(content_of(sketch.read_text()))
    problems = section_problems(scanner) + decision_problems(scanner)
    problems += file_problems(scanner, repos, sketch.parent)
    problems += data_model_problems(scanner) + architecture_problems(scanner)
    problems += image_problems(scanner.images, sketch.parent)
    if scanner.words > PAGE_WORDS:
        problems.append(f"the page has {scanner.words} words; at most {PAGE_WORDS}, so it reads in about five minutes")
    summary = f"{scanner.words} words, {len(scanner.diagrams)} diagrams, {len(scanner.files)} files, {len(scanner.images)} images"
    if options.narration:
        story = json.loads(options.narration.read_text())
        problems += narration_problems(story, scanner)
        summary += f", {len(story['segments'])} segments, {words_of(story['segments'])} narrated words"
    for problem in problems:
        print(f"FAIL {problem}")
    print(f"{'FAIL' if problems else 'PASS'}: {summary}")
    sys.exit(1 if problems else 0)


if __name__ == "__main__":
    main()
