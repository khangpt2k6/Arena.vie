"""Hold every problem's time budget inside the band its difficulty implies.

`budgetMinutes` is what the countdown on the problem page starts at. It is
authored per problem rather than derived, because a four level simulation and a
one idea pattern drill can share a difficulty and still cost an hour apart.
The Hard band starts at 35 because the rating is about the hardest part, and one
sharp insight can fit a single interview slot.
Authored numbers drift, though, and a Hard problem quietly carrying 20 minutes
would put a countdown on screen that is wrong in the direction that makes
somebody feel slow.

So the rule is a band per difficulty rather than a formula: wide enough that
the judgement stays with whoever writes the problem, narrow enough that a
number in the wrong band is a failure rather than a nuance. Multiples of five
because the page shows "35 min" and 37 would be false precision about a guess.

A budget counts the core work only. A tiered problem can mark its last levels
`stretch: true`: parts a real round reveals but usually only talks through
before the clock runs out. Those levels stay judged and unlockable, but they
sit outside the budget, so the bands below are about core work as well.

Levels carry `minutes` too, and this script holds them to three rules:

- Every tiered problem outside the tutorials gives `minutes` on every level,
  each a positive multiple of five.
- The core levels add up to `budgetMinutes`, within five minutes.
- Stretch levels come after every core level, and level 1 is never stretch.

And one rule about size. A tiered problem whose reference runs past
MAX_CORE_LINES lines of code (blank lines, comments and docstrings left out)
must mark at least one stretch level. A candidate writes roughly 50 to 80
working lines in an hour once clarifying, talking and testing are paid for, so
a problem that size cannot be all core. The references are not split by level,
so the whole file is measured.

    py scripts/check_budget.py
"""

import os
import re
import sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "problems")

# Lower and upper bound, inclusive.
BANDS = {
    "Easy": (15, 30),
    "Medium": (30, 50),
    "Hard": (35, 90),
    "Advanced": (45, 90),
}

# An output quiz is one snippet to read, so it is minutes rather than a round.
QUIZ_BANDS = {
    "Easy": (5, 10),
    "Medium": (5, 15),
    "Hard": (10, 20),
    "Advanced": (15, 20),
}
QUIZ = re.compile(r"= defineQuiz\(")

# A system design round is one interview slot, and the real ones run 45 to 60
# minutes whatever the prompt, so the band is the slot rather than the rating.
DESIGN_BANDS = {
    "Easy": (40, 50),
    "Medium": (45, 60),
    "Hard": (50, 60),
    "Advanced": (55, 60),
}
DESIGN = re.compile(r"= defineSystemDesign\(")

STEP = 5

# A tiered reference longer than this has to mark a stretch level.
MAX_CORE_LINES = 90
# How far the core levels' minutes may sit from the budget.
LEVEL_SLACK = 5

SLUG = re.compile(r"^  slug: '([^']+)',$", re.M)
DIFFICULTY = re.compile(r"^  difficulty: '([^']+)',$", re.M)
BUDGET = re.compile(r"^  budgetMinutes: (-?\d+),$", re.M)


TIERED_CATEGORY_EXEMPT = re.compile(r"^  category: 'tutorial',$", re.M)
# A classic design problem is a part and its follow-up. The real round always
# gets to the follow-up, so neither part can be stretch, and the two together
# are sized like the one sitting the problem was before it was split.
TWO_PART = re.compile(r"^  category: 'classic',$", re.M)
LEVELS_START = re.compile(r"^  levels: \[$", re.M)
TOP_KEY = re.compile(r"^  [A-Za-z]+:", re.M)
LEVEL = re.compile(r"^( +)level: (\d+),$", re.M)


def levels_of(text):
    """[(level, minutes or None, stretch)] parsed from the `levels` array."""
    start = LEVELS_START.search(text)
    if not start:
        return []
    end = TOP_KEY.search(text, start.end())
    region = text[start.end(): end.start() if end else len(text)]
    marks = list(LEVEL.finditer(region))
    found = []
    for index, mark in enumerate(marks):
        indent = mark.group(1)
        chunk = region[mark.end(): marks[index + 1].start() if index + 1 < len(marks) else len(region)]
        minutes = re.search(r"^%sminutes: (\d+),$" % indent, chunk, re.M)
        stretch = re.search(r"^%sstretch: true,$" % indent, chunk, re.M)
        found.append((int(mark.group(2)), int(minutes.group(1)) if minutes else None, bool(stretch)))
    return found


def code_lines(text, python):
    """Lines of code: no blank lines, no comment lines, no docstrings."""
    count = 0
    open_doc = None
    in_block = False
    for raw in text.splitlines():
        line = raw.strip()
        if not line:
            continue
        if python:
            if open_doc:
                if open_doc in line:
                    open_doc = None
                continue
            quote = re.match(r"^[rbuf]*(\"\"\"|''')", line)
            if quote:
                if quote.group(1) not in line[quote.end():]:
                    open_doc = quote.group(1)
                continue
            if line.startswith("#"):
                continue
        else:
            if in_block:
                if "*/" in line:
                    in_block = False
                continue
            if line.startswith("/*"):
                in_block = "*/" not in line
                continue
            if line.startswith("//"):
                continue
        count += 1
    return count


def reference_lines(path):
    """Code lines in the problem's reference, Python first. None when it has none."""
    base = os.path.splitext(path)[0]
    for ext, python in ((".py", True), (".js", False)):
        candidate = base + ".reference" + ext
        if os.path.exists(candidate):
            return code_lines(read(candidate), python)
    return None


def check_levels(slug, text, path, budget, failures, notes):
    levels = levels_of(text)
    if len(levels) < 2 or TIERED_CATEGORY_EXEMPT.search(text):
        return
    given = [minutes for _, minutes, _ in levels if minutes is not None]
    if len(given) != len(levels):
        missing = [str(level) for level, minutes, _ in levels if minutes is None]
        failures.append(
            "%s: level(s) %s have no minutes. A tiered problem gives the "
            "suggested minutes on every level." % (slug, ", ".join(missing))
        )
    for level, minutes, _ in levels:
        if minutes is not None and (minutes <= 0 or minutes % STEP):
            failures.append("%s: level %d has %d minutes, not a positive multiple of %d." % (slug, level, minutes, STEP))

    seen_stretch = False
    for level, _, stretch in levels:
        if stretch and level == 1:
            failures.append("%s: level 1 is marked stretch. The first level is always core." % slug)
        if seen_stretch and not stretch:
            failures.append(
                "%s: level %d is core but comes after a stretch level. Levels unlock "
                "in order, so every stretch level goes last." % (slug, level)
            )
        seen_stretch = seen_stretch or stretch

    if len(given) == len(levels):
        core = sum(minutes for _, minutes, stretch in levels if not stretch)
        if abs(core - budget) > LEVEL_SLACK:
            failures.append(
                "%s: the core levels add up to %d minutes but budgetMinutes is %d. "
                "The budget counts core levels only, so the two must agree within %d."
                % (slug, core, budget, LEVEL_SLACK)
            )

    size = reference_lines(path)
    stretched = [level for level, _, stretch in levels if stretch]
    if size is not None and size > MAX_CORE_LINES and not stretched and not TWO_PART.search(text):
        failures.append(
            "%s: the reference is %d lines of code, over %d, and no level is "
            "marked stretch. That is more than an hour's typing; mark the later "
            "levels stretch: true or cut the problem down." % (slug, size, MAX_CORE_LINES)
        )
    notes.append(
        "%-32s ref %s lines, levels %s"
        % (
            slug,
            size if size is not None else "-",
            " ".join(
                "%d:%s%s" % (level, minutes if minutes is not None else "?", "s" if stretch else "")
                for level, minutes, stretch in levels
            ),
        )
    )


def read(path):
    with open(path, encoding="utf-8") as handle:
        return handle.read()


def discover():
    for folder, _dirs, files in os.walk(ROOT):
        for name in sorted(files):
            # rook.ts is the agent's script for a round and repeats the slug of its meta.ts.
            if not name.endswith(".ts") or name.endswith(".d.ts") or name == "rook.ts":
                continue
            path = os.path.join(folder, name)
            text = read(path)
            slug = SLUG.search(text)
            if slug:
                yield slug.group(1), path, text


def main():
    problems = sorted(discover())
    if not problems:
        print("No problems found.", file=sys.stderr)
        return 1

    failures = []
    rows = []
    notes = []

    for slug, path, text in problems:
        difficulty = DIFFICULTY.search(text)
        budget = BUDGET.search(text)
        where = os.path.relpath(path, os.path.join(ROOT, "..", ".."))

        if not difficulty:
            failures.append("%s (%s): no difficulty" % (slug, where))
            continue
        if not budget:
            failures.append(
                "%s (%s): no budgetMinutes. Every problem needs one; the "
                "countdown has nothing to start at without it." % (slug, where)
            )
            continue

        rating = difficulty.group(1)
        minutes = int(budget.group(1))
        bands = QUIZ_BANDS if QUIZ.search(text) else DESIGN_BANDS if DESIGN.search(text) else BANDS
        low, high = bands.get(rating, (0, 0))

        if rating not in BANDS:
            failures.append("%s: unknown difficulty %r" % (slug, rating))
        elif not low <= minutes <= high:
            failures.append(
                "%s: %s is rated %s, whose band is %d-%d minutes, but carries "
                "%d. Either the budget is wrong or the rating is."
                % (slug, where, rating, low, high, minutes)
            )
        elif minutes % STEP:
            failures.append(
                "%s: %d is not a multiple of %d. The page shows this as a round "
                "number of minutes." % (slug, minutes, STEP)
            )

        check_levels(slug, text, path, minutes, failures, notes)
        rows.append((rating, minutes, slug))

    rows.sort(key=lambda row: (list(BANDS).index(row[0]), -row[1], row[2]))
    for rating, minutes, slug in rows:
        print("%-8s %3d min  %s" % (rating, minutes, slug))
    print("\nTiered problems (minutes per level, s = stretch):")
    for line in notes:
        print("  " + line)

    if failures:
        print("", file=sys.stderr)
        for line in failures:
            print(" - %s" % line, file=sys.stderr)
        print("\n%d budget problem(s)." % len(failures), file=sys.stderr)
        return 1

    total = sum(row[1] for row in rows)
    print(
        "\nChecked %d budgets. Every one sits in its difficulty's band. "
        "The whole set is %d minutes, about %.1f hours."
        % (len(rows), total, total / 60.0)
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
