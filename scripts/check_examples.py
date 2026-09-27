"""Check that every level's worked example calls every method that level asks for.

The statement lists the methods, and the Example block under it is the only
place a solver sees them actually called with values coming back. A method
missing from that example is a method whose exact return shape is first seen in
a failing submission.

The example is not authored: `src/components/ExampleBlock.tsx` reads the first
sample case at the level and prints one line per call, keeping the first call of
every required method. So the requirement lands on that sample case - it has to
touch the whole level - and this checks that it does.

    py scripts/check_examples.py
"""

import ast
import json
import os
import re
import sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "problems")

# Methods nothing outside the object ever calls, so no example can show one
# being called. Every entry is a hook: your code calls it, the caller does not,
# and the trace only records the calls that come in from outside.
INTERNAL = {
    # The three vendor SDKs the adapters wrap. Only an adapter calls them.
    "adapter-payment-gateways": {
        "create_charge",
        "create_refund",
        "make_payment",
        "cancel_payment",
        "submit",
        "reverse",
    },
    "composite-file-tree": {"listing"},            # render walks the tree with it
    "event-bus": {"handle"},                       # publish calls the handlers
    "expense-splitter": {"shares"},                # add_expense asks the strategy
    # A debug starter is a whole implementation, so the list internals are all
    # declared in it. Only the cache's own five public methods are ever called
    # from outside. _evict is not listed: it is already excluded upstream by
    # its leading underscore, and check() treats an exemption for a name that
    # never reaches `wanted` as stale. Keyed by the tests.json file basename
    # (lru-eviction), same as every other entry here, not the declared
    # Problem.slug (debug-lru-eviction) - discover() in this file keys off
    # the filename, and check_difficulty.py's comment about overheat-controller
    # vs overheat-prevention-controller documents the same file/slug split.
    "lru-eviction": {
        "push_front",
        "unlink",
        "move_to_front",
        "pop_back",
    },
    "observer-stock-ticker": {"on_price_change"},  # set_price notifies observers
    # The retry rule. Directory._get asks it on every failed call, and the
    # test input is a wire script, so nothing outside the solution can reach
    # them. _get and _remember are already excluded by their leading underscore.
    "paginated-directory": {"should_retry", "wait_for"},
    # The same shape on the rest of the integration track: a policy or store
    # class the facade consults, and a test input that is a wire script, so
    # only the facade's own methods are ever called from outside.
    "circuit-breaker": {"allow", "record_success", "record_failure"},
    "rate-limited-uploader": {"wait_time", "take"},
    "token-session": {"current", "save", "clear"},
    "tool-calling-agent": {"call"},
    # MinHeap.push is the scheduler's own, reached only from inside
    # Scheduler.add and Scheduler._release, and record_calls only logs the
    # outermost call, so it can never appear in a trace. MinHeap.pop shares
    # its name with Scheduler.pop, which the runner does call from outside,
    # so pop is not exempt and the example still has to show it.
    "task-scheduler": {"push"},
    # The template steps. export calls them in order, nobody else does.
    "template-report-export": {"header", "row", "footer"},
}

BAND = re.compile(r"^[ \t]*#[ \t]*-*[ \t]*level[ \t]+(\d+)[ \t]*-*[ \t]*$", re.IGNORECASE)
SIGNATURE = re.compile(r"^\s*def\s+([A-Za-z_]\w*)")


def read(path):
    with open(path, encoding="utf-8") as handle:
        return handle.read()


def discover():
    found = []
    for folder, _dirs, files in os.walk(ROOT):
        for name in files:
            if name.endswith(".tests.json"):
                found.append((folder, name[: -len(".tests.json")]))
    return sorted(found, key=lambda item: item[1])


def required_by_level(starter):
    """Method name to the level that asks for it, mirroring starter.ts.

    A banded starter gives each level its own band. An unbanded one is a single
    stage problem, so the whole public class belongs to level 1.
    """
    level = 1
    banded = any(BAND.match(line) for line in starter.splitlines())
    found = {}
    for line in starter.splitlines():
        band = BAND.match(line)
        if band:
            level = int(band.group(1))
            continue
        signature = SIGNATURE.match(line)
        if signature and not signature.group(1).startswith("_"):
            found[signature.group(1)] = level if banded else 1
    return found


def called(sample):
    return {call["method"] for step in sample.get("steps", []) for call in step.get("calls", [])}


def example_for(tests, level):
    """What ExampleBlock picks: the first visible, non perf case at the level."""
    for test in tests:
        if test.get("sample") and test["level"] == level and not test.get("perf"):
            return test
    return None


def check(folder, slug):
    starter = read(os.path.join(folder, slug + ".starter.py"))
    ast.parse(starter)
    tests = json.loads(read(os.path.join(folder, slug + ".tests.json")))

    wanted = required_by_level(starter)
    problems = []
    for level in sorted({test["level"] for test in tests}):
        sample = example_for(tests, level)
        if sample is None:
            problems.append("{}: level {} has no sample case to draw an example from".format(slug, level))
            continue
        if not sample.get("steps"):
            problems.append(
                "{}: the level {} example '{}' has no recorded calls, so it "
                "shows raw input instead. Run py scripts/fill_expected.py {}".format(
                    slug, level, sample["name"], slug
                )
            )
            continue
        internal = INTERNAL.get(slug, set())
        seen = called(sample)
        missing = sorted(
            name
            for name, at in wanted.items()
            if at == level and name not in seen and name not in internal
        )
        if missing:
            problems.append(
                "{}: the level {} example '{}' never calls {}".format(
                    slug, level, sample["name"], ", ".join(missing)
                )
            )

    # An exemption for a method that no longer exists is an exemption that
    # will silently cover the next method to take that name.
    stale = sorted(INTERNAL.get(slug, set()) - set(wanted))
    if stale:
        problems.append(
            "{}: INTERNAL exempts {}, which the starter no longer declares".format(
                slug, ", ".join(stale)
            )
        )
    return problems


def main():
    failures = []
    checked = 0
    for folder, slug in discover():
        checked += 1
        failures.extend(check(folder, slug))

    if failures:
        print("{} example(s) leave a required method uncalled:\n".format(len(failures)))
        for failure in failures:
            print(" -", failure)
        print("\nThe example is the first sample case at the level. Extend that")
        print("case so it calls every method the level introduces, then rerun")
        print("py scripts/fill_expected.py <slug>.")
        sys.exit(1)

    print("Checked {} problems. Every example calls every method its level asks for.".format(checked))


main()
