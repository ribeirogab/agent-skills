import argparse
import concurrent.futures
import datetime
import functools
import glob
import json
import os
import pathlib
import re
import subprocess
import sys

HOME = pathlib.Path.home()
WORKERS = min(8, os.cpu_count() or 1)
FIRST_RUN_DAYS = 30
INDEX_LIMIT = 400
START_LIMIT = 4000
END_LIMIT = 2000
BEFORE_LIMIT = 1200
COPY_LENGTH = 60
SAME = "same repository"
MACHINE_TEXT = re.compile(
    r"\[T3 Code: (the agent in |this message came through |scheduled task )|Delegated task node:|(Background command|Subagent) completed|Pull request #\d+ \(http|The user linked .{1,80} with |\[Request interrupted by user|\[Historical \w+; |Context handoff \("
    r"|This session is being continued from a previous conversation|This thread's goal is already set\."
    r"|Delegated task \"|Delegated tasks? finished\.|Your steer to thread thread:|Note: the T3 server restarted, |Note: Stop on this thread "
    r"|Update on pull request #\d+ \(http|Continue (from )?where you left off\.|# AGENTS\.md instructions"
    r"|<(task-notification|cross-session-message|agent-message|teammate-message|local-command|command-|bash-|environment_context|codex_internal_context|user_instructions"
    r"|user-prompt-submit-hook|INSTRUCTIONS|turn_aborted|subagent_notification)|<skill>\s*<name>"
)
SESSION_COMMAND = re.compile(r"/(clear|compact|context|cost|login|logout|resume|usage)$|/(autocompact|effort|fast|model)(\s+\S+)?$|/goal clear$")
MACHINE_BLOCK = re.compile(r"<(system-reminder|t3_context|ide_opened_file|ide_selection|ide_diagnostics)\b.*?</\1>", re.S)
IMAGE = re.compile(r"\[(Image: |Attached image |User attached one or more files )[^\]]*\]|<image\b[^>]*>|</image>")
IDE_REQUEST = "## My request for Codex:"
REFUSAL = "The user doesn't want to "
REFUSAL_WORDS = "the user said:"


def git(folder, *arguments):
    try:
        done = subprocess.run(["git", "-C", str(folder), *arguments], capture_output=True, text=True, encoding="utf-8", errors="replace")
    except OSError:
        return ""
    return done.stdout.strip() if done.returncode == 0 else ""


def common_folder(folder):
    return git(folder, "rev-parse", "--path-format=absolute", "--git-common-dir")


def origin_of(folder):
    url = git(folder, "remote", "get-url", "origin")
    return re.sub(r"^(\w+://)?([^@/]+@)?|(\.git)?/*$", "", url).replace(":", "/").lower()


def normal(path):
    path = str(path).replace("\\", "/").rstrip("/")
    return path.casefold() if os.name == "nt" else path


def repository_identity(repo):
    root = normal(pathlib.Path(git(repo, "rev-parse", "--show-toplevel") or repo).resolve())
    listed = git(repo, "worktree", "list", "--porcelain").splitlines()
    folders = tuple(dict.fromkeys([normal(line[len("worktree "):]) for line in listed if line.startswith("worktree ")] + [root]))
    origin = origin_of(repo)
    names = frozenset(name.casefold() for name in (folders[0].rsplit("/", 1)[-1], root.rsplit("/", 1)[-1], origin.rsplit("/", 1)[-1]) if name)
    return folders, names, origin, common_folder(repo)


@functools.lru_cache(maxsize=None)
def match(cwd, identity):
    folders, names, origin, common = identity
    if not cwd:
        return None
    if os.path.isdir(cwd):
        if common:
            return SAME if common_folder(cwd) == common or (origin and origin_of(cwd) == origin) else None
        return SAME if any(f"{normal(cwd)}/".startswith(f"{folder}/") for folder in folders) else None
    path = normal(cwd)
    if any(f"{path}/".startswith(f"{folder}/") for folder in folders):
        return SAME
    parts = path.split("/")
    start = len(normal(HOME).split("/")) if path.startswith(f"{normal(HOME)}/") else 0
    named = next((place for place in range(start, len(parts)) if parts[place].casefold() in names), None)
    return None if named is None else "/".join(parts[:named + 1])


def homes(prefix, variable, *inside):
    found = set()
    for path in [*HOME.glob(f"{prefix}*"), pathlib.Path(os.environ.get(variable) or HOME / prefix)]:
        if any((path / name).is_dir() for name in inside):
            found.add(path.resolve())
    return sorted(found)


def encoded(text):
    return re.sub(r"[^a-z0-9]", "-", text.lower())


def claude_files(identity):
    folders, names, _, _ = identity
    marks = {encoded(name) for name in names} | {encoded(folder) for folder in folders}
    parents = {encoded(str(parent)) for folder in folders for parent in pathlib.PurePath(folder).parents}
    for home in homes(".claude", "CLAUDE_CONFIG_DIR", "projects"):
        for folder in glob.glob(f"{glob.escape(str(home / 'projects'))}/*"):
            name = os.path.basename(folder).lower()
            if name in parents or any(mark in name for mark in marks):
                yield from glob.glob(f"{glob.escape(folder)}/*.jsonl")


def codex_files():
    for home in homes(".codex", "CODEX_HOME", "sessions", "archived_sessions"):
        for name in ("sessions", "archived_sessions"):
            yield from glob.glob(f"{glob.escape(str(home / name))}/**/*.jsonl*", recursive=True)


def conversation_files(identity, since):
    recent, compressed = [], 0
    for tool, path in [*(("claude", path) for path in claude_files(identity)), *(("codex", path) for path in codex_files())]:
        try:
            status = os.stat(path)
        except OSError:
            continue
        if status.st_mtime < since.timestamp():
            continue
        if path.endswith(".jsonl"):
            recent.append((status.st_size, tool, path))
        elif path.endswith(".jsonl.zst"):
            compressed += 1
    return [(tool, path) for _, tool, path in sorted(recent, reverse=True)], compressed


def parsed(line):
    try:
        record = json.loads(line)
    except ValueError:
        return {}
    return record if isinstance(record, dict) else {}


def part_of(record, key):
    value = record.get(key)
    return value if isinstance(value, dict) else {}


def plain(content):
    if isinstance(content, str):
        return content
    if not isinstance(content, list):
        return ""
    return "\n".join(str(part.get("text", "")) for part in content if isinstance(part, dict) and part.get("type") in ("text", "input_text", "output_text"))


def cleaned(text):
    if text.startswith("Context handoff (") and "\nUser message:\n" in text:
        text = text.rsplit("\nUser message:\n", 1)[1]
    text = MACHINE_BLOCK.sub("", text)
    if IDE_REQUEST in text:
        text = text.split(IDE_REQUEST, 1)[1]
    command = re.search(r"<command-name>(.*?)</command-name>", text, flags=re.S)
    if command:
        words = re.search(r"<command-args>(.*?)</command-args>", text, flags=re.S)
        text = f"{command.group(1).strip()} {words.group(1).strip()}" if words and words.group(1).strip() else ""
    return IMAGE.sub("[image]", text).strip()


def typed_by_owner(text):
    return bool(text.replace("[image]", "").strip()) and not MACHINE_TEXT.match(text) and not SESSION_COMMAND.match(text)


def answered_questions(result):
    lines = []
    for question in result.get("questions") or []:
        asked = question.get("question")
        options = " | ".join(option.get("label", "") for option in question.get("options") or [])
        answer = part_of(result, "answers").get(asked)
        notes = part_of(part_of(result, "annotations"), asked).get("notes")
        if answer:
            answer = answer if isinstance(answer, str) else json.dumps(answer, ensure_ascii=False)
            lines.append((f"{asked}\nOptions: {options}", f"{answer}\n{notes}" if notes else answer))
    return lines


def refusal_words(content):
    for part in content if isinstance(content, list) else []:
        text = plain(part.get("content")) if isinstance(part, dict) else ""
        if text.startswith(REFUSAL) and REFUSAL_WORDS in text:
            return text.split(REFUSAL_WORDS, 1)[1].strip()
    return ""


def claude_words(record):
    if record.get("type") == "attachment":
        return [(None, cleaned(plain(part_of(record, "attachment").get("prompt"))))]
    content = part_of(record, "message").get("content")
    if not isinstance(content, list) or not any(isinstance(part, dict) and part.get("type") == "tool_result" for part in content):
        return [(None, cleaned(plain(content)))]
    result = part_of(record, "toolUseResult")
    if result.get("questions"):
        return answered_questions(result)
    return [(None, refusal_words(content))]


def is_claude_candidate(line):
    if b'"queued_command"' in line:
        return b'"commandMode":"prompt"' in line
    if b'"type":"user"' not in line:
        return False
    if b'"tool_result"' not in line:
        return True
    return REFUSAL_WORDS.encode() in line or (b'"answers":{' in line and b'"questions":[' in line)


def read_claude(lines, identity):
    entries, before, opened_in, by_agent = [], "", None, 0
    for line in lines:
        if b'"type":"assistant"' in line:
            if b'"type":"text"' in line:
                before = plain(part_of(parsed(line), "message").get("content")).strip() or before
            continue
        if not is_claude_candidate(line):
            continue
        record = parsed(line)
        if record.get("type") not in ("user", "attachment") or any(record.get(key) for key in ("isSidechain", "isCompactSummary")) or (record.get("isMeta") and not record.get("commandTextBlocks")):
            continue
        if record.get("isMeta"):
            content = part_of(record, "message").get("content")
            if isinstance(content, list):
                record["message"]["content"] = content[:record["commandTextBlocks"].get("own", 1)]
        cwd = record.get("cwd") or opened_in or ""
        opened_in = opened_in or cwd
        if record.get("entrypoint") == "sdk-cli":
            by_agent += 1
            continue
        matched = match(opened_in, identity) or match(cwd, identity)
        if not matched:
            continue
        for question, text in claude_words(record):
            if question or typed_by_owner(text):
                entries.append((record.get("timestamp"), question or before, text, None if matched == SAME else matched))
    return "owner" if entries else "agent" if by_agent else "empty", entries


def read_codex(lines, identity):
    entries, before = [], ""
    start = part_of(parsed(next(lines, b"")), "payload")
    cwd, source = start.get("cwd") or "", start.get("source")
    matched = match(cwd, identity)
    if not matched:
        return "other", []
    if source == "exec" or (isinstance(source, dict) and "subagent" in source):
        return "agent", []
    for line in lines:
        if b'"role":"assistant"' in line:
            before = plain(part_of(parsed(line), "payload").get("content")).strip() or before
        elif b'"role":"user"' in line:
            record = parsed(line)
            payload = part_of(record, "payload")
            text = cleaned(plain(payload.get("content")))
            if record.get("type") == "response_item" and payload.get("role") == "user" and typed_by_owner(text):
                entries.append((record.get("timestamp"), before, text, None if matched == SAME else matched))
    return "owner" if entries else "empty", entries


def read_one(job):
    tool, path, identity = job
    try:
        with open(path, "rb") as lines:
            return path, *(read_claude if tool == "claude" else read_codex)(lines, identity)
    except Exception as problem:
        return path, f"not read, {type(problem).__name__}", []


def moment(text):
    text = re.sub(r"\.(\d+)", lambda found: f".{found.group(1)[:6]:0<6}", text.strip().replace("Z", "+00:00"))
    value = datetime.datetime.fromisoformat(text)
    return value if value.tzinfo else value.astimezone()


def moment_or_none(text):
    try:
        return moment(text)
    except (AttributeError, TypeError, ValueError):
        return None


def collect(identity, since):
    files, compressed = conversation_files(identity, since)
    kinds, messages, by_name, seen = {}, [], {}, set()
    with concurrent.futures.ProcessPoolExecutor(WORKERS) as pool:
        for path, kind, entries in pool.map(read_one, [(tool, path, identity) for tool, path in files]):
            kinds[kind] = kinds.get(kind, 0) + 1
            for stamp, before, text, folder in entries:
                sent = moment_or_none(stamp)
                if sent and sent > since:
                    messages.append((sent, pathlib.Path(path).stem, before, text, folder))
    kept = []
    for sent, conversation, before, text, folder in sorted(messages, key=lambda message: message[:2]):
        key = text if len(text) > COPY_LENGTH else (sent, text)
        if key in seen:
            continue
        seen.add(key)
        kept.append({"sent": sent.isoformat(), "conversation": conversation, "before": before, "text": text, "folder": folder})
        if folder:
            by_name[folder] = by_name.get(folder, 0) + 1
    return kinds, by_name, compressed, kept


def middle_cut(text):
    return text if len(text) <= START_LIMIT + END_LIMIT else f"{text[:START_LIMIT]}\n[...]\n{text[-END_LIMIT:]}"


def local(sent):
    return moment(sent).astimezone().strftime("%Y-%m-%d %H:%M")


def write(messages, by_name, folder):
    marks = {name: f"[{place}] " for place, name in enumerate(by_name, start=1)}
    same = {}
    for number, message in enumerate(messages, start=1):
        same.setdefault((marks.get(message["folder"], ""), re.sub(r"\s+", " ", message["text"])), []).append(number)
    lines = []
    for (mark, flat), numbers in same.items():
        short = flat if len(flat) <= INDEX_LIMIT else f"{flat[:INDEX_LIMIT]} [...]"
        also = f" (the same words in {', '.join(map(str, numbers[1:]))})" if len(numbers) > 1 else ""
        lines.append(f"{numbers[0]} | {local(messages[numbers[0] - 1]['sent'])} | {mark}{short}{also}\n")
    (folder / "index.md").write_text("".join(lines), encoding="utf-8", errors="replace")
    (folder / "messages.jsonl").write_text("".join(f"{json.dumps(message)}\n" for message in messages), encoding="utf-8")


def show(folder, numbers):
    if not (folder / "messages.jsonl").exists():
        sys.exit(f"no messages in {folder}: run the script without --show first")
    messages = (folder / "messages.jsonl").read_text(encoding="utf-8").splitlines()
    for number in re.findall(r"\d+", numbers):
        if not 1 <= int(number) <= len(messages):
            print(f"## {number}: there is no message with this number\n")
            continue
        message = json.loads(messages[int(number) - 1])
        before = message["before"].strip()
        before = f"[...] {before[-BEFORE_LIMIT:]}" if len(before) > BEFORE_LIMIT else before or "(nothing)"
        print(f"## {number} | {local(message['sent'])} | {message['conversation']}\n\nBEFORE, FROM THE AGENT:\n{before}\n\nOWNER:\n{middle_cut(message['text'])}\n")


def work_folder(options, identity):
    folders, _, _, common = identity
    if not options.out:
        return pathlib.Path(common) / "calibrate" if common else sys.exit("this folder is not a Git repository: give the folder of the state with --out")
    folder = pathlib.Path(options.out).expanduser().resolve()
    inside = any(f"{normal(folder)}/".startswith(f"{root}/") for root in folders)
    if inside and not (common and normal(folder).startswith(f"{normal(common)}/")):
        sys.exit("the folder of the state cannot be among the files of the repository")
    return folder


def start_of_reading(options, folder, now):
    saved = folder / "read-until"
    if options.since:
        return options.since
    if saved.exists():
        return moment(saved.read_text(encoding="utf-8"))
    since = now - datetime.timedelta(days=FIRST_RUN_DAYS)
    saved.write_text(f"{since.isoformat()}\n", encoding="utf-8")
    return since


def finish_reading(folder):
    pending = folder / "last-message"
    if not pending.exists():
        sys.exit("nothing to finish: run the script without --done first")
    until = pending.read_text(encoding="utf-8").strip()
    (folder / "read-until").write_text(f"{until}\n", encoding="utf-8")
    for name in ("index.md", "messages.jsonl", "last-message"):
        (folder / name).unlink(missing_ok=True)
    print(f"the next run reads the messages after {local(until)}")


def report(since, kinds, by_name, compressed, messages, folder):
    print(f"messages of the owner after {local(since.isoformat())}: {len(messages)}")
    print(f"conversations with the owner: {kinds.get('owner', 0)}; started by agents, left out: {kinds.get('agent', 0)}")
    for kind, count in kinds.items():
        if kind.startswith("not read"):
            print(f"conversations {kind}: {count}")
    if compressed:
        print(f"compressed Codex conversations (.jsonl.zst), of any project, not read: {compressed}")
    if by_name:
        print("matched only by the name of a folder that no longer exists (messages), with the mark they have in index.md:")
        for place, (name, count) in enumerate(by_name.items(), start=1):
            print(f"  [{place}] {name} ({count})")
    print(f"state: {folder}")


def main():
    parser = argparse.ArgumentParser(description="Writes the owner's messages of one repository, from the conversations of Claude Code and Codex on this computer, to index.md, one line each. It keeps the date of the last run in read-until.")
    parser.add_argument("--repo", default=".", help="folder of the repository (default: the current one)")
    parser.add_argument("--since", type=moment, metavar="DATE", help=f"read only messages after this date, ISO 8601, in local time when it has no zone (default: the last run, or {FIRST_RUN_DAYS} days ago in the first one)")
    parser.add_argument("--out", metavar="FOLDER", help="folder of the state (default: the folder calibrate inside the Git folder of the repository)")
    parser.add_argument("--show", metavar="NUMBERS", help="print the messages with these numbers, such as 12,45, and what the agent had said before each one")
    parser.add_argument("--done", action="store_true", help="save the date of the last message read, and delete the copies of the messages")
    options = parser.parse_args()
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    identity = repository_identity(options.repo)
    folder = work_folder(options, identity)
    if options.show:
        return show(folder, options.show)
    if options.done:
        return finish_reading(folder)
    try:
        folder.mkdir(parents=True, exist_ok=True)
        folder.chmod(0o700)
    except OSError as problem:
        sys.exit(f"cannot write in {folder} ({problem.strerror}): run this command with permission to write there")
    since = start_of_reading(options, folder, datetime.datetime.now(datetime.timezone.utc))
    kinds, by_name, compressed, messages = collect(identity, since)
    write(messages, by_name, folder)
    (folder / "last-message").write_text(f"{messages[-1]['sent'] if messages else since.isoformat()}\n", encoding="utf-8")
    report(since, kinds, by_name, compressed, messages, folder)


if __name__ == "__main__":
    main()
