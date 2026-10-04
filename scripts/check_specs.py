"""Catch spec claims that cannot be true.

The one that bit us: LRU Cache said every operation runs in constant time,
while `keys` returns a list of every key held and can never beat O(n). A solver
reads that, cannot reconcile it, and has no way to know which half is wrong.

A blanket claim over all operations is almost always false, because these
problems all have at least one method that reports a collection. State the
complexity per method instead.

    py scripts/check_specs.py
"""

import os
import re
import sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "problems")

BLANKET = re.compile(
    r"(every|all|each)\s+(operation|method|call)s?\b[^.]{0,80}?"
    r"(O\(1\)|constant time)",
    re.IGNORECASE,
)
REVERSED = re.compile(
    r"(O\(1\)|constant time)[^.]{0,80}?\b(every|all|each)\s+(operation|method|call)s?",
    re.IGNORECASE,
)


def sections(source):
    """The description and the source, each a field a solver reads."""
    found = []
    for label in ("description", "source"):
        head = "const {} = `".format(label)
        if head not in source:
            continue
        body = source.split(head, 1)[1]
        found.append((label, body.split("\n`\n", 1)[0]))
    return found


def check_file(path, label, text):
    problems = []
    for pattern in (BLANKET, REVERSED):
        for match in pattern.finditer(text):
            problems.append(
                "{}: {} claims '{}'".format(
                    os.path.basename(path), label, " ".join(match.group(0).split())
                )
            )
    return problems


def main():
    failures = []
    checked = 0
    for folder, _dirs, files in os.walk(ROOT):
        for name in sorted(files):
            path = os.path.join(folder, name)
            if name.endswith(".ts"):
                source = open(path, encoding="utf-8").read()
                for label, text in sections(source):
                    checked += 1
                    failures.extend(check_file(path, label, text))
            elif name.endswith((".starter.py", ".reference.py", ".starter.js", ".reference.js")):
                source = open(path, encoding="utf-8").read()
                checked += 1
                failures.extend(check_file(path, "docstring", source))

    if failures:
        print("{} blanket complexity claims:\n".format(len(failures)))
        for failure in failures:
            print(" -", failure)
        print("\nState the complexity per method instead. A method that returns n")
        print("items cannot be O(1), so a claim over every operation is false.")
        sys.exit(1)

    print("Checked {} files. No blanket complexity claims.".format(checked))


main()
