"""Report what each difficulty tag is actually sitting on, and catch the one
failure mode this app already had: rating a whole category the same way.

Every pattern drill used to be tagged Easy and every classic or icf problem
Medium or Hard, so the tag carried no information beyond the category badge
already next to it. The Easy problems were the ones handing the solver a bare
interface, twenty stubs and a judge that injects a foreign class, while the
Hard ones were long but led you through four levels.

There is no formula here that could settle a rating. This prints the signals
next to the tag so a wrong one is obvious, and it fails on three things: a
category where every problem carries the same difficulty, a group that does not
run easiest first, and a problem rated below LeetCode's own tag for a question
one of its core levels asks.

    py scripts/check_difficulty.py
"""

import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from check_budget import LEVEL, LEVELS_START, TOP_KEY  # noqa: E402
from problem_files import source  # noqa: E402

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "problems")

ORDER = {"Easy": 0, "Medium": 1, "Hard": 2, "Advanced": 3}

# LeetCode's own tag for every question a level description names. A new number
# has to be added here, so nobody rates a level without looking the tag up.
LEETCODE = {
    "Easy": (
        "1 20 121 125 136 202 243 339 349 350 387 408 543 680 703 1200 1221"
    ),
    "Medium": (
        "3 8 11 15 18 36 45 55 56 57 63 64 79 98 103 117 122 142 151 186 198 199 200 "
        "207 210 213 215 221 227 244 245 253 287 314 322 340 364 394 437 494 503 "
        "518 621 636 694 695 739 740 743 767 787 934 945 973 1249 1268 1626 1797 "
        "2385 2895"
    ),
    "Hard": (
        "23 37 42 76 85 188 212 224 305 329 358 716 772 987 1216 1526 1944 1964 "
        "920 2402 2926"
    ),
}
LEETCODE_TAG = {int(number): tag for tag, numbers in LEETCODE.items() for number in numbers.split()}
LEETCODE_NAMED = re.compile(r"LeetCode (\d+)(?: and (\d+))?")

# Phrasing of the requirement that the judge supplies a class inheriting from
# nothing the solver wrote. That constraint is most of what makes the pattern
# drills hard, so it belongs in the report.
FOREIGN = re.compile(
    r"deciding requirement|judge (adds|installs|supplies|brings|inserts|registers|puts)",
    re.IGNORECASE,
)


def read(path):
    with open(path, encoding="utf-8") as handle:
        return handle.read()


REVIEW = re.compile(r"^  category: 'review',$", re.M)
# An output quiz runs no starter or reference and has no tests.json either.
QUIZ = re.compile(r"= defineQuiz\(")
# Nor does a system design round: it is written stages and a self-check.
DESIGN = re.compile(r"= defineSystemDesign\(")


def discover():
    found = []
    for folder, _dirs, files in os.walk(ROOT):
        for name in files:
            if name.endswith(".tests.json"):
                found.append((folder, name[: -len(".tests.json")]))
            # A review runs no code, so it has no tests.json, but its rating
            # still belongs in the ramp and the spread.
            elif name.endswith(".ts") and (
                REVIEW.search(read(os.path.join(folder, name)))
                or QUIZ.search(read(os.path.join(folder, name)))
                or DESIGN.search(read(os.path.join(folder, name)))
            ):
                found.append((folder, name[: -len(".ts")]))
    return sorted(found, key=lambda item: item[1])


def core_leetcode(meta):
    """The LeetCode numbers named in the descriptions of the core levels."""
    start = LEVELS_START.search(meta)
    if not start:
        return []
    end = TOP_KEY.search(meta, start.end())
    region = meta[start.end(): end.start() if end else len(meta)]
    marks = list(LEVEL.finditer(region))
    found = []
    for index, mark in enumerate(marks):
        chunk = region[mark.end(): marks[index + 1].start() if index + 1 < len(marks) else len(region)]
        if re.search(r"^%sstretch: true,$" % mark.group(1), chunk, re.M):
            continue
        line = re.search(r"^%sdescription:\s*(.+)$" % mark.group(1), chunk, re.M)
        for pair in LEETCODE_NAMED.findall(line.group(1) if line else ""):
            found.extend(int(number) for number in pair if number)
    return found


def check_leetcode(rows):
    """A core level that is a LeetCode question keeps at least LeetCode's tag."""
    problems = []
    for row in rows:
        for number in row["leetcode"]:
            tag = LEETCODE_TAG.get(number)
            if tag is None:
                problems.append("%s names LeetCode %d, which LEETCODE does not list" % (row["slug"], number))
            elif ORDER[tag] > ORDER[row["difficulty"]]:
                problems.append(
                    "%s is rated %s but a core level is LeetCode %d, which is %s"
                    % (row["slug"], row["difficulty"], number, tag)
                )
    return problems


def signals(folder, slug):
    meta = read(os.path.join(folder, slug + ".ts"))
    # A review or an output quiz has no starter, reference or suite, so its
    # code signals are zero.
    is_review = bool(REVIEW.search(meta)) or bool(QUIZ.search(meta)) or bool(DESIGN.search(meta))
    # Python first, else JavaScript: the signals are counted on whichever the
    # problem ships, and a problem that ships both is counted on its Python.
    starter = "" if is_review else source(folder, slug, "starter")[1]
    reference = "" if is_review else source(folder, slug, "reference")[1]
    tests = [] if is_review else json.loads(read(os.path.join(folder, slug + ".tests.json")))

    return {
        # The declared slug, not the file name. One problem's file is named
        # overheat-controller while its slug is overheat-prevention-controller,
        # and the display order is keyed on the slug.
        "slug": re.search(r"slug: '([^']+)'", meta).group(1),
        "file": slug,
        "difficulty": re.search(r"difficulty: '([^']+)'", meta).group(1),
        "category": re.search(r"category: '([^']+)'", meta).group(1),
        "group": re.search(r"group: '([^']+)'", meta).group(1),
        "stubs": len(re.findall(r"NotImplementedError|Error\('Not implemented'\)", starter)),
        "classes": len(re.findall(r"^class ", reference, re.M)),
        "ref_loc": len(
            [
                line
                for line in reference.splitlines()
                if line.strip() and not line.strip().startswith(("#", "//"))
            ]
        ),
        "levels": len({test["level"] for test in tests}),
        "foreign": bool(FOREIGN.search(meta)),
        "leetcode": core_leetcode(meta),
    }


def display_order():
    """The problems array in index.ts, which is what the list page shows."""
    source = read(os.path.join(ROOT, "index.ts"))
    head = "export const problems: Problem[] = ["
    # The declaration itself contains "Problem[]", so start looking for the
    # closing bracket after the opening one.
    start = source.index(head) + len(head)
    body = source[start : source.index("]", start)]

    slug_of = {}
    # Walked all the way down, since output quizzes sit in javascript/quiz/.
    for folder, _dirs, files in os.walk(ROOT):
        if os.path.samefile(folder, ROOT):
            continue
        for entry in files:
            if not entry.endswith(".ts"):
                continue
            text = read(os.path.join(folder, entry))
            found = re.search(r"export const (\w+): Problem", text)
            slug = re.search(r"slug: '([^']+)'", text)
            if found and slug:
                slug_of[found.group(1)] = slug.group(1)

    order = []
    for line in body.splitlines():
        name = line.strip().rstrip(",")
        if name.isidentifier() and name in slug_of:
            order.append(slug_of[name])
    return order


def check_ramp(rows):
    """Inside a topic group, the list has to run easiest first.

    A learner works down the list. Meeting a Hard problem before the Easy one
    two rows below it is the difference between a path and a pile.
    """
    by_slug = {row["slug"]: row for row in rows}
    order = display_order()

    missing = [row["slug"] for row in rows if row["slug"] not in order]
    problems = ["%s is not in the problems array" % slug for slug in missing]

    seen = {}
    for slug in order:
        row = by_slug.get(slug)
        if row is None:
            continue
        seen.setdefault(row["group"], []).append(row)

    for group, members in seen.items():
        ranks = [ORDER[member["difficulty"]] for member in members]
        if ranks != sorted(ranks):
            listed = " then ".join(
                "%s (%s)" % (member["slug"], member["difficulty"]) for member in members
            )
            problems.append("group %s does not run easiest first: %s" % (group, listed))
    return problems


def main():
    rows = [signals(folder, slug) for folder, slug in discover()]
    rows.sort(key=lambda row: (ORDER[row["difficulty"]], -row["stubs"]))

    print(
        "{:<10}{:<12}{:<38}{:>6}{:>5}{:>8}{:>4}  {}".format(
            "diff", "cat", "slug", "stubs", "cls", "refLOC", "lv", "foreign class"
        )
    )
    for row in rows:
        print(
            "{:<10}{:<12}{:<38}{:>6}{:>5}{:>8}{:>4}  {}".format(
                row["difficulty"],
                row["category"],
                row["slug"],
                row["stubs"],
                row["classes"],
                row["ref_loc"],
                row["levels"],
                "yes" if row["foreign"] else "-",
            )
        )

    spread = {}
    for row in rows:
        spread.setdefault(row["category"], set()).add(row["difficulty"])

    counts = {}
    for row in rows:
        counts[row["difficulty"]] = counts.get(row["difficulty"], 0) + 1
    print(
        "\n{} problems: {}".format(
            len(rows), ", ".join("%d %s" % (counts.get(level, 0), level.lower()) for level in ORDER)
        )
    )

    ramp = check_ramp(rows)
    if ramp:
        for line in ramp:
            print("- " + line)
        raise SystemExit("the problem list does not ramp")
    print("Every group runs easiest first.")

    low = check_leetcode(rows)
    if low:
        for line in low:
            print("- " + line)
        raise SystemExit("a problem is rated below LeetCode's own tag")
    print("No problem is rated below LeetCode's tag for a question it asks.")

    collapsed = [
        category
        for category, levels in spread.items()
        if len(levels) == 1 and sum(1 for row in rows if row["category"] == category) > 2
    ]
    if collapsed:
        for category in collapsed:
            print(
                "- every {} problem is tagged {}, so the tag says nothing the "
                "category badge does not".format(category, spread[category].pop())
            )
        raise SystemExit("difficulty has collapsed onto category")

    print("Difficulty varies inside every category.")


main()
