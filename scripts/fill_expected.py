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

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import record_calls  # noqa: E402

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


def trace(reference, runner, starter, test_input):
    """Attribute output lines and real method calls to the command that caused them.

    Every runner rebuilds its state from the first command, so running the
    first N commands always begins with exactly the output of the first N-1.
    The difference is what command N did. Display data only, never judged.
    """
    lines = [line for line in test_input.strip().splitlines() if line.strip()]
    steps = []
    seen_out = []
    seen_calls = []
    for index in range(1, len(lines) + 1):
        out, calls = record_calls.run(
            reference, runner, chr(10).join(lines[:index]), starter
        )
        if out[: len(seen_out)] != seen_out:
            raise SystemExit(
                "command {} is not a pure continuation, cannot trace".format(index)
            )
        steps.append(
            {
                "cmd": lines[index - 1],
                "out": out[len(seen_out) :],
                "calls": calls[len(seen_calls) :],
            }
        )
        seen_out = out
        seen_calls = calls
    return steps


# Tracing replays the runner once per command, so it is quadratic in the
# length of the script. Long cases, and the performance cases especially, get
# their expected output but no step table. The console falls back to showing
# the raw input and expected output for those.
TRACE_LIMIT = 30


def command_count(test_input):
    return len([line for line in test_input.strip().splitlines() if line.strip()])


def process(folder, slug):
    reference = read(os.path.join(folder, slug + ".reference.py"))
    starter = read(os.path.join(folder, slug + ".starter.py"))
    runner = read(os.path.join(folder, slug + ".runner.py"))
    tests_path = os.path.join(folder, slug + ".tests.json")
    tests = json.loads(read(tests_path))

    for test in tests:
        output = execute(reference, runner, test["input"])
        if not output.strip():
            raise SystemExit("Case {} of {} printed nothing".format(test["id"], slug))
        test["expected"] = output
        # A perf case drives its whole workload from one bulk command, so the
        # command count says nothing about how much a trace would record. One
        # Perf line is tens of thousands of calls, and every one of them would
        # be written into the test file.
        traceable = not test.get("perf") and command_count(test["input"]) <= TRACE_LIMIT
        if traceable:
            test["steps"] = trace(reference, runner, starter, test["input"])
        else:
            test.pop("steps", None)

    with open(tests_path, "w", encoding="utf-8") as handle:
        json.dump(tests, handle, indent=2, ensure_ascii=False)
        handle.write("\n")

    levels = sorted({t["level"] for t in tests})
    samples = sum(1 for t in tests if t["sample"])
    perf = sum(1 for t in tests if t.get("perf"))
    print(
        "{:<34} {} cases, levels {}, {} samples, {} perf".format(
            slug, len(tests), levels, samples, perf
        )
    )


def main():
    wanted = sys.argv[1] if len(sys.argv) > 1 else None
    targets = [(f, s) for f, s in discover() if wanted is None or s == wanted]
    if not targets:
        raise SystemExit("No problem matched")
    for folder, slug in targets:
        process(folder, slug)


main()
