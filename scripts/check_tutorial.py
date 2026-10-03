"""Hold every tutorial to the shape a guided problem needs.

A tutorial is a problem whose levels are steps: small, gated, and carrying the
teaching prose the other categories put in one statement at the top. The rules
below are what stops a three level problem from being relabelled a tutorial, and
what stops `why` and `reveal` from leaking into categories that never render
them.

Two kinds of tutorial. A banded one builds code up, one band of stubs per step,
and its reveal inserts a band from the reference, so starter and reference have
to carry the same markers. An unbanded one fixes code down and is a debugging
round with a guide rail, so the debug track's rules apply to it too and are
imported from check_debug rather than copied.

    py scripts/check_tutorial.py
"""

import glob
import importlib.util
import json
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")
PROBLEMS = os.path.join(ROOT, "src", "problems")

spec = importlib.util.spec_from_file_location(
    "check_debug", os.path.join(HERE, "check_debug.py")
)
check_debug = importlib.util.module_from_spec(spec)
spec.loader.exec_module(check_debug)

failures = []

MIN_STEPS = 5

BAND = re.compile(r"^[ \t]*#[ \t]*-*[ \t]*level[ \t]+(\d+)[ \t]*-*[ \t]*$", re.I)
LEVEL_BLOCK = re.compile(r"levels:\s*\[(.*?)\n\s*\],", re.S)
LEVEL_ENTRY = re.compile(r"\blevel:\s*(\d+)")
FIELD = re.compile(r"\b(why|reveal|title|description):\s*(`|'|\")")


def _closing(text, start, quote):
    """The index of the delimiter that closes the one opened at start, or None.

    A backslash escapes the next character, including the delimiter itself.
    A template literal can span many lines, so this does not stop at a
    newline the way a single or double quoted string would in valid source.
    """
    i = start
    while i < len(text):
        ch = text[i]
        if ch == "\\":
            i += 2
            continue
        if ch == quote:
            return i
        i += 1
    return None


def read(path):
    with open(path, encoding="utf-8") as handle:
        return handle.read()


def bands(source):
    """Every band marker's level, in file order."""
    return [int(m.group(1)) for m in (BAND.match(line) for line in source.splitlines()) if m]


def level_entries(meta):
    """Each level object in a .ts file, as raw text, keyed by its level number.

    Parsed with a regex rather than a TypeScript parser because this script is
    the only reader and the shape is authored by hand in a fixed style. A level
    object that does not match is reported rather than skipped.
    """
    block = LEVEL_BLOCK.search(meta)
    if not block:
        return {}
    found = {}
    depth = 0
    current = []
    for chunk in block.group(1).split("\n"):
        opens = chunk.count("{")
        closes = chunk.count("}")
        if depth == 0 and opens:
            current = []
        depth += opens - closes
        current.append(chunk)
        if depth == 0 and current:
            text = "\n".join(current)
            number = LEVEL_ENTRY.search(text)
            if number:
                found[int(number.group(1))] = text
            current = []
    return found


def top_level_values(text):
    """Each field's raw value, keyed by name, counting only the real top level key.

    A single walk over the text, using the same delimiter and escape rules as
    _closing for every string it meets. Whenever a string is found, whether it
    is a tracked field's value or some other key's (goal, statement, the level
    number's quote if any), the whole span from its opening delimiter to its
    closing one is consumed in one jump. Nothing inside a value is ever handed
    back to the scan, so a name like "title:" turning up inside another
    field's own prose (its reveal describing an object literal, say) is never
    read as a second key: by the time that text would be reached, it has
    already been skipped as part of the value that contains it.
    """
    found = {}
    i = 0
    n = len(text)
    while i < n:
        match = FIELD.match(text, i)
        if match:
            name, quote = match.group(1), match.group(2)
            start = match.end()
            end = _closing(text, start, quote)
            if end is None:
                break
            found[name] = text[start:end]
            i = end + 1
            continue
        if text[i] in "'\"`":
            end = _closing(text, i + 1, text[i])
            i = (end + 1) if end is not None else n
            continue
        i += 1
    return found


def fields_present(text):
    """Field names that are present with actual content, not just a delimiter pair.

    ``why: `` `` and ``title: ''`` both match FIELD, but there is nothing
    between the delimiters for a learner to ever read, so neither counts.
    """
    return {name for name, value in top_level_values(text).items() if value.strip()}


def slugs_in(folder):
    found = []
    for path in glob.glob(os.path.join(PROBLEMS, folder, "*.tests.json")):
        found.append(os.path.basename(path)[: -len(".tests.json")])
    return sorted(found)


# ---------------------------------------------------------------- self-tests

GOOD_LEVELS = """
  levels: [
    {
      level: 1,
      title: 'One',
      goal: 'g',
      description: 'd',
      statement: `<p>s</p>`,
      why: `<p>w</p>`,
      reveal: `<p>r</p>`,
    },
    {
      level: 2,
      title: 'Two',
      goal: 'g',
      description: 'd',
      statement: `<p>s</p>`,
      why: `<p>w</p>`,
      reveal: `<p>r</p>`,
    },
  ],
"""

# Authored HTML is prose, not code, and prose has punctuation: brackets and
# braces show up inside the template literals for real reasons (an inline
# example, a described object literal, a bit of JSX-looking markup quoted for
# the reader). The parser walks braces to find where a level object ends, so
# a level whose HTML carries its own `{`/`}` or a `]` followed by a comma has
# to still parse as one level with every field, or the parser is only safe
# for HTML that happens to avoid punctuation, which authored prose will not.
PUNCTUATED_LEVELS = """
  levels: [
    {
      level: 1,
      title: 'One',
      goal: 'g',
      description: 'd',
      statement: `<p>Say {"count": 1} then a list [1, 2], done.</p>`,
      why: `<p>Because <code>{items}</code> maps to [a, b], see?</p>`,
      reveal: `<p>Return {value: 1}, not [value, 1].</p>`,
    },
    {
      level: 2,
      title: 'Two',
      goal: 'g',
      description: 'd',
      statement: `<p>Nested braces: {"a": {"b": 1}} and a trailing ] token.</p>`,
      why: `<p>w</p>`,
      reveal: `<p>r</p>`,
    },
  ],
"""


EMPTY_FIELD_LEVELS = """
  levels: [
    {
      level: 1,
      title: 'One',
      goal: 'g',
      description: 'd',
      statement: `<p>s</p>`,
      why: ``,
      reveal: `   `,
    },
    {
      level: 2,
      title: '',
      goal: 'g',
      description: 'd',
      statement: `<p>s</p>`,
      why: `<p>w</p>`,
      reveal: `<p>r</p>`,
    },
  ],
"""


# A key name that recurs inside another field's own prose has to stay inert.
# Level 1's top level title is genuinely empty, but its reveal's HTML happens
# to describe an object literal that itself reads as "title: 'X'". Level 2 is
# the mirror: title is genuinely populated, and reveal separately mentions
# "title:" in prose too, so the fix must not overcorrect into ignoring a real
# value just because the name shows up again elsewhere.
NESTED_KEY_LEVELS = """
  levels: [
    {
      level: 1,
      title: '',
      goal: 'g',
      description: 'd',
      statement: `<p>s</p>`,
      why: `<p>w</p>`,
      reveal: `<p>See { title: 'X' } example.</p>`,
    },
    {
      level: 2,
      title: 'Real Title',
      goal: 'g',
      description: 'd',
      statement: `<p>s</p>`,
      why: `<p>w</p>`,
      reveal: `<p>See { title: 'Y' } inside prose too.</p>`,
    },
  ],
"""


def check_parser():
    """The level parser has to find every level and every field on it."""
    found = level_entries(GOOD_LEVELS)
    if sorted(found) != [1, 2]:
        failures.append("the level parser should find levels [1, 2], got {}".format(sorted(found)))
        return
    for number, text in found.items():
        missing = {"why", "reveal", "title", "description"} - fields_present(text)
        if missing:
            failures.append("level {} should have every field, missing {}".format(number, sorted(missing)))

    """A field present as an empty or whitespace only pair of delimiters does not count.

    ``why: `` `` and ``title: ''`` both match a naive "name, then a quote"
    regex, but there is nothing a learner would ever read there. A blank
    panel is not teaching prose, so it has to fail the same way a missing
    field does.
    """
    empty = level_entries(EMPTY_FIELD_LEVELS)
    if sorted(empty) != [1, 2]:
        failures.append(
            "the level parser should find levels [1, 2] in the empty-field fixture, got {}".format(
                sorted(empty)
            )
        )
    else:
        if "why" in fields_present(empty[1]):
            failures.append("an empty why (``) should not count as present")
        if "reveal" in fields_present(empty[1]):
            failures.append("a whitespace only reveal should not count as present")
        if "title" in fields_present(empty[2]):
            failures.append("an empty title ('') should not count as present")

    """A key name that recurs inside another field's own value is not a key.

    finditer alone cannot tell a real top level key from the same name
    turning up again inside another field's quoted or backtick prose, so a
    field scan that just unions every match is exactly the bug the
    non-empty check was meant to close. It has to name the real key and
    ignore the rest.
    """
    nested = level_entries(NESTED_KEY_LEVELS)
    if sorted(nested) != [1, 2]:
        failures.append(
            "the level parser should find levels [1, 2] in the nested-key fixture, got {}".format(
                sorted(nested)
            )
        )
    else:
        if "title" in fields_present(nested[1]):
            failures.append(
                "an empty top level title should not count as present just because reveal's "
                "prose mentions title:"
            )
        if "title" not in fields_present(nested[2]):
            failures.append(
                "a populated top level title should still count as present even when reveal's "
                "prose also mentions title:"
            )

    """A level missing why is reported, not skipped."""
    stripped = GOOD_LEVELS.replace("      why: `<p>w</p>`,\n", "", 1)
    first = level_entries(stripped).get(1, "")
    if "why" in fields_present(first):
        failures.append("a level with no why should not report one")

    """Band markers are read off the source in file order."""
    banded = "class A:\n    pass\n\n# ---- level 2 ----\n    pass\n\n# ---- level 3 ---\n"
    if bands(banded) != [2, 3]:
        failures.append("band markers should read as [2, 3], got {}".format(bands(banded)))
    if bands("class A:\n    pass\n") != []:
        failures.append("an unbanded source should report no bands")

    """Braces and brackets inside authored HTML must not confuse the parser.

    A level object's boundary is found by counting braces line by line, and a
    template literal full of prose can carry its own `{`, `}`, and `]`. If the
    parser lost count here it would either merge both levels into one entry or
    split level 1 early, and either way a level would silently vanish. A parser
    that finds zero levels on a file like this would make every other rule in
    this script pass vacuously, so this is checked, not assumed.
    """
    punctuated = level_entries(PUNCTUATED_LEVELS)
    if sorted(punctuated) != [1, 2]:
        failures.append(
            "the level parser should survive HTML punctuation and find [1, 2], got {}".format(
                sorted(punctuated)
            )
        )
    else:
        for number, text in punctuated.items():
            missing = {"why", "reveal", "title", "description"} - fields_present(text)
            if missing:
                failures.append(
                    "level {} with punctuated HTML should have every field, missing {}".format(
                        number, sorted(missing)
                    )
                )


# ----------------------------------------------------------------- problems

def tutorial_slugs():
    return slugs_in("tutorial")


def check_problems():
    folder = os.path.join(PROBLEMS, "tutorial")
    for slug in tutorial_slugs():
        meta = read(os.path.join(folder, slug + ".ts"))
        tests = json.loads(read(os.path.join(folder, slug + ".tests.json")))
        # The bands and the BUGS manifest below are read the Python way, and
        # the escape hatch splices Python bands. A tutorial that ships only
        # JavaScript still gets the step, hint and case checks.
        python = os.path.exists(os.path.join(folder, slug + ".reference.py"))
        starter = read(os.path.join(folder, slug + ".starter.py")) if python else ""
        reference = read(os.path.join(folder, slug + ".reference.py")) if python else ""

        if "category: 'tutorial'" not in meta:
            failures.append("{}: lives in tutorial/ but is not category tutorial".format(slug))
            continue

        levels = level_entries(meta)
        if len(levels) < MIN_STEPS:
            failures.append(
                "{}: {} steps, a tutorial needs at least {}. Fewer than that is a "
                "tiered problem wearing a badge".format(slug, len(levels), MIN_STEPS)
            )

        for number in sorted(levels):
            missing = {"why", "reveal", "title", "description"} - fields_present(levels[number])
            if missing:
                failures.append(
                    "{}: step {} is missing {}".format(slug, number, ", ".join(sorted(missing)))
                )

        if "hints: []" not in meta:
            failures.append(
                "{}: a tutorial's steps are its hints, so hints must be empty".format(slug)
            )

        by_level = {}
        for case in tests:
            by_level.setdefault(case["level"], []).append(case)
        for number in sorted(levels):
            at = by_level.get(number, [])
            if not at:
                failures.append(
                    "{}: step {} has no test case, so it can never be cleared "
                    "and the tutorial locks there".format(slug, number)
                )
                continue
            if not any(case.get("sample") for case in at):
                failures.append(
                    "{}: step {} has no sample case, so a learner gets nothing worked "
                    "for them before they have to clear it".format(slug, number)
                )

        if not python:
            continue

        starter_bands = bands(starter)
        if starter_bands:
            reference_bands = bands(reference)
            if starter_bands != reference_bands:
                failures.append(
                    "{}: starter bands {} but reference bands {}. The escape hatch "
                    "inserts a band from the reference, so they have to match".format(
                        slug, starter_bands, reference_bands
                    )
                )
        else:
            # Unbanded means fix-up, which is a debugging round with a guide rail.
            names = check_debug.declared_bugs(reference)
            if not names:
                failures.append(
                    "{}: an unbanded tutorial is a fix-up, so its reference needs a "
                    "BUGS manifest".format(slug)
                )
                continue
            if check_debug.declared_bugs(starter):
                failures.append("{}: the starter ships BUGS already filled in".format(slug))
            if "NotImplementedError" in starter:
                failures.append(
                    "{}: a fix-up starter is a working implementation, not stubs".format(slug)
                )
            got = check_debug.report(starter, reference)
            if not got.get("ok"):
                failures.append("{}: {}".format(slug, got.get("error")))
                continue
            if got.get("touched") != names:
                failures.append(
                    "{}: BUGS names {} but the diff touches {}".format(
                        slug, names, got.get("touched")
                    )
                )
            if got.get("rewritten"):
                failures.append("{}: the reference reads as a rewrite of its own starter".format(slug))
            graded = [case for case in tests if case["input"].strip() != "Declare"]
            regressions = [case for case in graded if case.get("regression")]
            if len(regressions) * 3 < len(graded):
                failures.append(
                    "{}: only {} of {} cases are regressions, needs a third".format(
                        slug, len(regressions), len(graded)
                    )
                )


# ------------------------------------------------------- every other category

def check_no_leaks():
    """why and reveal render nowhere but a tutorial, so they belong nowhere else."""
    folders = sorted(
        name
        for name in os.listdir(PROBLEMS)
        if name != "tutorial" and os.path.isdir(os.path.join(PROBLEMS, name))
    )
    for folder in folders:
        for slug in slugs_in(folder):
            path = os.path.join(PROBLEMS, folder, slug + ".ts")
            if not os.path.exists(path):
                continue
            meta = read(path)
            for number, text in level_entries(meta).items():
                leaked = {"why", "reveal"} & fields_present(text)
                if leaked:
                    failures.append(
                        "{}: level {} defines {}, which only a tutorial renders".format(
                            slug, number, ", ".join(sorted(leaked))
                        )
                    )


if __name__ == "__main__":
    check_parser()
    check_problems()
    check_no_leaks()

    if failures:
        for line in failures:
            print("FAIL " + line)
        raise SystemExit("{} problem(s) with the tutorial track".format(len(failures)))

    print("tutorial track checks passed")
