"""Check that a tiered problem's level 1 tests never need level 4 behaviour.

Levels are cumulative, so a partial solution and a complete solution have to
agree on every test at or below the level that partial solution implements.
The way to guarantee that is to keep later behaviour out of earlier tests.

Rules are per problem and live in RULES below: a phrase that must not appear
in the expected output at or below a level, and a phrase that must appear
somewhere at that level so the level is actually exercised.

    py scripts/check_levels.py
"""

import ast
import re
import json
import os
import sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "problems")

RULES = {
    "overheat-controller": {
        "forbidden": {1: ["cooling", "shutdown"], 2: ["shutdown"]},
        "required": {2: "cooling", 3: "shutdown"},
    },
    "file-hosting-service": {
        "forbidden": {},
        "required": {},
    },
    "banking-system": {
        "forbidden": {1: ["top "], 2: ["IN_PROGRESS", "CASHBACK"], 3: ["merge ", "balance "]},
        "required": {2: "top ", 3: "IN_PROGRESS", 4: "merge "},
    },
    "in-memory-database": {
        "forbidden": {1: ["scan"], 3: ["backup ", "restore "]},
        "required": {2: "scan ", 4: "restore "},
    },
}

MIN_CASES_PER_LEVEL = 5


BAND = re.compile(r"^[ \t]*#[ \t]*-*[ \t]*level[ \t]+(\d+)[ \t]*-*[ \t]*$", re.IGNORECASE)


def band_levels(source):
    """Method name to the level whose `# ---- level N ----` band introduces it.

    A starter with no bands puts everything at level 1, which is the right
    answer for a single stage problem and for a tiered one whose later levels
    change the tick rather than add methods.
    """
    level = 1
    found = {}
    for line in source.splitlines():
        band = BAND.match(line)
        if band:
            level = int(band.group(1))
            continue
        signature = re.match(r"\s*def\s+([A-Za-z_]\w*)", line)
        if signature and not signature.group(1).startswith("__"):
            found[signature.group(1)] = level
    return found


def visible_through(meta, level):
    """The metadata a solver working on `level` has been shown."""
    marker = "      level: {},".format(level + 1)
    return meta.split(marker)[0] if marker in meta else meta


def check_starter(folder, slug):
    """A starter band may only name methods its own level has explained.

    Two failures live here. A method the solver can see before the statement
    introduces it leaks a later level, which is what the bands exist to stop.
    A method banded at level 3 that level 3 never mentions is the mirror image:
    a stub with no requirements attached to it.
    """
    starter_path = os.path.join(folder, slug + ".starter.py")
    meta_path = os.path.join(folder, slug + ".ts")
    if not (os.path.exists(starter_path) and os.path.exists(meta_path)):
        return []

    meta = open(meta_path, encoding="utf-8").read()
    source = open(starter_path, encoding="utf-8").read()
    # Parsed as well as scanned, so a starter that does not compile fails here
    # rather than in the browser.
    ast.parse(source)
    bands = band_levels(source)

    problems = []
    for name, level in sorted(bands.items()):
        if name not in visible_through(meta, level):
            problems.append(
                "{}: starter exposes {} at level {} but level {} never mentions it".format(
                    slug, name, level, level
                )
            )
        elif level > 1 and name in visible_through(meta, level - 1):
            problems.append(
                "{}: {} is banded at level {} but level {} already names it".format(
                    slug, name, level, level - 1
                )
            )
    return problems


def main():
    failures = []
    for folder, _dirs, files in os.walk(ROOT):
        for name in files:
            if not name.endswith(".tests.json"):
                continue
            slug = name[: -len(".tests.json")]
            rules = RULES.get(slug)
            tests = json.load(open(os.path.join(folder, name), encoding="utf-8"))
            levels = sorted({test["level"] for test in tests})
            if len(levels) < 2:
                continue

            for level in levels:
                at_level = [t for t in tests if t["level"] == level]
                if len(at_level) < MIN_CASES_PER_LEVEL:
                    failures.append(
                        "{}: level {} has only {} cases".format(
                            slug, level, len(at_level)
                        )
                    )
                if not any(t["sample"] for t in at_level):
                    failures.append(
                        "{}: level {} has no sample case".format(slug, level)
                    )

            starter_leaks = check_starter(folder, slug)
            failures.extend(starter_leaks)

            if not rules:
                continue

            for level, phrases in rules["forbidden"].items():
                earlier = [t for t in tests if t["level"] <= level]
                for test in earlier:
                    for phrase in phrases:
                        if phrase in test.get("expected", ""):
                            failures.append(
                                "{}: {} is at level {} but its output contains '{}'".format(
                                    slug, test["id"], test["level"], phrase
                                )
                            )

            for level, phrase in rules["required"].items():
                at_level = [t for t in tests if t["level"] == level]
                if not any(phrase in t.get("expected", "") for t in at_level):
                    failures.append(
                        "{}: no level {} case ever produces '{}'".format(
                            slug, level, phrase
                        )
                    )

            print("{:<34} levels {} checked".format(slug, levels))

    if failures:
        print("\n{} problems:\n".format(len(failures)))
        for failure in failures:
            print(" -", failure)
        sys.exit(1)

    print("\nEvery tiered problem keeps later behaviour out of earlier levels.")


main()
