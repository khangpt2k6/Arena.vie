"""Hold every pull request review to an answer key that is fair to grade against.

A review problem hands over a diff and grades the comments left on it. A
comment catches a planted issue when it sits on the issue's file, on a line
from one above the issue's anchor to one below its last line (the anchor plus
`extra`). The page never re-derives any of that. An anchor that matches twice,
or not at all, or lands on a line the PR never touched, grades every candidate
wrong without a single error anywhere.

Each review is a spec in src/problems/review/<slug>.ts, written as
`const review: ReviewSpec = {...}`, plus the files it diffs:

    src/problems/review/<slug>/before/<path>   the file before the PR, absent for a new file
    src/problems/review/<slug>/after/<path>    the file after it

The .ts pulls those in with `?raw` imports, so the code under review is plain
Python on disk rather than a string literal. This reads the spec back out of
the .ts with a small parser for the literal subset it is written in, reads the
files, and checks:

 - every anchor appears exactly once in its file's `after`
 - every anchor sits on lines the PR adds or changes. A line counts as changed
   when it appears nowhere in `before`. That is stricter than asking a diff,
   but it holds for every diff algorithm, and the page computes its own
 - no two issues share a gradable line of code (a blank line may sit between
   two windows), so one comment cannot catch two
 - ids are unique, there are 5 to 8 issues, and at least one is critical
 - every issue names a file the PR touches, with a valid severity and a
   title, an explanation and a fix
 - the PR touches 1 to 3 files and 60 to 160 lines, and every import points
   at the before or after copy of the path it claims to be

The rules are also fired at deliberately broken specs, the way check_design.py
fires its rules, so a rule that stops catching its own failure fails here.

    py scripts/check_review.py
"""

import difflib
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
PROBLEMS = os.path.join(HERE, "..", "src", "problems")
FOLDER = os.path.join(PROBLEMS, "review")

SEVERITIES = ("critical", "major", "minor")
MIN_ISSUES, MAX_ISSUES = 5, 8
MIN_FILES, MAX_FILES = 1, 3
MIN_CHANGED, MAX_CHANGED = 60, 160

IMPORT = re.compile(r"^import (\w+) from '([^']+)\?raw'$", re.M)
SPEC = re.compile(r"^const review(?::\s*ReviewSpec)?\s*=\s*(?=\{)", re.M)
SLUG = re.compile(r"^  slug: '([^']+)',$", re.M)
CATEGORY = re.compile(r"^  category: '([^']+)',$", re.M)
GROUP = re.compile(r"^  group: '([^']+)',$", re.M)


def read(path):
    # Universal newlines on purpose. Git checks these files out with CRLF on
    # Windows under core.autocrlf, and the deployed build reads them with LF.
    with open(path, encoding="utf-8") as handle:
        return handle.read()


# ------------------------------------------------------------------ parsing


class ParseError(Exception):
    pass


class Raw:
    """A `?raw` import: the file at `target`, relative to the .ts."""

    def __init__(self, name, target):
        self.name = name
        self.target = target


ESCAPES = {"n": "\n", "t": "\t", "r": "\r", "b": "\b", "f": "\f", "v": "\v", "0": "\0"}


def _string(text, i, quote):
    """Read a JS string or template literal opening at text[i]. Returns (value, next index).

    Escapes are decoded the way JS decodes them, so an anchor or a fix holds
    exactly the text the browser sees.
    """
    out = []
    i += 1
    while i < len(text):
        ch = text[i]
        if ch == quote:
            return "".join(out), i + 1
        if quote == "`" and text.startswith("${", i):
            raise ParseError("template substitutions are not supported in a review spec")
        if ch == "\n" and quote != "`":
            raise ParseError("unterminated string")
        if ch == "\\":
            nxt = text[i + 1]
            if nxt == "\n":
                i += 2
                continue
            if nxt == "x":
                out.append(chr(int(text[i + 2 : i + 4], 16)))
                i += 4
                continue
            if nxt == "u":
                if text[i + 2] == "{":
                    end = text.index("}", i)
                    out.append(chr(int(text[i + 3 : end], 16)))
                    i = end + 1
                else:
                    out.append(chr(int(text[i + 2 : i + 6], 16)))
                    i += 6
                continue
            out.append(ESCAPES.get(nxt, nxt))
            i += 2
            continue
        out.append(ch)
        i += 1
    raise ParseError("unterminated string")


def _tokens(text, i):
    """Tokens from text[i] on: ('str', value), ('num', n), ('id', name) or ('punct', ch)."""
    while i < len(text):
        ch = text[i]
        if ch.isspace():
            i += 1
        elif text.startswith("//", i):
            end = text.find("\n", i)
            i = len(text) if end < 0 else end
        elif text.startswith("/*", i):
            i = text.index("*/", i) + 2
        elif ch in "'\"`":
            value, i = _string(text, i, ch)
            yield ("str", value)
        elif ch.isdigit():
            match = re.compile(r"[\d_]+").match(text, i)
            yield ("num", int(match.group(0).replace("_", "")))
            i = match.end()
        elif ch.isalpha() or ch in "_$":
            match = re.compile(r"[\w$]+").match(text, i)
            yield ("id", match.group(0))
            i = match.end()
        else:
            yield ("punct", ch)
            i += 1


class _Reader:
    def __init__(self, text, start, names):
        self.stream = _tokens(text, start)
        self.names = names
        self.peeked = None

    def peek(self):
        if self.peeked is None:
            self.peeked = next(self.stream, ("eof", None))
        return self.peeked

    def take(self):
        token = self.peek()
        self.peeked = None
        return token

    def expect(self, ch):
        token = self.take()
        if token != ("punct", ch):
            raise ParseError("expected %r, found %r" % (ch, token[1]))

    def value(self):
        kind, item = self.take()
        if kind in ("str", "num"):
            return item
        if kind == "id":
            if item in ("true", "false"):
                return item == "true"
            if item not in self.names:
                raise ParseError("%s is not a ?raw import" % item)
            return self.names[item]
        if (kind, item) == ("punct", "{"):
            return self.object()
        if (kind, item) == ("punct", "["):
            return self.array()
        raise ParseError("unexpected %r" % (item,))

    def object(self):
        found = {}
        while self.peek() != ("punct", "}"):
            kind, key = self.take()
            if kind not in ("id", "str"):
                raise ParseError("expected a key, found %r" % (key,))
            if self.peek() == ("punct", ":"):
                self.take()
                found[key] = self.value()
            else:
                found[key] = self.names.get(key)
            if self.peek() == ("punct", ","):
                self.take()
        self.take()
        return found

    def array(self):
        items = []
        while self.peek() != ("punct", "]"):
            items.append(self.value())
            if self.peek() == ("punct", ","):
                self.take()
        self.take()
        return items


def parse_spec(source):
    """The `const review` literal in a .ts file, with `?raw` imports as Raw."""
    names = {name: Raw(name, target) for name, target in IMPORT.findall(source)}
    match = SPEC.search(source)
    if not match:
        raise ParseError("no `const review: ReviewSpec = {` at the start of a line")
    return _Reader(source, match.end(), names).value()


# ----------------------------------------------------------------- the rules


def _lines(text):
    """Line N is _lines(text)[N - 1]. A trailing newline ends a line, it does not start one."""
    return text.splitlines()


def changed_lines(before, after):
    """Lines added plus lines removed, the size a reviewer actually reads."""
    matcher = difflib.SequenceMatcher(None, _lines(before), _lines(after), autojunk=False)
    total = 0
    for tag, i1, i2, j1, j2 in matcher.get_opcodes():
        if tag != "equal":
            total += (i2 - i1) + (j2 - j1)
    return total


def span(after, anchor):
    """First and last line, 1-based, of the only match of anchor in after."""
    start = after.index(anchor)
    first = after.count("\n", 0, start) + 1
    return first, first + anchor.count("\n")


def check_spec(spec):
    """Every rule against one parsed spec. Returns (rule, message) pairs."""
    failures = []

    def fail(rule, message):
        failures.append((rule, message))

    files = spec.get("files") or []
    issues = spec.get("issues") or []

    for field in ("title", "author", "description"):
        if not isinstance(spec.get(field), str) or not spec[field].strip():
            fail("pr", "the PR has no %s" % field)

    if not MIN_FILES <= len(files) <= MAX_FILES:
        fail("files", "the PR touches %d files, not %d to %d" % (len(files), MIN_FILES, MAX_FILES))

    by_path = {}
    for entry in files:
        path = entry.get("path")
        if path in by_path:
            fail("files", "%s is listed twice" % path)
        by_path[path] = entry
        if entry.get("before") == entry.get("after"):
            fail("files", "%s does not change, so it has no place in the diff" % path)

    size = sum(changed_lines(entry["before"], entry["after"]) for entry in files)
    if files and not MIN_CHANGED <= size <= MAX_CHANGED:
        fail("size", "the PR changes %d lines, not %d to %d" % (size, MIN_CHANGED, MAX_CHANGED))

    if not MIN_ISSUES <= len(issues) <= MAX_ISSUES:
        fail("issue-count", "%d issues, not %d to %d" % (len(issues), MIN_ISSUES, MAX_ISSUES))
    if not any(issue.get("severity") == "critical" for issue in issues):
        fail("no-critical", "no critical issue, so nothing here would block the merge")

    seen = set()
    windows = {}
    for issue in issues:
        name = issue.get("id") or "?"
        if name in seen:
            fail("duplicate-id", "id %s is used twice" % name)
        seen.add(name)

        if issue.get("severity") not in SEVERITIES:
            fail(
                "severity",
                "%s: severity %r is not one of %s" % (name, issue.get("severity"), ", ".join(SEVERITIES)),
            )
        title = issue.get("title")
        if not isinstance(title, str) or not title.strip() or "\n" in title:
            fail("text", "%s: the title has to be one non-empty line" % name)
        for field in ("explanation", "fix"):
            if not isinstance(issue.get(field), str) or not issue[field].strip():
                fail("text", "%s: no %s" % (name, field))

        entry = by_path.get(issue.get("file"))
        if entry is None:
            fail("unknown-file", "%s: %s is not a file in this PR" % (name, issue.get("file")))
            continue

        after = entry["after"]
        anchor = issue.get("anchor") or ""
        count = after.count(anchor) if anchor.strip() else 0
        if count != 1:
            fail("anchor", "%s: the anchor appears %d times in %s, not once" % (name, count, entry["path"]))
            continue

        extra = issue.get("extra", 0)
        lines = _lines(after)
        first, last = span(after, anchor)
        if not isinstance(extra, int) or isinstance(extra, bool) or extra < 0:
            fail("extra", "%s: extra must be a whole number of lines, not %r" % (name, extra))
            continue
        if last + extra > len(lines):
            past = last + extra - len(lines)
            fail("extra", "%s: extra runs %d lines past the end of %s" % (name, past, entry["path"]))
            continue

        old = {line.rstrip() for line in _lines(entry["before"])}
        for number in range(first, last + 1):
            line = lines[number - 1].rstrip()
            if line.strip() and line in old:
                fail(
                    "unchanged-line",
                    "%s: line %d of %s is unchanged context, not something the PR wrote"
                    % (name, number, entry["path"]),
                )

        low, high = max(1, first - 1), min(len(lines), last + extra + 1)
        windows.setdefault(entry["path"], []).append((name, low, high))

    for path, spans in windows.items():
        lines = _lines(by_path[path]["after"])
        for index, (one, low, high) in enumerate(spans):
            for other, low2, high2 in spans[index + 1 :]:
                shared = [
                    number
                    for number in range(max(low, low2), min(high, high2) + 1)
                    if lines[number - 1].strip()
                ]
                if shared:
                    fail(
                        "overlap",
                        "%s and %s both grade line %d of %s, so one comment would catch both"
                        % (one, other, shared[0], path),
                    )
    return failures


def check_layout(stem, folder, spec):
    """The imports point where their paths say, and no file on disk is left out."""
    failures = []
    used = set()
    for entry in spec.get("files") or []:
        path = entry.get("path")
        for side in ("before", "after"):
            value = entry.get(side)
            if side == "before" and value == "":
                if os.path.exists(os.path.join(folder, stem, "before", path)):
                    failures.append("%s is new in this PR, but before/%s exists on disk" % (path, path))
                continue
            want = "./%s/%s/%s" % (stem, side, path)
            if not isinstance(value, Raw) or value.target != want:
                got = value.target if isinstance(value, Raw) else repr(value)
                failures.append("%s: %s should import %s, not %s" % (path, side, want, got))
                continue
            used.add(want)
            entry[side] = read(os.path.join(folder, want))

    for side in ("before", "after"):
        root = os.path.join(folder, stem, side)
        for base, _dirs, names in os.walk(root):
            for name in names:
                rel = os.path.relpath(os.path.join(base, name), root).replace(os.sep, "/")
                if "./%s/%s/%s" % (stem, side, rel) not in used:
                    failures.append("%s/%s/%s is on disk but no file entry imports it" % (stem, side, rel))
    return failures


# ---------------------------------------------------------------- the problems


def review_files():
    """Every .ts under src/problems that declares a review problem."""
    found = []
    for base, _dirs, names in os.walk(PROBLEMS):
        for name in sorted(names):
            if name.endswith(".ts") and not name.endswith(".d.ts"):
                path = os.path.join(base, name)
                category = CATEGORY.search(read(path))
                if category and category.group(1) == "review":
                    found.append(path)
    return sorted(found)


def check_problems():
    failures = []
    paths = review_files()
    for path in paths:
        stem = os.path.basename(path)[: -len(".ts")]
        folder = os.path.dirname(path)
        source = read(path)
        problems = []

        if os.path.normcase(os.path.abspath(folder)) != os.path.normcase(os.path.abspath(FOLDER)):
            problems.append("a review problem lives in src/problems/review, not %s" % folder)
        slug = SLUG.search(source)
        if not slug or slug.group(1) != stem:
            problems.append("the slug has to match the file name %s" % stem)
        group = GROUP.search(source)
        if not group or group.group(1) != "review":
            problems.append("group has to be review")

        try:
            spec = parse_spec(source)
        except ParseError as error:
            failures.append("%s: could not read the spec: %s" % (stem, error))
            continue

        layout = check_layout(stem, folder, spec)
        problems.extend(layout)
        if not layout:
            problems.extend(message for _rule, message in check_spec(spec))

        if problems:
            failures.extend("%s: %s" % (stem, line) for line in problems)
            continue

        issues = spec["issues"]
        counts = {level: sum(1 for issue in issues if issue["severity"] == level) for level in SEVERITIES}
        size = sum(changed_lines(entry["before"], entry["after"]) for entry in spec["files"])
        print(
            "{:<26} {} issues ({} critical, {} major, {} minor), {} files, {} changed lines".format(
                stem,
                len(issues),
                counts["critical"],
                counts["major"],
                counts["minor"],
                len(spec["files"]),
                size,
            )
        )

    if not paths:
        failures.append("no review problems found under src/problems")
    print("Checked %d reviews." % len(paths))
    return failures


# ------------------------------------------------------------------ fixtures

BEFORE = "\n".join("def unchanged_%d():\n    return %d\n" % (n, n) for n in range(10))

# A new file of 60 lines with five far apart, single line issues.
NEW = "\n".join("value_%d = compute(%d)" % (n, n) for n in range(60)) + "\n"


def good_spec():
    def issue(n, severity="major"):
        return {
            "id": "issue-%d" % n,
            "file": "app/new.py",
            "anchor": "value_%d = compute(%d)" % (n * 10, n * 10),
            "severity": severity,
            "title": "Something breaks",
            "explanation": "<p>It breaks.</p>",
            "fix": "value = fixed()",
        }

    return {
        "title": "A PR",
        "author": "someone",
        "description": "<p>Does a thing.</p>",
        "files": [
            {"path": "app/old.py", "before": BEFORE, "after": BEFORE + "\nadded = True\n"},
            {"path": "app/new.py", "before": "", "after": NEW},
        ],
        "issues": [issue(1, "critical"), issue(2), issue(3), issue(4, "minor"), issue(5)],
    }


def broken(change):
    spec = good_spec()
    change(spec)
    return spec


def _set(path, value):
    def change(spec):
        target = spec
        for key in path[:-1]:
            target = target[key]
        target[path[-1]] = value

    return change


# Each fixture is written to trip exactly one rule.
FIXTURES = {
    "anchor": _set(("issues", 0, "anchor"), "value_1"),  # matches value_1 and value_10 to value_19
    "unchanged-line": lambda spec: spec["issues"].__setitem__(
        0, dict(spec["issues"][0], file="app/old.py", anchor="def unchanged_3():")
    ),
    "duplicate-id": _set(("issues", 1, "id"), "issue-1"),
    "issue-count": lambda spec: spec["issues"].pop(),
    "no-critical": _set(("issues", 0, "severity"), "major"),
    "unknown-file": _set(("issues", 2, "file"), "app/elsewhere.py"),
    "severity": _set(("issues", 2, "severity"), "blocker"),
    "extra": _set(("issues", 4, "extra"), 30),
    "overlap": lambda spec: spec["issues"][1].update(anchor="value_12 = compute(12)"),
    "text": _set(("issues", 3, "title"), "two\nlines"),
    "files": lambda spec: spec["files"].extend(
        [
            {"path": "a.py", "before": "", "after": "a = 1\n"},
            {"path": "b.py", "before": "", "after": "b = 1\n"},
        ]
    ),
    "size": _set(("files", 1, "after"), NEW * 3),
}


def check_parser():
    """The parser reads strings the way the browser does."""
    source = (
        "import oldFile from './x/before/a.py?raw'\n"
        "const review: ReviewSpec = {\n"
        "  // a comment, with a brace {\n"
        "  title: 'it\\'s \\u0041',\n"
        '  files: [{ path: "a.py", before: oldFile, after: `line\\none` }],\n'
        "  issues: [{ id: 'x', extra: 1_0, anchor: 'a\\\\b' }],\n"
        "}\n"
    )
    spec = parse_spec(source)
    problems = []
    if spec["title"] != "it's A":
        problems.append("parser: escapes decoded to %r" % spec["title"])
    if spec["files"][0]["after"] != "line\none":
        problems.append("parser: template literal decoded to %r" % spec["files"][0]["after"])
    before = spec["files"][0]["before"]
    if not isinstance(before, Raw) or before.target != "./x/before/a.py":
        problems.append("parser: a ?raw import did not resolve")
    if spec["issues"][0]["extra"] != 10 or spec["issues"][0]["anchor"] != "a\\b":
        problems.append("parser: read %r" % spec["issues"][0])
    try:
        parse_spec(source.replace("`line\\none`", "`${x}`"))
        problems.append("parser: accepted a template substitution it cannot evaluate")
    except ParseError:
        pass
    return problems


def check_rules_still_bite():
    problems = []
    clean = check_spec(good_spec())
    if clean:
        problems.append("the good fixture should pass, got %s" % clean)
    for rule, change in sorted(FIXTURES.items()):
        fired = {name for name, _message in check_spec(broken(change))}
        if rule not in fired:
            problems.append(
                "rule %s no longer fires on a spec written to trip it (saw: %s)"
                % (rule, ", ".join(sorted(fired)) or "nothing")
            )
    print("Fired %d rules against deliberately broken specs." % len(FIXTURES))
    return problems


def main():
    failures = check_problems() + check_parser() + check_rules_still_bite()
    if failures:
        print()
        for line in failures:
            print("- " + line)
        raise SystemExit("%d review problem(s)" % len(failures))
    print("Every anchor lands once, on a line the PR changed, and every rule still bites.")


main()
