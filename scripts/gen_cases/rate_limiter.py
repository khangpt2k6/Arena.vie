"""Hidden cases for rate-limiter.

Commands: Fixed name limit window | Sliding name limit window |
Bucket name capacity refill | Brownout name | Allow name key ts |
Rem name key ts | Gateway name | Rule gw route limiter | Req gw ts client route |
Stats gw | Perf limiter calls keys step | PerfGw gw calls clients step

Part 2 adds TokenBucket, so any case that builds a Bucket is level 2 and every
other case is level 1. A Part 1 solution has no TokenBucket class at all.
"""


def targeted():
    return [
        ("Fixed window counts inside one window", [
            "Fixed f 3 10", "Rem f a 0", "Allow f a 0", "Allow f a 1",
            "Allow f a 2", "Rem f a 3", "Allow f a 3", "Rem f a 4",
        ]),
        ("Fixed window resets on the index change", [
            "Fixed f 2 10", "Allow f a 0", "Allow f a 5", "Allow f a 9",
            "Rem f a 9", "Allow f a 10", "Rem f a 10", "Allow f a 19",
            "Allow f a 20",
        ]),
        ("Fixed window with a limit of one", [
            "Fixed f 1 5", "Allow f a 0", "Allow f a 1", "Allow f a 4",
            "Allow f a 5", "Rem f a 5", "Allow f a 6",
        ]),
        ("Fixed window with a limit of zero", [
            "Fixed f 0 5", "Rem f a 0", "Allow f a 0", "Allow f a 3",
            "Rem f a 6", "Allow f a 6",
        ]),
        ("Fixed window with a fractional length", [
            "Fixed f 2 1.5", "Allow f a 0", "Allow f a 0.5", "Allow f a 1.4",
            "Allow f a 1.5", "Rem f a 1.6", "Allow f a 2.9",
            "Allow f a 3.0",
        ]),
        ("Fixed window remaining never goes negative", [
            "Fixed f 1 10", "Allow f a 0", "Allow f a 1", "Allow f a 2",
            "Rem f a 3", "Rem f a 11",
        ]),
        ("Sliding log allows again once entries age out", [
            "Sliding s 2 10", "Allow s a 0", "Allow s a 1", "Allow s a 2",
            "Rem s a 2", "Allow s a 10", "Rem s a 11", "Allow s a 11",
            "Allow s a 12",
        ]),
        ("Sliding log ages out at exactly one window", [
            "Sliding s 1 5", "Allow s a 0", "Allow s a 4.9", "Allow s a 5",
            "Rem s a 5", "Allow s a 10", "Allow s a 10",
        ]),
        ("Sliding log has no seam to burst through", [
            "Sliding s 2 10", "Allow s a 9", "Allow s a 9.5",
            "Allow s a 10", "Allow s a 10.5", "Allow s a 19.1",
            "Rem s a 19.6",
        ]),
        ("Sliding log with a limit of one", [
            "Sliding s 1 3", "Allow s a 0", "Rem s a 0", "Allow s a 1",
            "Allow s a 2.9", "Allow s a 3", "Allow s a 3", "Rem s a 3",
        ]),
        ("A rejected sliding request records nothing", [
            "Sliding s 1 10", "Allow s a 0", "Allow s a 1", "Allow s a 2",
            "Allow s a 3", "Allow s a 10", "Rem s a 10",
        ]),
        ("Bucket starts full for a key it has never seen", [
            "Bucket b 3 1", "Rem b a 0", "Rem b zz 100", "Allow b a 0",
            "Allow b a 0", "Allow b a 0", "Allow b a 0", "Rem b a 0",
        ]),
        ("Bucket refills at the stated rate", [
            "Bucket b 2 1", "Allow b a 0", "Allow b a 0", "Allow b a 0",
            "Rem b a 1", "Allow b a 1", "Rem b a 2", "Allow b a 2",
            "Allow b a 2",
        ]),
        ("A partial token buys nothing", [
            "Bucket b 1 1", "Allow b a 0", "Rem b a 0.5", "Allow b a 0.5",
            "Allow b a 0.97", "Rem b a 0.97", "Allow b a 1", "Rem b a 1",
        ]),
        ("Bucket refill is capped at the capacity", [
            "Bucket b 2 1", "Allow b a 0", "Allow b a 0", "Rem b a 100",
            "Allow b a 100", "Allow b a 100", "Allow b a 100",
        ]),
        ("Bucket with a fractional refill rate", [
            "Bucket b 1 0.5", "Allow b a 0", "Allow b a 1", "Rem b a 1",
            "Allow b a 2", "Rem b a 2", "Allow b a 2",
        ]),
        ("Bucket with a capacity of zero", [
            "Bucket b 0 1", "Rem b a 0", "Allow b a 0", "Allow b a 5",
            "Rem b a 5",
        ]),
        ("Remaining never consumes anything", [
            "Fixed f 2 10", "Sliding s 2 10", "Bucket b 2 1", "Rem f a 0",
            "Rem f a 0", "Rem s a 0", "Rem s a 0", "Rem b a 0", "Rem b a 0",
            "Allow f a 0", "Allow s a 0", "Allow b a 0", "Rem f a 0",
            "Rem s a 0", "Rem b a 0",
        ]),
        ("Two keys never share a budget", [
            "Fixed f 1 10", "Sliding s 1 10", "Bucket b 1 1",
            "Allow f a 0", "Allow f b 0", "Allow s a 0", "Allow s b 0",
            "Allow b a 0", "Allow b b 0", "Rem f a 0", "Rem f b 0",
            "Rem s c 0", "Rem b c 0",
        ]),
        ("Three limiters disagree on the same traffic", [
            "Fixed f 2 10", "Sliding s 2 10", "Bucket b 2 0.2",
            "Allow f a 9", "Allow s a 9", "Allow b a 9", "Allow f a 9.5",
            "Allow s a 9.5", "Allow b a 9.5", "Allow f a 10",
            "Allow s a 10", "Allow b a 10", "Rem f a 10", "Rem s a 10",
            "Rem b a 10",
        ]),
        ("A gateway with no rule allows everything", [
            "Gateway g", "Req g 0 alice open", "Req g 1 alice open",
            "Req g 2 bob open", "Stats g",
        ]),
        ("A ruled route and an unruled route in one gateway", [
            "Gateway g", "Fixed f 1 10", "Rule g api f",
            "Req g 0 alice api", "Req g 1 alice api",
            "Req g 2 alice health", "Req g 3 alice health", "Stats g",
        ]),
        ("The gateway key splits by client", [
            "Gateway g", "Fixed f 1 10", "Rule g api f",
            "Req g 0 alice api", "Req g 0 bob api", "Req g 0 carol api",
            "Req g 1 alice api", "Req g 1 bob api", "Stats g",
        ]),
        ("The gateway key splits by route too", [
            "Gateway g", "Fixed f 1 10", "Rule g read f", "Rule g write f",
            "Req g 0 alice read", "Req g 0 alice write",
            "Req g 1 alice read", "Req g 1 alice write", "Stats g",
        ]),
        ("A replaced rule takes over from the old one", [
            "Gateway g", "Fixed loose 5 10", "Fixed tight 1 10",
            "Rule g api loose", "Req g 0 alice api", "Req g 0 alice api",
            "Rule g api tight", "Req g 1 alice api", "Req g 1 alice api",
            "Stats g",
        ]),
        ("A foreign limiter rejects everything", [
            "Gateway g", "Brownout out", "Rule g api out",
            "Req g 0 alice api", "Req g 1 alice api", "Req g 2 bob api",
            "Req g 3 alice other", "Stats g",
        ]),
        ("Stats start at zero and only ever climb", [
            "Gateway g", "Stats g", "Fixed f 1 10", "Rule g api f",
            "Stats g", "Req g 0 alice api", "Stats g",
            "Req g 0 alice api", "Stats g", "Req g 0 alice free",
            "Stats g",
        ]),
        ("Two gateways keep separate counters", [
            "Gateway g1", "Gateway g2", "Fixed f 1 10", "Rule g1 api f",
            "Req g1 0 alice api", "Req g1 0 alice api",
            "Req g2 0 alice api", "Stats g1", "Stats g2",
        ]),
        ("One limiter shared by two routes shares no budget", [
            "Gateway g", "Bucket b 1 0", "Rule g a b", "Rule g z b",
            "Req g 0 alice a", "Req g 0 alice a", "Req g 0 alice z",
            "Req g 0 alice z", "Stats g",
        ]),
        ("A bucket behind a gateway refills over time", [
            "Gateway g", "Bucket b 1 1", "Rule g api b",
            "Req g 0 alice api", "Req g 0.5 alice api",
            "Req g 1 alice api", "Req g 1.2 alice api",
            "Req g 2 alice api", "Stats g",
        ]),
        ("A sliding log behind a gateway", [
            "Gateway g", "Sliding s 2 5", "Rule g api s",
            "Req g 0 alice api", "Req g 1 alice api", "Req g 2 alice api",
            "Req g 5 alice api", "Req g 6 alice api", "Stats g",
        ]),
        ("Timestamps that repeat", [
            "Fixed f 3 10", "Sliding s 3 10", "Bucket b 3 1",
            "Allow f a 4", "Allow f a 4", "Allow f a 4", "Allow f a 4",
            "Allow s a 4", "Allow s a 4", "Allow s a 4", "Allow s a 4",
            "Allow b a 4", "Allow b a 4", "Allow b a 4", "Allow b a 4",
        ]),
        ("A long quiet gap then a burst", [
            "Fixed f 2 10", "Sliding s 2 10", "Bucket b 2 0.1",
            "Allow f a 0", "Allow f a 0", "Allow s a 0", "Allow s a 0",
            "Allow b a 0", "Allow b a 0", "Rem f a 1000", "Rem s a 1000",
            "Rem b a 1000", "Allow f a 1000", "Allow s a 1000",
            "Allow b a 1000",
        ]),
    ]


def fuzz(rng, count):
    made = []
    for index in range(count):
        limit = rng.randint(0, 3)
        window = rng.choice([1, 2, 5, 2.5])
        kind = rng.choice(["Fixed", "Sliding", "Bucket"])
        if kind == "Bucket":
            lines = ["Bucket L %d %s" % (max(limit, 1), rng.choice([0.5, 1, 2]))]
        else:
            lines = ["%s L %d %s" % (kind, limit, window)]
        clock = 0.0
        for _step in range(rng.randint(14, 28)):
            clock += rng.choice([0, 0, 0.3, 0.7, 1, 2.5, 6])
            key = "k%d" % rng.randrange(3)
            stamp = ("%g" % clock)
            if rng.random() < 0.7:
                lines.append("Allow L %s %s" % (key, stamp))
            else:
                lines.append("Rem L %s %s" % (key, stamp))
        made.append(("Random %s traffic %d" % (kind.lower(), index + 1), lines))

    for index in range(4):
        lines = ["Gateway g", "Fixed f 2 5", "Sliding s 2 5", "Bucket b 2 1",
                 "Rule g api %s" % rng.choice(["f", "s", "b"]),
                 "Rule g admin %s" % rng.choice(["f", "s", "b"])]
        clock = 0.0
        for _step in range(rng.randint(12, 20)):
            clock += rng.choice([0, 0.5, 1, 3])
            lines.append("Req g %g u%d %s" % (
                clock, rng.randrange(3), rng.choice(["api", "admin", "open"])))
        lines.append("Stats g")
        made.append(("Random gateway traffic %d" % (index + 1), lines))
    return made


def level_of(lines):
    """Part 2 is the token bucket, so a case that builds one belongs to it."""
    return 2 if any(line.startswith("Bucket ") for line in lines) else 1


def cases(rng):
    out = []
    for name, lines in targeted():
        out.append({"name": name, "level": level_of(lines), "input": "\n".join(lines)})
    for name, lines in fuzz(rng, 13):
        out.append({"name": name, "level": level_of(lines), "input": "\n".join(lines)})

    # Scale. A sliding log that never drops the timestamps it has already aged
    # out keeps a list that grows without bound, and every call walks it.
    out.append({
        "name": "Scale: forty thousand sliding window calls",
        "level": 1,
        "perf": True,
        "timeoutMs": 8000,
        "input": "\n".join([
            "Sliding s 50 10",
            "Perf s 40000 20 0.01",
        ]),
    })
    out.append({
        "name": "Scale: forty thousand fixed window calls",
        "level": 1,
        "perf": True,
        "timeoutMs": 8000,
        "input": "\n".join([
            "Fixed f 100 5",
            "Perf f 40000 500 0.01",
        ]),
    })
    out.append({
        "name": "Scale: twenty thousand bucket calls",
        "level": 2,
        "perf": True,
        "timeoutMs": 8000,
        "input": "\n".join([
            "Bucket b 20 5",
            "Perf b 20000 200 0.01",
        ]),
    })
    out.append({
        "name": "Scale: twenty thousand gateway requests",
        "level": 1,
        "perf": True,
        "timeoutMs": 8000,
        "input": "\n".join([
            "Gateway g",
            "Sliding s 30 5",
            "Rule g api s",
            "PerfGw g 20000 100 0.01",
        ]),
    })
    return out
