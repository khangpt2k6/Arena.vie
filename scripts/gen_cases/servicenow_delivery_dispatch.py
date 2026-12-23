"""Hidden cases for servicenow-delivery-dispatch.

Commands: New reach | Partner name x y | Place id x y | TryPlace id x y |
Deliver id x y | TryDeliver id x y | Cancel id | Status id | Who id | Free

Part 1 runs use reach 100 and keep every point within 20 of the origin, so
no distance can pass 80 and reach never stops a match. Part 2 runs use a
small reach, and that is what makes them level 2.
"""

PART1_REACH = 100
NAMES = ["ann", "bob", "cy", "dee", "eli"]


def point(rng):
    return rng.randint(-20, 20), rng.randint(-20, 20)


def run(rng, reach):
    lines = ["New %d" % reach]
    placed = []
    partners = set()
    used = 0
    for _step in range(rng.randint(20, 34)):
        roll = rng.random()
        if roll < 0.14:
            available = [name for name in NAMES if name not in partners]
            if available:
                name = rng.choice(available)
                partners.add(name)
                x, y = point(rng)
                lines.append("Partner %s %d %d" % (name, x, y))
        elif roll < 0.48:
            x, y = point(rng)
            order = "o%d" % used
            used += 1
            lines.append("Place %s %d %d" % (order, x, y))
            placed.append(order)
        elif roll < 0.52 and placed:
            lines.append("TryPlace %s 0 0" % rng.choice(placed))
        elif roll < 0.70 and placed:
            # Deliver may be refused when the order is not out, so always Try.
            x, y = point(rng)
            lines.append("TryDeliver %s %d %d" % (rng.choice(placed), x, y))
        elif roll < 0.78 and placed:
            lines.append("Cancel %s" % rng.choice(placed))
        elif roll < 0.86 and placed:
            lines.append("Status %s" % rng.choice(placed))
        elif roll < 0.93 and placed:
            lines.append("Who %s" % rng.choice(placed))
        else:
            lines.append("Free")
    for order in placed:
        lines.append("Status %s" % order)
    lines.append("Free")
    return lines


def runs_with_deliver(rng, reach, count, label):
    """Random runs at one reach.

    The generator cannot see state, so every delivery is a TryDeliver line.
    It still judges the refusal message, and the Status, Who and Free lines
    that follow check what a successful delivery changed.
    """
    made = []
    for index in range(count):
        made.append(("%s %d" % (label, index + 1), run(rng, reach)))
    return made


def level_of(lines):
    return 1 if lines[0] == "New %d" % PART1_REACH else 2


def cases(rng):
    out = []
    runs = (runs_with_deliver(rng, PART1_REACH, 10, "Random dispatch run")
            + runs_with_deliver(rng, rng.choice([3, 5, 8]), 4, "Random dispatch run in reach")
            + runs_with_deliver(rng, rng.choice([6, 10, 15]), 4, "Random dispatch run in wider reach"))
    for name, lines in runs:
        out.append({"name": name, "level": level_of(lines), "input": "\n".join(lines)})
    return out
