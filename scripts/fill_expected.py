"""Fill the expected output of every test case from the reference solution.

Each problem folder holds <slug>.reference.py, <slug>.runner.py and
<slug>.tests.json. Author the json without "expected", run this, and the
outputs are computed once, by the reference, and written back in place.

There is one source of truth per problem. A problem that ships Python is
generated from the Python reference, even when it also ships JavaScript, and
scripts/verify.ts then holds the JavaScript reference to the same outputs. A
problem that ships only JavaScript is generated from <slug>.reference.js and
<slug>.runner.js, run under Node through the same harness the browser uses.
Those cases get no step table, because the call tracer reads Python. The
console shows the raw input and expected output for them instead.

A problem in the LeetCode format (<slug>.leetcode.json next to it) has no
runner files: its runners are generated per level by src/problems/leetcode.ts
and fetched through scripts/leetcode_runner.ts. Its expected outputs are
canonical JSON and it gets no step table either.

    py scripts/fill_expected.py [slug]
"""

import io
import json
import os
import subprocess
import sys
import tempfile
import traceback

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import record_calls  # noqa: E402
from problem_files import ships_python  # noqa: E402

REPO = os.path.join(HERE, "..")

# The first line of a generated LeetCode runner, see src/problems/leetcode.ts.
PRELUDE_MARK = "# @@prelude: "
ROOT = os.path.join(REPO, "src", "problems")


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
        # A generated LeetCode runner names its own setup line. The browser
        # harness runs it first too, see src/lib/runtime/py/harness.py.
        if runner.startswith(PRELUDE_MARK):
            exec(runner.split(chr(10), 1)[0][len(PRELUDE_MARK):], namespace)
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


def leetcode_runners(spec_path, levels):
    """The runners the app generates for a LeetCode format problem, per level.

    Asked of src/problems/leetcode.ts through scripts/leetcode_runner.ts, so
    there is one generator and these bytes are the ones the browser runs.
    """
    done = subprocess.run(
        ["node", "--import", "tsx", os.path.join("scripts", "leetcode_runner.ts"), spec_path]
        + [str(level) for level in levels],
        cwd=REPO,
        capture_output=True,
        text=True,
        encoding="utf-8",
    )
    if done.returncode != 0:
        raise SystemExit("node failed:" + chr(10) + done.stderr)
    runners = json.loads(done.stdout)
    return {
        language: {int(level): text for level, text in by_level.items()}
        for language, by_level in runners.items()
    }


def execute_js(reference, runner, tests):
    """Judged output per case id, from the JavaScript reference under Node.

    scripts/js_cases.ts runs every case through src/lib/runtime/jsHarness.ts,
    the module the browser worker runs, so the bytes match what the app judges.
    """
    # `runner` is one runner for every case, or a level to runner map for a
    # LeetCode format problem, which generates one per level.
    per_level = runner if isinstance(runner, dict) else None
    payload = {
        "user": reference,
        "runner": "" if per_level else runner,
        "cases": [
            dict(
                {"id": test["id"], "input": test["input"]},
                **({"runner": per_level[test["level"]]} if per_level else {}),
            )
            for test in tests
        ],
    }
    handle, path = tempfile.mkstemp(suffix=".json")
    try:
        with os.fdopen(handle, "w", encoding="utf-8") as out:
            json.dump(payload, out)
        done = subprocess.run(
            ["node", "--import", "tsx", os.path.join("scripts", "js_cases.ts"), path],
            cwd=REPO,
            capture_output=True,
            text=True,
            encoding="utf-8",
        )
    finally:
        os.remove(path)
    if done.returncode != 0:
        raise SystemExit("node failed:" + chr(10) + done.stderr)
    outputs = {}
    for run in json.loads(done.stdout):
        if not run["ok"]:
            raise RuntimeError("case {} failed:{}{}".format(run["id"], chr(10), run["stderr"]))
        outputs[run["id"]] = run["stdout"].rstrip("\n")
    return outputs


def trace(reference, runner, starter, test_input, later=None):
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
            reference, runner, chr(10).join(lines[:index]), starter, later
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


def fill_python(folder, slug, tests):
    reference = read(os.path.join(folder, slug + ".reference.py"))
    starter = read(os.path.join(folder, slug + ".starter.py"))
    runner = read(os.path.join(folder, slug + ".runner.py"))
    # A classic problem's starter is Part 1 only. Its Part 2 methods are in the
    # reference, and the trace should show them when a Part 2 case calls them.
    later = reference if os.path.basename(os.path.normpath(folder)) == "classic" else None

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
            test["steps"] = trace(reference, runner, starter, test["input"], later)
        else:
            test.pop("steps", None)


def fill_javascript(folder, slug, tests):
    reference = read(os.path.join(folder, slug + ".reference.js"))
    runner = read(os.path.join(folder, slug + ".runner.js"))

    outputs = execute_js(reference, runner, tests)
    for test in tests:
        output = outputs[test["id"]]
        if not output.strip():
            raise SystemExit("Case {} of {} printed nothing".format(test["id"], slug))
        test["expected"] = output
        test.pop("steps", None)


def fill_leetcode(folder, slug, tests, python):
    """A LeetCode format problem: generated runners, canonical JSON, no trace.

    The answer is one JSON value, so there is no command script to trace. The
    console shows the parameters and the expected JSON instead.
    """
    spec_path = os.path.join(folder, slug + ".leetcode.json")
    runners = leetcode_runners(spec_path, sorted({test["level"] for test in tests}))
    if python:
        reference = read(os.path.join(folder, slug + ".reference.py"))
        outputs = {
            test["id"]: execute(reference, runners["python"][test["level"]], test["input"])
            for test in tests
        }
    else:
        reference = read(os.path.join(folder, slug + ".reference.js"))
        outputs = execute_js(reference, runners["javascript"], tests)
    for test in tests:
        output = outputs[test["id"]]
        if not output.strip():
            raise SystemExit("Case {} of {} printed nothing".format(test["id"], slug))
        test["expected"] = output
        test.pop("steps", None)


def process(folder, slug):
    tests_path = os.path.join(folder, slug + ".tests.json")
    tests = json.loads(read(tests_path))

    python = ships_python(folder, slug)
    if os.path.exists(os.path.join(folder, slug + ".leetcode.json")):
        fill_leetcode(folder, slug, tests, python)
    elif python:
        fill_python(folder, slug, tests)
    else:
        fill_javascript(folder, slug, tests)

    with open(tests_path, "w", encoding="utf-8") as handle:
        json.dump(tests, handle, indent=2, ensure_ascii=False)
        handle.write("\n")

    levels = sorted({t["level"] for t in tests})
    samples = sum(1 for t in tests if t["sample"])
    perf = sum(1 for t in tests if t.get("perf"))
    print(
        "{:<34} {} cases, levels {}, {} samples, {} perf{}".format(
            slug,
            len(tests),
            levels,
            samples,
            perf,
            "" if python else ", from the JavaScript reference",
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
