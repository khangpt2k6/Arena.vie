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


def discover():
    found = []
    for folder, _dirs, files in os.walk(ROOT):
        for name in files:
            if name.endswith(".tests.json"):
                found.append((folder, name[: -len(".tests.json")]))
    return sorted(found, key=lambda item: item[1])


def signals(folder, slug):
    meta = read(os.path.join(folder, slug + ".ts"))
    starter = read(os.path.join(folder, slug + ".starter.py"))
    reference = read(os.path.join(folder, slug + ".reference.py"))
    tests = json.loads(read(os.path.join(folder, slug + ".tests.json")))

    return {
        "slug": slug,
        "difficulty": re.search(r"difficulty: '([^']+)'", meta).group(1),
        "category": re.search(r"category: '([^']+)'", meta).group(1),
        "stubs": len(re.findall(r"NotImplementedError", starter)),
        "classes": len(re.findall(r"^class ", reference, re.M)),
        "ref_loc": len(
            [
                line
                for line in reference.splitlines()
                if line.strip() and not line.strip().startswith("#")
            ]
        ),
        "levels": len({test["level"] for test in tests}),
        "foreign": bool(FOREIGN.search(meta)),
    }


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
