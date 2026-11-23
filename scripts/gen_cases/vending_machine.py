"""Hidden cases for vending-machine.

Commands: New [coin:count ...] | Restock item count price | Insert coin |
Buy item | Refund

Part 2 gives New the coins the machine starts with, so a case whose New line
has coins is level 2 and every other case is level 1.
"""

ITEMS = ["cola", "chips", "gum", "water"]
GOOD = [5, 10, 25, 100]


def run(rng, with_box):
    if with_box:
        lines = ["New " + " ".join("%d:%d" % (c, rng.randint(0, 3)) for c in (100, 25, 10, 5))]
    else:
        lines = ["New"]
    for item in ITEMS[:3]:
        lines.append("Restock %s %d %d" % (item, rng.randint(0, 3), rng.choice([35, 50, 65, 75, 90, 125])))
    for _step in range(rng.randint(14, 26)):
        roll = rng.random()
        if roll < 0.45:
            coin = rng.choice(GOOD) if rng.random() < 0.9 else rng.choice([1, 3, 20, 50, 0, -5])
            lines.append("Insert %d" % coin)
        elif roll < 0.75:
            lines.append("Buy %s" % rng.choice(ITEMS))
        elif roll < 0.85:
            lines.append("Refund")
        else:
            lines.append("Restock %s %d %d" % (rng.choice(ITEMS), rng.randint(0, 2), rng.choice([40, 55, 60, 80, 100])))
    lines.append("Refund")
    return lines


def level_of(lines):
    return 2 if lines[0] != "New" else 1


def cases(rng):
    out = []
    for index in range(10):
        lines = run(rng, False)
        out.append({"name": "Random machine run %d" % (index + 1), "level": level_of(lines),
                    "input": "\n".join(lines)})
    for index in range(10):
        lines = run(rng, True)
        out.append({"name": "Random machine run with a coin box %d" % (index + 1),
                    "level": level_of(lines), "input": "\n".join(lines)})
    return out
