"""Hold the design analyzer to both halves of its job.

The score is shown to the solver as a number out of 100, so the model answers
have to be able to reach it. If the reference cannot score 100, the target is
unreachable and the number is discouraging noise.

The other half matters more: loosening a rule until the references pass is the
easy way to make this file green and the analyzer worthless. So every rule is
also fired on purpose against code written to trip it. A rule that stops
catching its own smell fails here.

    py scripts/check_design.py
"""

import glob
import importlib.util
import io
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")
ANALYZER = os.path.join(ROOT, "src", "lib", "runtime", "py", "analyzer.py")

spec = importlib.util.spec_from_file_location("analyzer", ANALYZER)
analyzer = importlib.util.module_from_spec(spec)
spec.loader.exec_module(analyzer)


def score(source, functional=False):
    return json.loads(analyzer.analyze(source, functional))


def is_functional(path):
    """Whether the problem asks for plain functions (`functional: true` in its meta)."""
    meta = path[: -len(".reference.py")] + ".ts"
    if not os.path.exists(meta):
        return False
    return "\n  functional: true," in io.open(meta, encoding="utf-8").read()


# Each fixture is written to trip exactly one rule. If the rule stops firing,
# the analyzer has been loosened past the point of being useful.
FIXTURES = {
    "god-class": '''
class Everything:
    def __init__(self):
        self._x = 1
    def a(self): pass
    def b(self): pass
    def c(self): pass
    def d(self): pass
    def e(self): pass
    def f(self): pass
    def g(self): pass
    def h(self): pass
    def i(self): pass
    def j(self): pass
    def k(self): pass
    def l(self): pass
    def m(self): pass
''',
    "anemic-class": '''
class Order:
    def __init__(self, total):
        self.total = total

class Customer:
    def __init__(self, name):
        self.name = name

def total_for(order):
    return order.total

def discount(order):
    return order.total // 10

def tax(order):
    return order.total // 5

def ship(order):
    return order.total + 5
''',
    "encapsulation": '''
class Cabin:
    def __init__(self):
        self.floor = 1
        self.direction = 'idle'
        self.stops = set()
        self.in_service = True
    def step(self):
        self.floor += 1
''',
    "long-method": '''
class Big:
    def __init__(self):
        self._n = 0
    def work(self):
''' + "\n".join("        self._n += %d" % i for i in range(45)),
    "too-many-params": '''
class Wide:
    def __init__(self):
        self._x = 0
    def build(self, a, b, c, d, e, f, g):
        return a
''',
    "deep-nesting": '''
class Nested:
    def __init__(self):
        self._x = 0
    def walk(self, rows):
        for a in rows:
            if a:
                for b in a:
                    if b:
                        for c in b:
                            self._x += c
''',
    "type-switch": '''
class Dispatcher:
    def __init__(self):
        self._x = 0
    def handle(self, thing):
        if isinstance(thing, int):
            return 1
        if isinstance(thing, str):
            return 2
        if isinstance(thing, list):
            return 3
        return 0
''',
    "mutable-default": '''
class Holder:
    def __init__(self, items=[]):
        self._items = items
    def add(self, item):
        self._items.append(item)
''',
    "global-state": '''
COUNT = 0

class Counter:
    def __init__(self):
        self._n = 0
    def bump(self):
        global COUNT
        COUNT += 1
''',
    "no-class": '''
def solve(data):
    return sorted(data)
''',
    "too-many-attributes": '''
class Bag:
    def __init__(self):
        self._a = 1
        self._b = 2
        self._c = 3
        self._d = 4
        self._e = 5
        self._f = 6
        self._g = 7
        self._h = 8
        self._i = 9
        self._j = 10
        self._k = 11
    def use(self):
        return self._a
''',
    "deep-inheritance": '''
class A:
    def __init__(self):
        self._x = 1
    def go(self): pass

class B(A):
    def go(self): pass

class C(B):
    def go(self): pass

class D(C):
    def go(self): pass

class E(D):
    def go(self): pass
''',
    "loose-functions": '''
class Thing:
    def __init__(self):
        self._x = 1
    def use(self):
        return self._x

def one(): pass
def two(): pass
def three(): pass
def four(): pass
''',
}


def check_references():
    """Every Python reference scores 100.

    The analyzer reads Python's AST, so this globs .reference.py only and a
    problem that ships only JavaScript is never scored. A problem marked
    `functional` asks for plain functions, and is scored the way the app
    scores its submissions: no class required, every function held to the
    method rules.
    """
    problems = []
    checked = 0
    for path in sorted(glob.glob(os.path.join(ROOT, "src", "problems", "*", "*.reference.py"))):
        slug = os.path.basename(path)[: -len(".reference.py")]
        checked += 1
        result = score(io.open(path, encoding="utf-8").read(), is_functional(path))
        if not result.get("ok"):
            problems.append("%s: the analyzer could not parse it" % slug)
            continue
        if result["score"] != 100:
            named = ", ".join(
                "%s %s" % (issue["severity"], issue["rule"]) for issue in result["issues"]
            )
            problems.append("%s scores %d, not 100 (%s)" % (slug, result["score"], named))
    print("Scored %d reference solutions." % checked)
    return problems


# Functional mode drops the class rules, so the method rules have to still
# reach a module level function. Each fixture trips one of them.
FUNCTIONAL_FIXTURES = {
    "long-method": "def work(n):\n" + "\n".join("    n += %d" % i for i in range(45)) + "\n    return n\n",
    "deep-nesting": '''
def walk(rows):
    total = 0
    for a in rows:
        if a:
            for b in a:
                if b:
                    for c in b:
                        total += c
    return total
''',
    "mutable-default": '''
def collect(item, items=[]):
    items.append(item)
    return items
''',
}


def check_functional_mode():
    problems = []
    plain = score("def expand(s):\n    return s\n\ndef compress(s):\n    return s\n", True)
    if plain["score"] != 100:
        problems.append(
            "functional mode still marks down plain functions (%s)"
            % ", ".join(issue["rule"] for issue in plain["issues"])
        )
    for rule, source in sorted(FUNCTIONAL_FIXTURES.items()):
        fired = {issue["rule"] for issue in score(source, True)["issues"]}
        if rule not in fired:
            problems.append("functional mode: rule %s no longer fires on a function" % rule)
    print("Fired %d rules against functions in functional mode." % len(FUNCTIONAL_FIXTURES))
    return problems


def check_rules_still_bite():
    problems = []
    for rule, source in sorted(FIXTURES.items()):
        result = score(source)
        fired = {issue["rule"] for issue in result["issues"]}
        if rule not in fired:
            problems.append(
                "rule %s no longer fires on code written to trip it (saw: %s)"
                % (rule, ", ".join(sorted(fired)) or "nothing")
            )
        elif result["score"] == 100:
            problems.append("rule %s fired but cost nothing" % rule)
    print("Fired %d rules against deliberately bad code." % len(FIXTURES))
    return problems


def main():
    problems = check_references() + check_rules_still_bite() + check_functional_mode()
    if problems:
        print()
        for line in problems:
            print("- " + line)
        raise SystemExit("%d design analyzer problem(s)" % len(problems))
    print("Every reference scores 100, and every rule still catches its own smell.")


main()
