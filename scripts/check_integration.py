"""Hold the integration track to the two things that make it deterministic.

The collaborator is written by the judge and injected by the runner, and its
clock is virtual. Both are easy to break by accident: a starter that imports a
real HTTP library, or a reference that calls time.sleep, turns a judged number
into something that depends on the network or on wall clock time.

    py scripts/check_integration.py
"""

import glob
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
FOLDER = os.path.join(HERE, "..", "src", "problems", "integration")

NETWORK = re.compile(r"^\s*(?:import|from)\s+(requests|urllib|http|socket|asyncio)\b", re.M)
REAL_SLEEP = re.compile(r"\btime\.sleep\s*\(")

failures = []


def read(path):
    return open(path, encoding="utf-8").read()


for path in sorted(glob.glob(os.path.join(FOLDER, "*.tests.json"))):
    slug = os.path.basename(path)[: -len(".tests.json")]
    starter = read(os.path.join(FOLDER, slug + ".starter.py"))
    reference = read(os.path.join(FOLDER, slug + ".reference.py"))
    runner = read(os.path.join(FOLDER, slug + ".runner.py"))

    for name, source in (("starter", starter), ("reference", reference)):
        hit = NETWORK.search(source)
        if hit:
            failures.append(
                "{}: the {} imports {}. The collaborator is injected, not fetched.".format(
                    slug, name, hit.group(1)
                )
            )
        if REAL_SLEEP.search(source):
            failures.append(
                "{}: the {} calls time.sleep. Waiting is the client's virtual clock.".format(
                    slug, name
                )
            )

    if REAL_SLEEP.search(runner):
        failures.append("{}: the runner calls time.sleep, so its clock is not virtual".format(slug))

    # The whole point of the track is that the solver does not write the thing
    # they are integrating with. If the starter defines the client, they do.
    if "class ApiClient" not in runner and "Client" not in runner:
        failures.append("{}: the runner defines no client to inject".format(slug))
    if re.search(r"^class \w*Client\b", starter, re.M):
        failures.append(
            "{}: the starter defines the client. It has to come from the runner.".format(slug)
        )

if failures:
    for line in failures:
        print("FAIL " + line)
    raise SystemExit("{} problem(s) with the integration track".format(len(failures)))

print("integration track checks passed")
