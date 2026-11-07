"""Hidden cases for lru-cache.

Commands: New cap | Put key value [ttl] | Tick seconds | Get key | Keys |
Size | Stats | Seed count | Perf ops span [ttl]
"""


def targeted():
    return [
        ("Fresh cache reports nothing", [
            "New 3", "Size", "Keys", "Stats", "Get a", "Size", "Stats",
        ]),
        ("Capacity zero never stores anything", [
            "New 0", "Put a 1", "Put b 2", "Size", "Keys", "Get a", "Get b",
            "Stats",
        ]),
        ("Capacity zero counts misses but never evictions", [
            "New 0", "Get a", "Get b", "Get c", "Stats", "Put x 1", "Stats",
            "Size",
        ]),
        ("Capacity one evicts on every new key", [
            "New 1", "Put a 1", "Keys", "Put b 2", "Keys", "Get a", "Get b",
            "Put c 3", "Keys", "Stats", "Size",
        ]),
        ("Capacity one updating the only key never evicts", [
            "New 1", "Put a 1", "Put a 2", "Put a 3", "Get a", "Size",
            "Keys", "Stats",
        ]),
        ("Eviction fires exactly at the boundary", [
            "New 3", "Put a 1", "Put b 2", "Put c 3", "Stats", "Size",
            "Put d 4", "Stats", "Keys", "Get a",
        ]),
        ("Reading refreshes recency, writing does too", [
            "New 3", "Put a 1", "Put b 2", "Put c 3", "Get a", "Put d 4",
            "Keys", "Get b", "Put e 5", "Keys",
        ]),
        ("Updating an existing key refreshes it", [
            "New 3", "Put a 1", "Put b 2", "Put c 3", "Put a 9", "Put d 4",
            "Keys", "Get a", "Get b",
        ]),
        ("Updating at capacity never evicts", [
            "New 2", "Put a 1", "Put b 2", "Put a 10", "Put b 20", "Put a 30",
            "Size", "Stats", "Keys", "Get a", "Get b",
        ]),
        ("A miss leaves the order alone", [
            "New 3", "Put a 1", "Put b 2", "Put c 3", "Get zz", "Keys",
            "Put d 4", "Keys", "Stats",
        ]),
        ("Keys are most recently used first", [
            "New 4", "Put a 1", "Put b 2", "Put c 3", "Put d 4", "Keys",
            "Get a", "Keys", "Get c", "Keys",
        ]),
        ("Repeated reads of one key hold it at the front", [
            "New 3", "Put a 1", "Put b 2", "Put c 3", "Get a", "Get a",
            "Get a", "Keys", "Put d 4", "Keys", "Get b",
        ]),
        ("Counters only ever go up", [
            "New 2", "Stats", "Get a", "Stats", "Put a 1", "Stats", "Get a",
            "Stats", "Put b 2", "Put c 3", "Stats", "Get a", "Stats",
        ]),
        ("A put never touches the hit or miss counters", [
            "New 2", "Put a 1", "Put b 2", "Put c 3", "Put d 4", "Put e 5",
            "Stats", "Size",
        ]),
        ("Only misses", [
            "New 5", "Get a", "Get b", "Get c", "Get d", "Stats", "Size",
            "Keys",
        ]),
        ("Every eviction is counted once", [
            "New 1", "Put a 1", "Put b 2", "Put c 3", "Put d 4", "Put e 5",
            "Stats", "Size", "Keys",
        ]),
        ("Size never passes the capacity", [
            "New 3", "Put a 1", "Size", "Put b 2", "Size", "Put c 3", "Size",
            "Put d 4", "Size", "Put e 5", "Size", "Keys",
        ]),
        ("Value overwrite reads back the new value", [
            "New 3", "Put a 1", "Get a", "Put a 42", "Get a", "Put a 0",
            "Get a", "Size", "Stats",
        ]),
        ("A value of zero is still a hit", [
            "New 2", "Put a 0", "Get a", "Stats", "Get missing", "Stats",
        ]),
        ("Evicted key comes back as a miss then a fresh entry", [
            "New 2", "Put a 1", "Put b 2", "Put c 3", "Get a", "Put a 7",
            "Get a", "Keys", "Stats",
        ]),
        ("Large capacity never evicts", [
            "New 100", "Seed 40", "Size", "Get s0", "Get s39", "Stats",
        ]),
        ("Seeding past the capacity keeps the newest", [
            "New 5", "Seed 20", "Size", "Keys", "Get s19", "Get s0", "Stats",
        ]),
        ("Reading the whole cache leaves it intact", [
            "New 3", "Put a 1", "Put b 2", "Put c 3", "Get a", "Get b",
            "Get c", "Keys", "Size", "Stats",
        ]),
        ("Reading in order reverses the key order", [
            "New 4", "Put a 1", "Put b 2", "Put c 3", "Put d 4", "Get a",
            "Get b", "Get c", "Get d", "Keys",
        ]),
        ("Alternating put and get on two keys", [
            "New 2", "Put a 1", "Get a", "Put b 2", "Get b", "Put a 3",
            "Get a", "Put c 4", "Keys", "Get b", "Stats",
        ]),
        ("The least recent of three goes first", [
            "New 3", "Put a 1", "Put b 2", "Put c 3", "Get b", "Get c",
            "Put d 4", "Keys", "Get a", "Put e 5", "Keys", "Get b",
        ]),
        ("Keys after the cache empties by eviction", [
            "New 2", "Put a 1", "Put b 2", "Put c 3", "Put d 4", "Put e 5",
            "Keys", "Size", "Stats",
        ]),
        ("Long single key hammering", [
            "New 3", "Put x 1", "Get x", "Get x", "Put x 2", "Get x",
            "Put x 3", "Get x", "Size", "Keys", "Stats",
        ]),
        ("Capacity two under a rotating three key workload", [
            "New 2", "Put a 1", "Put b 2", "Get a", "Put c 3", "Get b",
            "Put a 4", "Get c", "Put b 5", "Get a", "Keys", "Stats",
        ]),
        ("Numeric looking keys stay strings", [
            "New 3", "Put 1 100", "Put 2 200", "Put 10 1000", "Keys",
            "Get 1", "Get 10", "Get 3", "Stats",
        ]),
        ("Interleaved size and keys calls do not mutate", [
            "New 3", "Put a 1", "Put b 2", "Size", "Keys", "Size", "Keys",
            "Put c 3", "Keys", "Stats",
        ]),
        ("Stats survive a full turnover", [
            "New 2", "Put a 1", "Get a", "Put b 2", "Get b", "Put c 3",
            "Get a", "Put d 4", "Get b", "Put e 5", "Get c", "Stats", "Keys",
            "Size",
        ]),
    ]


def fuzz(rng, count):
    made = []
    for index in range(count):
        capacity = rng.choice([0, 1, 1, 2, 3, 4, 6])
        span = rng.choice([2, 3, 5, 8])
        lines = ["New %d" % capacity]
        for _step in range(rng.randint(14, 30)):
            roll = rng.random()
            key = "k%d" % rng.randrange(span)
            if roll < 0.45:
                lines.append("Put %s %d" % (key, rng.randrange(100)))
            elif roll < 0.80:
                lines.append("Get %s" % key)
            elif roll < 0.90:
                lines.append("Keys")
            elif roll < 0.96:
                lines.append("Size")
            else:
                lines.append("Stats")
        lines.extend(["Keys", "Size", "Stats"])
        made.append(("Random workload %d" % (index + 1), lines))
    return made


def fuzz_ttl(rng, count):
    """Part 2 workloads: some puts carry a ttl and the clock ticks between calls."""
    made = []
    for index in range(count):
        capacity = rng.choice([1, 2, 3, 4, 6])
        span = rng.choice([3, 5, 8])
        lines = ["New %d" % capacity]
        for _step in range(rng.randint(16, 32)):
            roll = rng.random()
            key = "k%d" % rng.randrange(span)
            if roll < 0.25:
                lines.append("Put %s %d %d" % (key, rng.randrange(100), rng.randint(1, 6)))
            elif roll < 0.40:
                lines.append("Put %s %d" % (key, rng.randrange(100)))
            elif roll < 0.55:
                lines.append("Tick %d" % rng.randint(0, 3))
            elif roll < 0.80:
                lines.append("Get %s" % key)
            elif roll < 0.90:
                lines.append("Keys")
            elif roll < 0.95:
                lines.append("Size")
            else:
                lines.append("Stats")
        lines.extend(["Keys", "Size", "Stats"])
        made.append(("Random workload with expiry %d" % (index + 1), lines))
    return made


def cases(rng):
    out = []
    for name, lines in targeted():
        out.append({"name": name, "level": 1, "input": "\n".join(lines)})
    for name, lines in fuzz(rng, 14):
        out.append({"name": name, "level": 1, "input": "\n".join(lines)})

    # The statement promises O(1) reads and writes. These are the cases that
    # hold it to that: the cache is large, so anything that walks its entries
    # to find the least recently used one runs out of time.
    out.append({
        "name": "Scale: thirty thousand operations, constant eviction",
        "level": 1,
        "perf": True,
        "timeoutMs": 8000,
        "input": "\n".join([
            "New 4000",
            "Perf 30000 20000",
            "Size",
            "Stats",
        ]),
    })
    out.append({
        "name": "Scale: a large cache that never evicts",
        "level": 1,
        "perf": True,
        "timeoutMs": 8000,
        "input": "\n".join([
            "New 30000",
            "Seed 20000",
            "Perf 20000 15000",
            "Size",
            "Stats",
        ]),
    })
    out.append({
        "name": "Scale: capacity one under heavy churn",
        "level": 1,
        "perf": True,
        "timeoutMs": 8000,
        "input": "\n".join([
            "New 1",
            "Perf 20000 10000",
            "Size",
            "Keys",
            "Stats",
        ]),
    })

    # Part 2. Appended after every Part 1 case so the generated ids above keep
    # their numbers.
    for name, lines in fuzz_ttl(rng, 8):
        out.append({"name": name, "level": 2, "input": "\n".join(lines)})

    # Every write lives 27000 seconds and the clock ticks after every call, so
    # about nine thousand entries are alive at once and older ones keep
    # expiring. A tick that scans every entry runs out of time.
    out.append({
        "name": "Scale: thirty thousand ticks with nine thousand live entries",
        "level": 2,
        "perf": True,
        "timeoutMs": 8000,
        "input": "\n".join([
            "New 12000",
            "Perf 30000 20000 27000",
            "Size",
            "Stats",
        ]),
    })
    return out
