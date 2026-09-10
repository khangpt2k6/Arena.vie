"""Hold the surgical fix report to its job, and hold every debug problem to
the shape a debugging round needs.

The report is what stops a debug problem from being solved by deleting the
starter and writing a fresh implementation. So it is fired at fixtures written
to trip it, the same way check_design.py fires the design rules: a rule that
stops catching its own smell fails here.

    py scripts/check_debug.py
"""

import ast
import glob
import importlib.util
import json
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")
ANALYZER = os.path.join(ROOT, "src", "lib", "runtime", "py", "analyzer.py")
PROBLEMS = os.path.join(ROOT, "src", "problems")

spec = importlib.util.spec_from_file_location("analyzer", ANALYZER)
analyzer = importlib.util.module_from_spec(spec)
spec.loader.exec_module(analyzer)

failures = []


def report(starter, submission):
    return json.loads(analyzer.review_fix(starter, submission))


BASE = '''
class Recency:
    def __init__(self):
        self.items = []

    def unlink(self, key):
        self.items.remove(key)

    def push(self, key):
        self.items.insert(0, key)


class Cache:
    def __init__(self, cap):
        self.cap = cap
        self.order = Recency()

    def get(self, key):
        return None

    def put(self, key, value):
        self.order.push(key)
'''


def check_report():
    """One method changed is one name reported, and nothing else."""
    fixed = BASE.replace(
        "    def get(self, key):\n        return None",
        "    def get(self, key):\n        self.order.push(key)\n        return None",
    )
    got = report(BASE, fixed)
    if got.get("touched") != ["Cache.get"]:
        failures.append("one changed method should report ['Cache.get'], got {}".format(got.get("touched")))
    if got.get("rewritten"):
        failures.append("a one method change should not read as a rewrite")
    if got.get("added") or got.get("removed"):
        failures.append("a one method change adds and removes nothing, got {}".format(got))

    """Reformatting is not a change."""
    spaced = BASE.replace("\n\n\n", "\n\n\n\n")
    got = report(BASE, spaced)
    if got.get("touched"):
        failures.append("blank lines are not a change, got {}".format(got.get("touched")))

    """A whole new file is a rewrite."""
    got = report(BASE, "class Whatever:\n    def go(self):\n        return 1\n")
    if not got.get("rewritten"):
        failures.append("replacing every class should read as a rewrite")

    """Rewriting most of the bodies is a rewrite even with the classes kept."""
    gutted = re.sub(r"(?m)^        .*$", "        pass", BASE)
    got = report(BASE, gutted)
    if not got.get("rewritten"):
        failures.append("gutting every body should read as a rewrite")

    """A syntax error is reported, not raised."""
    got = report(BASE, "class Broken(:\n")
    if got.get("ok") is not False:
        failures.append("a syntax error should come back as ok false, got {}".format(got))


check_report()

if failures:
    for line in failures:
        print("FAIL " + line)
    raise SystemExit("{} problem(s) with the debug track".format(len(failures)))

print("debug track checks passed")
