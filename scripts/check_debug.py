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

    """Renaming every method is a rewrite even with the classes kept.

    This is the hole the plan's first draft had: touched only counts names
    that exist in both trees, so replacing every method with a same shaped
    one under a new name reported touched: [] and rewritten: false. A
    starter function that no longer exists differs at least as much as one
    whose body changed, so it has to count too.
    """
    renamed = BASE
    for before_name, after_name in (
        ("def __init__(self):\n        self.items = []", "def setup(self):\n        self.items = []"),
        ("def unlink(self, key):", "def discard(self, key):"),
        ("def push(self, key):\n        self.items.insert(0, key)", "def bump(self, key):\n        self.items.insert(0, key)"),
        ("def __init__(self, cap):", "def setup(self, cap):"),
        ("def get(self, key):", "def fetch(self, key):"),
        ("def put(self, key, value):", "def store(self, key, value):"),
    ):
        renamed = renamed.replace(before_name, after_name, 1)
    got = report(BASE, renamed)
    if not got.get("rewritten"):
        failures.append("renaming every method should read as a rewrite, got {}".format(got))
    if got.get("touched"):
        failures.append("a rename has no name in common to touch, got {}".format(got.get("touched")))
    expected_removed = [
        "Cache.__init__",
        "Cache.get",
        "Cache.put",
        "Recency.__init__",
        "Recency.push",
        "Recency.unlink",
    ]
    expected_added = [
        "Cache.fetch",
        "Cache.setup",
        "Cache.store",
        "Recency.bump",
        "Recency.discard",
        "Recency.setup",
    ]
    if got.get("removed") != expected_removed:
        failures.append("renaming should drop the old names, expected {} got {}".format(expected_removed, got.get("removed")))
    if got.get("added") != expected_added:
        failures.append("renaming should introduce the new names, expected {} got {}".format(expected_added, got.get("added")))

    """A syntax error is reported, not raised."""
    got = report(BASE, "class Broken(:\n")
    if got.get("ok") is not False:
        failures.append("a syntax error should come back as ok false, got {}".format(got))


BUGS_LITERAL = re.compile(r"BUGS\s*=\s*\[(.*?)\]", re.S)
ENTRY = re.compile(r"\(\s*['\"]([^'\"]+)['\"]")


def declared_bugs(source):
    block = BUGS_LITERAL.search(source)
    if not block:
        return None
    return sorted(ENTRY.findall(block.group(1)))


def debug_slugs():
    found = []
    for path in glob.glob(os.path.join(PROBLEMS, "debug", "*.tests.json")):
        found.append(os.path.basename(path)[: -len(".tests.json")])
    return sorted(found)


def check_problems():
    for slug in debug_slugs():
        folder = os.path.join(PROBLEMS, "debug")
        # The diff report reads Python's AST, so it has nothing to say about a
        # debug round that ships only JavaScript.
        if not os.path.exists(os.path.join(folder, slug + ".reference.py")):
            continue
        starter = open(os.path.join(folder, slug + ".starter.py"), encoding="utf-8").read()
        reference = open(os.path.join(folder, slug + ".reference.py"), encoding="utf-8").read()

        names = declared_bugs(reference)
        if not names:
            failures.append("{}: the reference declares no BUGS".format(slug))
            continue
        if declared_bugs(starter):
            failures.append("{}: the starter ships BUGS already filled in".format(slug))

        got = report(starter, reference)
        if not got.get("ok"):
            failures.append("{}: {}".format(slug, got.get("error")))
            continue
        if got.get("touched") != names:
            failures.append(
                "{}: BUGS names {} but the diff touches {}".format(slug, names, got.get("touched"))
            )
        if got.get("rewritten"):
            failures.append("{}: the reference reads as a rewrite of its own starter".format(slug))
        if got.get("added") or got.get("removed"):
            failures.append(
                "{}: the reference adds or removes functions, so it is not just a fix".format(slug)
            )

        # A name nobody can act on is worse than no name. Every one has to
        # resolve to something that exists.
        real = set()
        tree = ast.parse(reference)
        for node in tree.body:
            if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
                real.add(node.name)
            elif isinstance(node, ast.ClassDef):
                for item in node.body:
                    if isinstance(item, (ast.FunctionDef, ast.AsyncFunctionDef)):
                        real.add("{}.{}".format(node.name, item.name))
        for name in names:
            if name not in real:
                failures.append("{}: BUGS names {}, which does not exist".format(slug, name))


if __name__ == "__main__":
    check_report()
    check_problems()

    if failures:
        for line in failures:
            print("FAIL " + line)
        raise SystemExit("{} problem(s) with the debug track".format(len(failures)))

    print("debug track checks passed")
