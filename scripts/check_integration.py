"""Hold the integration track to the two things that make it deterministic.

The collaborator is written by the judge and injected by the runner, and its
clock is virtual. Both are easy to break by accident: a starter that imports a
real HTTP library, or a reference that calls time.sleep, turns a judged number
into something that depends on the network or on wall clock time.

The track also has sandbox problems: a codebase folder whose meta.ts says
category: 'integration'. There the collaborator is a fake API shipped in the
workspace as vendor/, so the same two rules apply to every Python file the
solver starts from and every file of the reference, plus two more. The
reference must not touch vendor/, and the grader must run against its own
untouched copy of it, so editing vendor/ cannot buy a passing grade.

    py scripts/check_integration.py
"""

import glob
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
FOLDER = os.path.join(HERE, "..", "src", "problems", "integration")
CODEBASE = os.path.join(HERE, "..", "src", "problems", "codebase")

NETWORK = re.compile(r"^\s*(?:import|from)\s+(requests|urllib|http|socket|asyncio)\b", re.M)
REAL_SLEEP = re.compile(r"\btime\.sleep\s*\(|^\s*from\s+time\s+import\s+[^\n]*\bsleep\b", re.M)

# The same two rules for a JavaScript file: no real request, no real timer.
JS_NETWORK = re.compile(
    r"\b(fetch|XMLHttpRequest|WebSocket|EventSource)\s*\(|\bnew\s+(XMLHttpRequest|WebSocket)\b|"
    r"\b(?:require|import)\s*\(\s*['\"](?:node:)?(http|https|net)['\"]"
)
JS_REAL_SLEEP = re.compile(r"\b(setTimeout|setInterval)\s*\(")

# One entry per language a problem can ship: the file extension, and how to
# say which rule a hit broke.
LANGUAGES = (
    (".py", NETWORK, "imports {}", REAL_SLEEP, "time.sleep"),
    (".js", JS_NETWORK, "calls {}", JS_REAL_SLEEP, "a real timer"),
)

# The line a hidden test uses to put the grader's own vendor/ first on the path.
PRISTINE_FIRST = "sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))"

failures = []


def read(path):
    return open(path, encoding="utf-8").read()


def check_round(slug, ext, network, network_says, sleep, sleep_says):
    """The integration rules for one language's files of one problem."""
    label = "" if ext == ".py" else " (JavaScript)"
    starter = read(os.path.join(FOLDER, slug + ".starter" + ext))
    reference = read(os.path.join(FOLDER, slug + ".reference" + ext))
    runner = read(os.path.join(FOLDER, slug + ".runner" + ext))

    for name, source in (("starter", starter), ("reference", reference)):
        hit = network.search(source)
        if hit:
            what = next(group for group in hit.groups() if group)
            failures.append(
                "{}: the {}{} {}. The collaborator is injected, not fetched.".format(
                    slug, name, label, network_says.format(what)
                )
            )
        if sleep.search(source):
            failures.append(
                "{}: the {}{} uses {}. Waiting is the client's virtual clock.".format(
                    slug, name, label, sleep_says
                )
            )

    if sleep.search(runner):
        failures.append(
            "{}: the runner{} uses {}, so its clock is not virtual".format(slug, label, sleep_says)
        )

    # The whole point of the track is that the solver does not write the thing
    # they are integrating with. If the starter defines the client, they do.
    # The collaborator is usually an ApiClient or ModelClient, but any class the
    # runner defines and hands in counts (a MessageLog is a client too).
    judge_classes = set(re.findall(r"^class (\w+)", runner, re.M))
    if not judge_classes:
        failures.append("{}: the runner{} defines no client to inject".format(slug, label))
    if re.search(r"^class \w*Client\b", starter, re.M):
        failures.append(
            "{}: the starter{} defines the client. It has to come from the runner.".format(
                slug, label
            )
        )
    for name in sorted(judge_classes & set(re.findall(r"^class (\w+)", starter, re.M))):
        failures.append(
            "{}: the starter{} defines {}, which the runner provides.".format(slug, label, name)
        )


for path in sorted(glob.glob(os.path.join(FOLDER, "*.tests.json"))):
    slug = os.path.basename(path)[: -len(".tests.json")]
    shipped = [
        language
        for language in LANGUAGES
        if os.path.exists(os.path.join(FOLDER, slug + ".reference" + language[0]))
    ]
    if not shipped:
        failures.append("{}: no reference in Python or JavaScript".format(slug))
    for language in shipped:
        check_round(slug, *language)


# ------------------------------------------------------------ sandboxes


def python_files(folder):
    """Relative path to source for every .py file under `folder`."""
    found = {}
    for base, dirs, names in os.walk(folder):
        dirs[:] = [name for name in dirs if name != "__pycache__"]
        for name in names:
            if name.endswith(".py"):
                full = os.path.join(base, name)
                found[os.path.relpath(full, folder).replace(os.sep, "/")] = read(full)
    return found


def check_sandbox(slug):
    folder = os.path.join(CODEBASE, slug)
    starter = python_files(os.path.join(folder, "workspace"))
    reference = python_files(os.path.join(folder, "solution"))
    judge = python_files(os.path.join(folder, "hidden"))

    for name, files in (("starter", starter), ("reference", reference)):
        for path, source in sorted(files.items()):
            hit = NETWORK.search(source)
            if hit:
                failures.append(
                    "{}: {} in the {} imports {}. The API is the sandbox in vendor/, not the network.".format(
                        slug, path, name, hit.group(1)
                    )
                )
            if REAL_SLEEP.search(source):
                failures.append(
                    "{}: {} in the {} calls time.sleep. Waiting is the sandbox clock.".format(
                        slug, path, name
                    )
                )

    # The solver integrates with the sandbox. They do not write it.
    vendor = {path: source for path, source in starter.items() if path.startswith("vendor/")}
    transport = vendor.get("vendor/transport.py", "")
    if "def request(" not in transport or "def sleep(" not in transport:
        failures.append(
            "{}: the workspace ships no vendor/transport.py with request() and sleep()".format(slug)
        )
    touched = sorted(path for path in reference if path.startswith("vendor/"))
    if touched:
        failures.append(
            "{}: the reference changes {}. The fake API is not the solver's to edit.".format(
                slug, ", ".join(touched)
            )
        )

    # Grading uses a pristine copy of the sandbox kept next to the hidden
    # tests, so an edited vendor/ in the workspace changes nothing.
    pristine = {path: source for path, source in judge.items() if path.startswith("vendor/")}
    if not pristine:
        failures.append("{}: hidden/ carries no copy of vendor/ to grade against".format(slug))
    elif pristine != vendor:
        drifted = set(pristine) ^ set(vendor)
        drifted |= {path for path in pristine if path in vendor and pristine[path] != vendor[path]}
        failures.append(
            "{}: hidden/vendor differs from workspace/vendor ({}). Copy the workspace one over.".format(
                slug, ", ".join(sorted(drifted))
            )
        )
    tests = [source for path, source in judge.items() if not path.startswith("vendor/")]
    if not any(PRISTINE_FIRST in source for source in tests):
        failures.append(
            "{}: no hidden test puts the grader's copy of vendor/ first on sys.path".format(slug)
        )


sandboxes = 0
for slug in sorted(os.listdir(CODEBASE)):
    meta = os.path.join(CODEBASE, slug, "meta.ts")
    if os.path.isfile(meta) and re.search(r"^\s*category: 'integration',\s*$", read(meta), re.M):
        sandboxes += 1
        check_sandbox(slug)

if failures:
    for line in failures:
        print("FAIL " + line)
    raise SystemExit("{} problem(s) with the integration track".format(len(failures)))

print("integration track checks passed, {} sandbox problem(s) included".format(sandboxes))
