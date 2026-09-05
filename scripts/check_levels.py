"""Check that a tiered problem's level 1 tests never need level 4 behaviour.

Levels are cumulative, so a partial solution and a complete solution have to
agree on every test at or below the level that partial solution implements.
The way to guarantee that is to keep later behaviour out of earlier tests.

Rules are per problem and live in RULES below: a phrase that must not appear
in the expected output at or below a level, and a phrase that must appear
somewhere at that level so the level is actually exercised.

    py scripts/check_levels.py
"""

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
}

MIN_CASES_PER_LEVEL = 5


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
