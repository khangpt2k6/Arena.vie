"""Report what each difficulty tag is actually sitting on, and catch the one
failure mode this app already had: rating a whole category the same way.

Every pattern drill used to be tagged Easy and every classic or icf problem
Medium or Hard, so the tag carried no information beyond the category badge
already next to it. The Easy problems were the ones handing the solver a bare
interface, twenty stubs and a judge that injects a foreign class, while the
Hard ones were long but led you through four levels.

There is no formula here that could settle a rating. This prints the signals
next to the tag so a wrong one is obvious, and it fails only on the collapse:
one category where every problem carries the same difficulty.

    py scripts/check_difficulty.py
"""

import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from problem_files import source  # noqa: E402

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "problems")

ORDER = {"Easy": 0, "Medium": 1, "Hard": 2}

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
        "{:<7}{:<9}{:<34}{:>6}{:>5}{:>8}{:>4}  {}".format(
            "diff", "cat", "slug", "stubs", "cls", "refLOC", "lv", "foreign class"
        )
    )
    for row in rows:
        print(
            "{:<7}{:<9}{:<34}{:>6}{:>5}{:>8}{:>4}  {}".format(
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
        "\n{} problems: {} easy, {} medium, {} hard".format(
            len(rows), counts.get("Easy", 0), counts.get("Medium", 0), counts.get("Hard", 0)
        )
    )

    ramp = check_ramp(rows)
    if ramp:
        for line in ramp:
            print("- " + line)
        raise SystemExit("the problem list does not ramp")
    print("Every group runs easiest first.")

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
