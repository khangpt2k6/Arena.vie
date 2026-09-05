"""Fill the expected output of every test case from the reference solution.

Each problem folder holds <slug>.reference.py, <slug>.runner.py and
<slug>.tests.json. Author the json without "expected", run this, and the
outputs are computed once, by the reference, and written back in place.

    py scripts/fill_expected.py [slug]
"""

import io
import json
import os
import sys
import traceback

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "problems")


def discover():
    found = []
    for folder, _dirs, files in os.walk(ROOT):
        for name in files:
            if name.endswith(".tests.json"):
                found.append((folder, name[: -len(".tests.json")]))
    return sorted(found, key=lambda item: item[1])


def read(path):
    with open(path, encoding="utf-8") as handle:
        return handle.read()


def execute(reference, runner, test_input):
    """Mirrors the browser harness: only what the runner emits is judged."""
    judged = io.StringIO()
    debug = io.StringIO()

    def emit(*parts, sep=" ", end="\n"):
        judged.write(sep.join(str(part) for part in parts) + end)

    namespace = {"__name__": "solution"}
    saved = sys.stdout
    sys.stdout = debug
    try:
        exec(compile(reference, "<solution>", "exec"), namespace)
        namespace["TEST_INPUT"] = test_input
        namespace["emit"] = emit
        exec(compile(runner, "<runner>", "exec"), namespace)
    except BaseException:
        sys.stdout = saved
        raise RuntimeError(traceback.format_exc())
    finally:
        sys.stdout = saved
    return judged.getvalue().rstrip("\n")


def trace(reference, runner, test_input):
    """Attribute each output line to the command that produced it.

    Every runner rebuilds its state from the first command, so running the
    first N commands always begins with exactly the output of the first N-1.
    The difference is what command N emitted. scripts/check_levels.py is not
    involved here; this is display data only.
    """
    lines = [line for line in test_input.strip().splitlines() if line.strip()]
    steps = []
    previous = []
    for index in range(1, len(lines) + 1):
        current = execute(reference, runner, chr(10).join(lines[:index])).splitlines()
        if current[: len(previous)] != previous:
            raise SystemExit(
                "command {} is not a pure continuation, cannot trace".format(index)
            )
        steps.append({"cmd": lines[index - 1], "out": current[len(previous) :]})
        previous = current
    return steps


def process(folder, slug):
    reference = read(os.path.join(folder, slug + ".reference.py"))
    runner = read(os.path.join(folder, slug + ".runner.py"))
    tests_path = os.path.join(folder, slug + ".tests.json")
    tests = json.loads(read(tests_path))

    for test in tests:
        output = execute(reference, runner, test["input"])
        if not output.strip():
            raise SystemExit("Case {} of {} printed nothing".format(test["id"], slug))
        test["expected"] = output
        test["steps"] = trace(reference, runner, test["input"])

    with open(tests_path, "w", encoding="utf-8") as handle:
        json.dump(tests, handle, indent=2, ensure_ascii=False)
        handle.write("\n")

    levels = sorted({t["level"] for t in tests})
    samples = sum(1 for t in tests if t["sample"])
    print("{:<34} {} cases, levels {}, {} samples".format(slug, len(tests), levels, samples))


def main():
    wanted = sys.argv[1] if len(sys.argv) > 1 else None
    targets = [(f, s) for f, s in discover() if wanted is None or s == wanted]
    if not targets:
        raise SystemExit("No problem matched")
    for folder, slug in targets:
        process(folder, slug)


main()
