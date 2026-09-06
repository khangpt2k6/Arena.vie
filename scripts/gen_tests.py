"""Generate the hidden test cases for every problem that has a generator.

Each generator lives in scripts/gen_cases/<slug>.py and exposes cases(rng),
returning dicts with a name, a level and an input script. This merges them
into <slug>.tests.json: hand authored cases are left alone, and every case
this script produced before is replaced, so re-running is idempotent.

Expected outputs are not written here. Run scripts/fill_expected.py after.

    py scripts/gen_tests.py [slug]
"""

import importlib
import json
import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..", "src", "problems")
sys.path.insert(0, HERE)

# Generated ids all carry this prefix so a rerun knows which ones it owns.
PREFIX = "g-"
# One seed for the whole suite, so a rerun produces byte identical cases.
SEED = 20260906


def find_tests_path(slug):
    for folder, _dirs, files in os.walk(ROOT):
        if slug + ".tests.json" in files:
            return os.path.join(folder, slug + ".tests.json")
    raise SystemExit("No tests.json for " + slug)


def generators():
    folder = os.path.join(HERE, "gen_cases")
    found = []
    for name in sorted(os.listdir(folder)):
        if name.endswith(".py") and not name.startswith("_"):
            found.append(name[:-3])
    return found


def process(slug):
    module = importlib.import_module("gen_cases." + slug.replace("-", "_"))
    rng = random.Random(SEED)
    produced = module.cases(rng)

    path = find_tests_path(slug)
    with open(path, encoding="utf-8") as handle:
        existing = json.load(handle)

    kept = [case for case in existing if not case["id"].startswith(PREFIX)]
    seen = {case["id"] for case in kept}

    fresh = []
    for index, case in enumerate(produced, start=1):
        case_id = "{}{:03d}".format(PREFIX, index)
        if case_id in seen:
            raise SystemExit("Generated id collides with a hand written one: " + case_id)
        entry = {
            "id": case_id,
            "level": case.get("level", 1),
            "name": case["name"],
            "sample": bool(case.get("sample", False)),
            "input": case["input"].strip(),
            "expected": "",
        }
        if case.get("perf"):
            entry["perf"] = True
        if case.get("timeoutMs"):
            entry["timeoutMs"] = case["timeoutMs"]
        fresh.append(entry)

    merged = kept + fresh
    with open(path, "w", encoding="utf-8") as handle:
        json.dump(merged, handle, indent=2, ensure_ascii=False)
        handle.write("\n")

    print(
        "{:<34} {} kept + {} generated = {}".format(
            slug, len(kept), len(fresh), len(merged)
        )
    )


def main():
    wanted = sys.argv[1] if len(sys.argv) > 1 else None
    names = generators()
    targets = [n.replace("_", "-") for n in names]
    if wanted:
        targets = [t for t in targets if t == wanted]
        if not targets:
            raise SystemExit("No generator for " + wanted)
    for slug in targets:
        process(slug)


main()
