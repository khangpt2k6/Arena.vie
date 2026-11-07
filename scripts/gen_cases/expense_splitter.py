"""Hidden cases for expense-splitter.

Commands: New | User a,b,c | TryUser id |
Expense payer amount people kind [values] | TryExpense (same, reports errors) |
Settle payer payee amount | TrySettle (same, reports errors) |
Bal id | Net id | Simplify

kind is equal, exact, percent or weighted. weighted is the judge's own rule.

simplify is Part 2, so any case that sends a Simplify line is level 2.
"""

PEOPLE = ["alice", "bob", "carol", "dave"]


def targeted():
    return [
        ("A lone user owes nobody", [
            "New", "User alice", "Bal alice", "Net alice", "Simplify",
        ]),
        ("Duplicate user is refused", [
            "New", "User alice", "TryUser alice", "TryUser bob",
            "TryUser bob", "Bal alice",
        ]),
        ("Equal split of an amount that divides", [
            "New", "User alice,bob,carol", "Expense alice 300 alice,bob,carol equal",
            "Bal alice", "Bal bob", "Net alice", "Net bob", "Simplify",
        ]),
        ("Equal split leftovers go to the front", [
            "New", "User alice,bob,carol", "Expense alice 100 alice,bob,carol equal",
            "Bal alice", "Net alice", "Net bob", "Net carol", "Simplify",
        ]),
        ("Equal split of one cent", [
            "New", "User alice,bob,carol", "Expense alice 1 alice,bob,carol equal",
            "Net alice", "Net bob", "Net carol", "Simplify",
        ]),
        ("The payer is not one of the participants", [
            "New", "User alice,bob,carol", "Expense alice 200 bob,carol equal",
            "Net alice", "Net bob", "Net carol", "Bal alice", "Simplify",
        ]),
        ("A single participant owes the whole amount", [
            "New", "User alice,bob", "Expense alice 500 bob equal", "Net alice",
            "Net bob", "Bal bob", "Simplify",
        ]),
        ("Paying for yourself alone changes nothing", [
            "New", "User alice,bob", "Expense alice 500 alice equal",
            "Net alice", "Net bob", "Bal alice", "Simplify",
        ]),
        ("Exact split with the right number of values", [
            "New", "User alice,bob,carol",
            "Expense alice 1000 alice,bob,carol exact 400,300,300",
            "Net alice", "Net bob", "Net carol", "Bal alice", "Simplify",
        ]),
        ("Exact split with a wrong count", [
            "New", "User alice,bob,carol",
            "TryExpense alice 1000 alice,bob,carol exact 500,500",
            "TryExpense alice 1000 alice,bob,carol exact 100,200,300,400",
            "Net alice", "Net bob",
        ]),
        ("Exact split that does not add up", [
            "New", "User alice,bob",
            "TryExpense alice 1000 alice,bob exact 400,400",
            "TryExpense alice 1000 alice,bob exact 900,900",
            "Net alice", "Net bob",
        ]),
        ("Exact split with a zero share", [
            "New", "User alice,bob,carol",
            "Expense alice 900 alice,bob,carol exact 0,900,0",
            "Net alice", "Net bob", "Net carol", "Simplify",
        ]),
        ("Percent split that divides cleanly", [
            "New", "User alice,bob,carol",
            "Expense alice 1000 alice,bob,carol percent 50,30,20",
            "Net alice", "Net bob", "Net carol", "Bal alice", "Simplify",
        ]),
        ("Percent split leftovers go to the front", [
            "New", "User alice,bob,carol",
            "Expense alice 1000 alice,bob,carol percent 33,33,34",
            "Net alice", "Net bob", "Net carol", "Simplify",
        ]),
        ("Percent split that does not total a hundred", [
            "New", "User alice,bob",
            "TryExpense alice 1000 alice,bob percent 50,40",
            "TryExpense alice 1000 alice,bob percent 60,60",
            "TryExpense alice 1000 alice,bob percent 100,0",
            "Net alice", "Net bob",
        ]),
        ("A hundred percent on one person", [
            "New", "User alice,bob",
            "Expense alice 750 alice,bob percent 0,100", "Net alice",
            "Net bob", "Bal bob", "Simplify",
        ]),
        ("The judge's own weighted rule", [
            "New", "User alice,bob,carol",
            "Expense alice 1000 alice,bob,carol weighted 1,2,2",
            "Net alice", "Net bob", "Net carol", "Simplify",
        ]),
        ("A weighted rule with lopsided weights", [
            "New", "User alice,bob",
            "Expense alice 999 alice,bob weighted 1,98", "Net alice",
            "Net bob", "Bal alice", "Simplify",
        ]),
        ("An unknown payer is rejected", [
            "New", "User alice,bob",
            "TryExpense ghost 100 alice,bob equal",
            "TryExpense alice 100 alice,ghost equal", "Net alice", "Net bob",
        ]),
        ("Nobody owes anything before the first expense", [
            "New", "User alice,bob", "Net alice", "Net bob",
        ]),
        ("A rejected expense leaves the ledger untouched", [
            "New", "User alice,bob", "Expense alice 100 alice,bob equal",
            "Net alice", "TryExpense ghost 100 alice,bob equal",
            "TryExpense alice 100 alice,bob exact 1,2", "Net alice",
            "Net bob", "Bal alice",
        ]),
        ("Settling exactly clears the debt", [
            "New", "User alice,bob", "Expense alice 100 alice,bob equal",
            "Net bob", "Settle bob alice 50", "Net bob", "Net alice",
            "Bal alice", "Simplify",
        ]),
        ("Settling part of a debt", [
            "New", "User alice,bob", "Expense alice 1000 alice,bob equal",
            "Settle bob alice 200", "Net bob", "Bal bob", "Simplify",
        ]),
        ("Settling past the debt turns it around", [
            "New", "User alice,bob", "Expense alice 100 alice,bob equal",
            "Settle bob alice 500", "Net bob", "Net alice", "Bal alice",
            "Simplify",
        ]),
        ("Settling between strangers creates a debt", [
            "New", "User alice,bob,carol", "Settle carol alice 400",
            "Net carol", "Net alice", "Bal alice", "Simplify",
        ]),
        ("Settle rejects an unknown user", [
            "New", "User alice,bob", "TrySettle ghost alice 10",
            "TrySettle alice ghost 10", "Net alice", "Net bob",
        ]),
        ("Balances leave out anyone at zero", [
            "New", "User alice,bob,carol", "Expense alice 100 alice,bob equal",
            "Bal alice", "Bal carol", "Settle bob alice 50", "Bal alice",
            "Bal bob",
        ]),
        ("Balances are sorted by the other user id", [
            "New", "User alice,bob,carol,dave",
            "Expense alice 300 bob,carol,dave equal", "Bal alice", "Bal bob",
            "Net alice",
        ]),
        ("Both signs appear in one balance line", [
            "New", "User alice,bob,carol",
            "Expense bob 200 alice,bob equal",
            "Expense alice 300 alice,carol equal", "Bal alice", "Net alice",
            "Simplify",
        ]),
        ("Simplify on a settled group", [
            "New", "User alice,bob", "Expense alice 100 alice,bob equal",
            "Settle bob alice 50", "Simplify", "Net alice", "Net bob",
        ]),
        ("Simplify reports without moving the ledger", [
            "New", "User alice,bob,carol",
            "Expense alice 300 alice,bob,carol equal", "Simplify",
            "Net alice", "Net bob", "Simplify", "Bal alice",
        ]),
        ("Simplify collapses a chain of debts", [
            "New", "User alice,bob,carol",
            "Expense alice 300 alice,bob,carol equal",
            "Expense bob 300 alice,bob,carol equal",
            "Expense carol 300 alice,bob,carol equal", "Simplify",
            "Net alice", "Net bob", "Net carol",
        ]),
        ("Simplify breaks ties on the lower id", [
            "New", "User alice,bob,carol,dave",
            "Expense alice 200 carol,dave equal",
            "Expense bob 200 carol,dave equal", "Simplify", "Net alice",
            "Net carol",
        ]),
        ("Four people and three different rules", [
            "New", "User alice,bob,carol,dave",
            "Expense alice 1000 alice,bob,carol,dave equal",
            "Expense bob 600 alice,bob percent 50,50",
            "Expense carol 700 carol,dave exact 300,400",
            "Net alice", "Net bob", "Net carol", "Net dave", "Simplify",
        ]),
        ("Everything nets back to zero", [
            "New", "User alice,bob,carol",
            "Expense alice 900 alice,bob,carol equal",
            "Expense bob 900 alice,bob,carol equal",
            "Expense carol 900 alice,bob,carol equal", "Net alice",
            "Net bob", "Net carol", "Bal alice", "Simplify",
        ]),
    ]


def fuzz(rng, count, simplify=True, first=1):
    made = []
    for index in range(first - 1, first - 1 + count):
        people = PEOPLE[: rng.randint(2, 4)]
        lines = ["New", "User " + ",".join(people)]
        for _step in range(rng.randint(4, 9)):
            payer = rng.choice(people)
            participants = rng.sample(people, rng.randint(1, len(people)))
            amount = rng.choice([1, 3, 100, 101, 999, 1000, 5000])
            kind = rng.choice(["equal", "equal", "exact", "percent", "weighted"])
            if kind == "exact":
                shares = [amount // len(participants)] * len(participants)
                shares[0] += amount - sum(shares)
                line = "Expense %s %d %s exact %s" % (
                    payer, amount, ",".join(participants),
                    ",".join(str(value) for value in shares))
            elif kind == "percent":
                cuts = [100 // len(participants)] * len(participants)
                cuts[0] += 100 - sum(cuts)
                line = "Expense %s %d %s percent %s" % (
                    payer, amount, ",".join(participants),
                    ",".join(str(value) for value in cuts))
            elif kind == "weighted":
                weights = [rng.randint(1, 5) for _ in participants]
                line = "Expense %s %d %s weighted %s" % (
                    payer, amount, ",".join(participants),
                    ",".join(str(value) for value in weights))
            else:
                line = "Expense %s %d %s equal" % (
                    payer, amount, ",".join(participants))
            lines.append(line)
            if rng.random() < 0.3:
                first, second = rng.sample(people, 2)
                lines.append("Settle %s %s %d" % (first, second, rng.randint(1, 400)))
        for person in people:
            lines.append("Net %s" % person)
            lines.append("Bal %s" % person)
        if simplify:
            lines.append("Simplify")
        made.append(("Random ledger %d" % (index + 1), lines))
    return made


# Shown to the solver, because nothing else demonstrates what the two error
# reporting commands print.
VISIBLE = {
    "Duplicate user is refused",
    "Settle rejects an unknown user",
}


def level_of(lines):
    return 2 if "Simplify" in lines else 1


def cases(rng):
    out = []
    for name, lines in targeted():
        out.append({
            "name": name,
            "level": level_of(lines),
            "sample": name in VISIBLE,
            "input": "\n".join(lines),
        })
    for name, lines in fuzz(rng, 16):
        out.append({"name": name, "level": level_of(lines), "input": "\n".join(lines)})
    # Random ledgers that stop before settling up, so Part 1 gets random
    # coverage too. They come last, so the cases above keep their ids.
    for name, lines in fuzz(rng, 8, simplify=False, first=17):
        out.append({"name": name, "level": level_of(lines), "input": "\n".join(lines)})
    return out
