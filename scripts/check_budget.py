"""Hold every problem's time budget inside the band its difficulty implies.

`budgetMinutes` is what the countdown on the problem page starts at. It is
authored per problem rather than derived, because a four level simulation and a
one idea pattern drill can share a difficulty and still cost an hour apart.
Authored numbers drift, though, and a Hard problem quietly carrying 20 minutes
would put a countdown on screen that is wrong in the direction that makes
somebody feel slow.

So the rule is a band per difficulty rather than a formula: wide enough that
the judgement stays with whoever writes the problem, narrow enough that a
number in the wrong band is a failure rather than a nuance. Multiples of five
because the page shows "35 min" and 37 would be false precision about a guess.

    py scripts/check_budget.py
"""

import os
import re
import sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "problems")

# Lower and upper bound, inclusive.
BANDS = {
    "Easy": (15, 30),
    "Medium": (30, 50),
    "Hard": (45, 90),
}

# An output quiz is one snippet to read, so it is minutes rather than a round.
QUIZ_BANDS = {
    "Easy": (5, 10),
    "Medium": (5, 15),
    "Hard": (10, 20),
}
QUIZ = re.compile(r"= defineQuiz\(")

# A system design round is one interview slot, and the real ones run 45 to 60
# minutes whatever the prompt, so the band is the slot rather than the rating.
DESIGN_BANDS = {
    "Easy": (40, 50),
    "Medium": (45, 60),
    "Hard": (50, 60),
}
DESIGN = re.compile(r"= defineSystemDesign\(")

STEP = 5

SLUG = re.compile(r"^  slug: '([^']+)',$", re.M)
DIFFICULTY = re.compile(r"^  difficulty: '([^']+)',$", re.M)
BUDGET = re.compile(r"^  budgetMinutes: (-?\d+),$", re.M)


def read(path):
    with open(path, encoding="utf-8") as handle:
        return handle.read()


def discover():
    for folder, _dirs, files in os.walk(ROOT):
        for name in sorted(files):
            if not name.endswith(".ts") or name.endswith(".d.ts"):
                continue
            path = os.path.join(folder, name)
            text = read(path)
            slug = SLUG.search(text)
            if slug:
                yield slug.group(1), path, text


def main():
    problems = sorted(discover())
    if not problems:
        print("No problems found.", file=sys.stderr)
        return 1

    failures = []
    rows = []

    for slug, path, text in problems:
        difficulty = DIFFICULTY.search(text)
        budget = BUDGET.search(text)
        where = os.path.relpath(path, os.path.join(ROOT, "..", ".."))

        if not difficulty:
            failures.append("%s (%s): no difficulty" % (slug, where))
            continue
        if not budget:
            failures.append(
                "%s (%s): no budgetMinutes. Every problem needs one; the "
                "countdown has nothing to start at without it." % (slug, where)
            )
            continue

        rating = difficulty.group(1)
        minutes = int(budget.group(1))
        bands = QUIZ_BANDS if QUIZ.search(text) else DESIGN_BANDS if DESIGN.search(text) else BANDS
        low, high = bands.get(rating, (0, 0))

        if rating not in BANDS:
            failures.append("%s: unknown difficulty %r" % (slug, rating))
        elif not low <= minutes <= high:
            failures.append(
                "%s: %s is rated %s, whose band is %d-%d minutes, but carries "
                "%d. Either the budget is wrong or the rating is."
                % (slug, where, rating, low, high, minutes)
            )
        elif minutes % STEP:
            failures.append(
                "%s: %d is not a multiple of %d. The page shows this as a round "
                "number of minutes." % (slug, minutes, STEP)
            )

        rows.append((rating, minutes, slug))

    rows.sort(key=lambda row: ({"Easy": 0, "Medium": 1, "Hard": 2}[row[0]], -row[1], row[2]))
    for rating, minutes, slug in rows:
        print("%-6s %3d min  %s" % (rating, minutes, slug))

    if failures:
        print("", file=sys.stderr)
        for line in failures:
            print(" - %s" % line, file=sys.stderr)
        print("\n%d budget problem(s)." % len(failures), file=sys.stderr)
        return 1

    total = sum(row[1] for row in rows)
    print(
        "\nChecked %d budgets. Every one sits in its difficulty's band. "
        "The whole set is %d minutes, about %.1f hours."
        % (len(rows), total, total / 60.0)
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
