"""Check that the visible sample cases exercise every command the runner has.

A sample is the only thing a solver sees before submitting. If a method never
shows up there, the first time they learn its exact output shape is a hidden
failure, which is a bad way to find out.

Bulk helpers exist only to drive the scale cases, so they are exempt.

    py scripts/check_samples.py
"""

import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from problem_files import design_ops, leetcode_spec, level_spec, source  # noqa: E402

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "problems")

# Commands that only drive the scale cases, never a sample.
BULK = {"Perf", "PerfGw", "Fill", "Bulk", "Rep", "Seed"}

# `_cmd == 'New'` in a Python runner, `cmd === 'New'` in a JavaScript one.
COMMAND = re.compile(r"\b_?cmd\s*===?\s*'([A-Za-z]\w*)'")


def read(path):
    with open(path, encoding="utf-8") as handle:
        return handle.read()


def discover():
    found = []
    for folder, _dirs, files in os.walk(ROOT):
        for name in files:
            # A review problem has no runner and no tests.json, so it never shows up here.
            if name.endswith(".tests.json"):
                found.append((folder, name[: -len(".tests.json")]))
    return sorted(found, key=lambda item: item[1])


def first_tokens(text):
    seen = set()
    for line in text.strip().splitlines():
        parts = line.split()
        if parts:
            seen.add(parts[0])
    return seen


def check_leetcode(slug, spec, tests):
    """A LeetCode format problem has no commands, it has levels and methods.

    A function level calls one method, so a sample at the level shows it. A
    design level's samples have to call every method of its class between
    them, which is the same promise the command check makes.
    """
    problems = []
    for level in sorted({test["level"] for test in tests}):
        samples = [test for test in tests if test["sample"] and test["level"] == level]
        if not samples:
            problems.append("{}: level {} has no sample case".format(slug, level))
            continue
        entry = level_spec(spec, level)
        if entry["kind"] != "design":
            continue
        called = set()
        for test in samples:
            called |= set(design_ops(test["input"]))
        missing = sorted(m["name"] for m in entry["methods"] if m["name"] not in called)
        if missing:
            problems.append("{}: no level {} sample calls {}".format(slug, level, ", ".join(missing)))
    return problems


def check(folder, slug):
    spec = leetcode_spec(folder, slug)
    if spec is not None:
        return check_leetcode(slug, spec, json.loads(read(os.path.join(folder, slug + ".tests.json"))))

    # The Python runner when there is one, else the JavaScript one. A problem
    # that ships both drives the same commands from each.
    _language, runner = source(folder, slug, "runner")
    tests = json.loads(read(os.path.join(folder, slug + ".tests.json")))

    declared = {name for name in COMMAND.findall(runner) if name not in BULK}
    if not declared:
        return ["{}: could not read any command out of the runner".format(slug)]

    problems = []
    samples = [test for test in tests if test["sample"]]
    if not samples:
        return ["{}: no sample cases".format(slug)]

    # Levels gate what a solver can even call, so a command only has to appear
    # in a sample at or above the level that first uses it anywhere.
    level_of = {}
    for test in tests:
        for token in first_tokens(test["input"]):
            if token in declared:
                level_of[token] = min(level_of.get(token, 99), test["level"])

    covered = set()
    for test in samples:
        covered |= first_tokens(test["input"])

    missing = sorted(declared - covered)
    if missing:
        problems.append(
            "{}: no sample case calls {}".format(slug, ", ".join(missing))
        )

    for level in sorted({test["level"] for test in tests}):
        if not any(test["level"] == level for test in samples):
            problems.append("{}: level {} has no sample case".format(slug, level))

    return problems


def main():
    failures = []
    checked = 0
    for folder, slug in discover():
        checked += 1
        failures.extend(check(folder, slug))

    if failures:
        print("\n".join("- " + line for line in failures))
        raise SystemExit(
            "{} problem(s) hide a command from every sample".format(len(failures))
        )
    print("Checked {} problems. Every command shows up in a sample.".format(checked))


main()
