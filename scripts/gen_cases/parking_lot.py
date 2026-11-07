"""Hidden cases for parking-lot.

Commands: New s m l | Floor s m l | Park plate size | Leave plate hours |
Find plate | Avail size | Occ | Fill count size | Perf rounds size
"""

SIZES = ["small", "medium", "large"]


def targeted():
    """Named edge cases, each aimed at one rule in the statement."""
    return [
        ("Empty lot refuses everything", [
            "New 0 0 0", "Park a small", "Park b medium", "Park c large",
            "Avail small", "Avail medium", "Avail large", "Occ", "Find a",
        ]),
        ("Only small spots exist", [
            "New 3 0 0", "Avail small", "Avail medium", "Avail large",
            "Park a small", "Park b medium", "Park c large", "Occ",
        ]),
        ("Only large spots exist", [
            "New 0 0 2", "Avail small", "Avail medium", "Avail large",
            "Park a small", "Park b medium", "Park c large", "Occ",
        ]),
        ("Only medium spots exist", [
            "New 0 2 0", "Park a small", "Park b small", "Park c small",
            "Avail small", "Avail medium", "Avail large", "Occ",
        ]),
        ("Medium vehicle never takes a small spot", [
            "New 5 1 0", "Park m1 medium", "Park m2 medium", "Avail medium",
            "Avail small", "Occ",
        ]),
        ("Large vehicle only takes large spots", [
            "New 4 4 1", "Park l1 large", "Park l2 large", "Avail large",
            "Avail medium", "Avail small", "Occ",
        ]),
        ("Small vehicle walks up through every size", [
            "New 1 1 1", "Park a small", "Park b small", "Park c small",
            "Park d small", "Find a", "Find b", "Find c", "Occ",
        ]),
        ("Spot labels are one based per size", [
            "New 3 3 3", "Park a small", "Park b small", "Park c small",
            "Park d medium", "Park e large", "Find c", "Find d", "Find e",
        ]),
        ("Leaving returns the exact freed label", [
            "New 3 0 0", "Park a small", "Park b small", "Park c small",
            "Leave b 1", "Occ", "Park d small", "Find d", "Occ",
        ]),
        ("Freed spot is reused before untouched ones", [
            "New 4 0 0", "Park a small", "Park b small", "Leave a 1",
            "Park c small", "Find c", "Park d small", "Find d", "Occ",
        ]),
        ("Fee is zero hours billed as one", [
            "New 1 1 1", "Park a small", "Leave a 0", "Park b medium",
            "Leave b 0", "Park c large", "Leave c 0",
        ]),
        ("Fee scales with the hours", [
            "New 0 0 1", "Park a large", "Leave a 1", "Park b large",
            "Leave b 24", "Park c large", "Leave c 100",
        ]),
        ("Fee follows the spot, not the vehicle", [
            "New 0 0 3", "Park a small", "Leave a 2", "Park b medium",
            "Leave b 2", "Park c large", "Leave c 2",
        ]),
        ("Small vehicle in a medium spot pays medium", [
            "New 1 1 0", "Park a small", "Park b small", "Leave b 3",
            "Leave a 3",
        ]),
        ("Leaving an unknown plate", [
            "New 1 0 0", "Leave ghost 5", "Park a small", "Leave a 1",
            "Leave a 1", "Find a", "Occ",
        ]),
        ("Find before and after parking", [
            "New 2 0 0", "Find a", "Park a small", "Find a", "Leave a 1",
            "Find a",
        ]),
        ("Duplicate plate is refused in every size", [
            "New 2 2 2", "Park a small", "Park a small", "Park a medium",
            "Park a large", "Find a", "Occ",
        ]),
        ("A plate can return after it leaves", [
            "New 1 0 0", "Park a small", "Leave a 1", "Park a small",
            "Find a", "Leave a 2", "Park a small", "Occ",
        ]),
        ("Available counts every larger free spot", [
            "New 2 3 4", "Avail small", "Avail medium", "Avail large",
            "Park a large", "Avail small", "Avail medium", "Avail large",
        ]),
        ("Available drops as each size fills", [
            "New 1 1 1", "Avail small", "Park a small", "Avail small",
            "Park b small", "Avail small", "Park c small", "Avail small",
            "Avail medium", "Avail large",
        ]),
        ("Available recovers after a departure", [
            "New 2 1 0", "Park a small", "Park b small", "Park c small",
            "Avail small", "Leave b 1", "Avail small", "Leave c 1",
            "Avail small", "Avail medium",
        ]),
        ("Occupancy prints all three groups when empty", [
            "New 0 0 0", "Occ", "Park a small", "Occ",
        ]),
        ("Occupancy tracks a lopsided lot", [
            "New 5 0 1", "Occ", "Park a small", "Park b small", "Occ",
            "Park c large", "Occ", "Leave a 1", "Occ",
        ]),
        ("Filling then emptying the whole lot", [
            "New 2 2 2", "Fill 2 small", "Fill 2 medium", "Fill 2 large",
            "Occ", "Avail small", "Park x small", "Leave fs0 1",
            "Leave fs1 1", "Leave fm0 1", "Leave fm1 1", "Leave fl0 1",
            "Leave fl1 1", "Occ",
        ]),
        ("Overflow keeps working after the lot drains", [
            "New 1 1 1", "Park a small", "Park b small", "Park c small",
            "Park d small", "Leave a 1", "Park d small", "Find d", "Occ",
        ]),
        ("Every size parks and leaves in one run", [
            "New 1 1 1", "Park s small", "Park m medium", "Park l large",
            "Occ", "Avail small", "Leave s 1", "Leave m 2", "Leave l 3",
            "Occ", "Avail small",
        ]),
        ("Large spots absorb the medium overflow", [
            "New 0 1 3", "Park a medium", "Park b medium", "Park c medium",
            "Park d medium", "Park e medium", "Occ", "Avail medium",
        ]),
        ("A full lot answers find and available correctly", [
            "New 1 1 1", "Fill 1 small", "Fill 1 medium", "Fill 1 large",
            "Avail small", "Avail medium", "Avail large", "Find fs0",
            "Find fm0", "Find fl0", "Park z small", "Occ",
        ]),
        ("Leave then find the same plate twice", [
            "New 2 0 0", "Park a small", "Park b small", "Leave a 4",
            "Find a", "Find b", "Leave b 4", "Find b", "Occ",
        ]),
        ("One spot cycled many times", [
            "New 1 0 0", "Park a small", "Leave a 1", "Park b small",
            "Leave b 2", "Park c small", "Leave c 3", "Park d small",
            "Find d", "Occ",
        ]),
        ("Medium overflow does not touch the small row", [
            "New 3 1 1", "Park m1 medium", "Park m2 medium", "Park m3 medium",
            "Occ", "Avail small", "Avail medium",
        ]),
        ("A big lot fills in label order", [
            "New 6 0 0", "Fill 6 small", "Find fs0", "Find fs5", "Occ",
            "Leave fs3 1", "Park late small", "Find late",
        ]),
        ("Leaving in reverse frees in reverse", [
            "New 3 0 0", "Fill 3 small", "Leave fs2 1", "Leave fs1 1",
            "Leave fs0 1", "Occ", "Park a small", "Find a",
        ]),
        ("Hours of one across every spot size", [
            "New 1 1 1", "Park a small", "Leave a 1", "Park b medium",
            "Leave b 1", "Park c large", "Leave c 1", "Occ",
        ]),
        ("Interleaved sizes never collide", [
            "New 2 2 2", "Park a small", "Park b large", "Park c medium",
            "Park d small", "Park e large", "Find a", "Find b", "Find c",
            "Find d", "Find e", "Occ",
        ]),
        ("Available for large ignores smaller free spots", [
            "New 9 9 1", "Avail large", "Park a large", "Avail large",
            "Leave a 1", "Avail large", "Occ",
        ]),
        ("Repeated occupancy calls do not mutate", [
            "New 1 1 0", "Park a small", "Occ", "Occ", "Occ", "Avail small",
            "Avail small", "Find a", "Find a",
        ]),
        ("Unknown plate leaves the lot untouched", [
            "New 1 1 1", "Park a small", "Leave nobody 9", "Occ",
            "Avail small", "Find a", "Leave a 1", "Occ",
        ]),
    ]


def fuzz(rng, count):
    """Random command scripts. The reference decides what they should print."""
    made = []
    for index in range(count):
        small = rng.randint(0, 3)
        medium = rng.randint(0, 3)
        large = rng.randint(0, 3)
        lines = ["New %d %d %d" % (small, medium, large)]
        live = []
        used = 0
        for _step in range(rng.randint(12, 26)):
            roll = rng.random()
            if roll < 0.42 or not live:
                plate = "v%d" % used
                used += 1
                lines.append("Park %s %s" % (plate, rng.choice(SIZES)))
                live.append(plate)
            elif roll < 0.62:
                plate = live.pop(rng.randrange(len(live)))
                lines.append("Leave %s %d" % (plate, rng.choice([0, 1, 2, 5, 12])))
            elif roll < 0.76:
                lines.append("Find %s" % rng.choice(live + ["ghost"]))
            elif roll < 0.90:
                lines.append("Avail %s" % rng.choice(SIZES))
            else:
                lines.append("Occ")
        lines.append("Occ")
        lines.append("Avail small")
        made.append(("Random workload %d" % (index + 1), lines))
    return made


def fuzz_floors(rng, count):
    """Part 2 workloads: the lot starts small and gains floors as it goes."""
    made = []
    for index in range(count):
        lines = ["New %d %d %d" % (rng.randint(0, 2), rng.randint(0, 2), rng.randint(0, 1))]
        floors = 1
        # Every workload adds at least one floor, at a random point.
        first_floor_at = rng.randint(0, 8)
        live = []
        used = 0
        for step in range(rng.randint(16, 30)):
            roll = rng.random()
            if (roll < 0.12 or step == first_floor_at) and floors < 10:
                lines.append("Floor %d %d %d" % (rng.randint(0, 2), rng.randint(0, 2), rng.randint(0, 2)))
                floors += 1
            elif roll < 0.50 or not live:
                plate = "v%d" % used
                used += 1
                lines.append("Park %s %s" % (plate, rng.choice(SIZES)))
                live.append(plate)
            elif roll < 0.66:
                plate = live.pop(rng.randrange(len(live)))
                lines.append("Leave %s %d" % (plate, rng.choice([0, 1, 2, 5])))
            elif roll < 0.80:
                lines.append("Find %s" % rng.choice(live))
            elif roll < 0.92:
                lines.append("Avail %s" % rng.choice(SIZES))
            else:
                lines.append("Occ")
        lines.append("Occ")
        made.append(("Random workload with floors %d" % (index + 1), lines))
    return made


def cases(rng):
    out = []
    for name, lines in targeted():
        out.append({"name": name, "level": 1, "input": "\n".join(lines)})
    for name, lines in fuzz(rng, 12):
        out.append({"name": name, "level": 1, "input": "\n".join(lines)})

    # Scale. The lot stays nearly full, so every park has to reach past
    # thousands of taken spots to find the one that is free.
    out.append({
        "name": "Scale: twenty thousand park and leave pairs",
        "level": 1,
        "perf": True,
        "timeoutMs": 8000,
        "input": "\n".join([
            "New 400 400 400",
            "Fill 399 small",
            "Fill 399 medium",
            "Fill 399 large",
            "Perf 4000 small",
            "Perf 3000 medium",
            "Perf 3000 large",
            "Occ",
        ]),
    })
    out.append({
        "name": "Scale: a full lot refuses ten thousand times",
        "level": 1,
        "perf": True,
        "timeoutMs": 6000,
        "input": "\n".join([
            "New 300 300 300",
            "Fill 300 small",
            "Fill 300 medium",
            "Fill 300 large",
            "Perf 10000 large",
            "Avail small",
            "Occ",
        ]),
    })

    # Part 2. Appended after every Part 1 case so the generated ids above keep
    # their numbers.
    for name, lines in fuzz_floors(rng, 8):
        out.append({"name": name, "level": 2, "input": "\n".join(lines)})
    return out
