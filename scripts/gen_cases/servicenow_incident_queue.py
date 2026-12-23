"""Hidden cases for servicenow-incident-queue.

Commands: New | Route category team | Agent name team |
Open id category priority at | TryOpen ... | Resolve id |
Who id | Queue agent | Waiting | Overdue at

Part 2 adds overdue, so a case that sends an Overdue line is level 2 and
every other case is level 1.
"""

CATEGORIES = ["vpn", "mail", "db", "printer", "laptop"]
TEAMS = ["netops", "mailops", "dba", "triage"]
AGENTS = ["ann", "bob", "cy", "dee", "eli", "fay"]


def run(rng, with_overdue):
    lines = ["New"]
    for category in CATEGORIES[:-1]:
        if rng.random() < 0.8:
            lines.append("Route %s %s" % (category, rng.choice(TEAMS)))
    opened = []
    agents = set()
    used = 0
    tick = 0
    for _step in range(rng.randint(18, 32)):
        roll = rng.random()
        tick += rng.randint(0, 3)
        if roll < 0.12:
            available = [agent for agent in AGENTS if agent not in agents]
            if available:
                agent = rng.choice(available)
                agents.add(agent)
                lines.append("Agent %s %s" % (agent, rng.choice(TEAMS)))
        elif roll < 0.45:
            incident = "i%d" % used
            used += 1
            priority = rng.choice([1, 2, 2, 3, 4])
            lines.append("Open %s %s %d %d" % (incident, rng.choice(CATEGORIES), priority, tick))
            opened.append(incident)
        elif roll < 0.50:
            # A duplicate id or a bad priority.
            if opened and rng.random() < 0.5:
                lines.append("TryOpen %s vpn 2 %d" % (rng.choice(opened), tick))
            else:
                lines.append("TryOpen n%d vpn %d %d" % (used, rng.choice([0, 5, 9]), tick))
        elif roll < 0.62 and opened:
            lines.append("Resolve %s" % rng.choice(opened))
        elif roll < 0.68:
            lines.append("Route %s %s" % (rng.choice(CATEGORIES), rng.choice(TEAMS)))
        elif roll < 0.76 and opened:
            lines.append("Who %s" % rng.choice(opened))
        elif roll < 0.84:
            lines.append("Waiting")
        elif roll < 0.92 and with_overdue:
            lines.append("Overdue %d" % (tick + rng.choice([0, 2, 5, 10, 30, 80])))
        else:
            if agents:
                lines.append("Queue %s" % rng.choice(sorted(agents)))
    for agent in AGENTS:
        if any(line.startswith("Agent %s " % agent) for line in lines):
            lines.append("Queue %s" % agent)
    lines.append("Waiting")
    if with_overdue:
        lines.append("Overdue %d" % (tick + 100))
    return lines


def level_of(lines):
    return 2 if any(line.startswith("Overdue ") for line in lines) else 1


def cases(rng):
    out = []
    for index in range(10):
        lines = run(rng, False)
        out.append({"name": "Random desk run %d" % (index + 1), "level": level_of(lines),
                    "input": "\n".join(lines)})
    for index in range(8):
        lines = run(rng, True)
        out.append({"name": "Random desk run with deadlines %d" % (index + 1),
                    "level": level_of(lines), "input": "\n".join(lines)})
    return out
