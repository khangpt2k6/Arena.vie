"""Hidden cases for elevator-system.

Commands: New cabins floors | Ext floor dir | Int id floor |
TryExt floor dir | TryInt id floor | Oos id | Ins id | Step [n] | Status

Oos and Ins call set_service, which only Part 2 asks for. A case that sends
either one is a level 2 case, and every other case stays level 1.
"""

SERVICE = ("Oos", "Ins")

DIRECTIONS = ["up", "down"]


def targeted():
    return [
        ("A fresh bank parks everything on floor one", [
            "New 3 10", "Status", "Step 3", "Status",
        ]),
        ("One cabin, one floor building", [
            "New 1 1", "Status", "Ext 1 up", "Step", "Status", "Step",
            "Status",
        ]),
        ("A call on the floor the cabin already occupies", [
            "New 1 5", "Status", "Ext 1 up", "Status", "Step", "Status",
            "Step", "Status",
        ]),
        ("A stop on the current floor opens before it moves", [
            "New 1 5", "Int 0 3", "Step 2", "Status", "Int 0 3", "Status",
            "Step", "Status",
        ]),
        ("Idle scores are pure distance", [
            "New 3 20", "Int 0 10", "Step 9", "Status", "Ext 12 up",
            "Status",
        ]),
        ("Ties go to the lowest id every time", [
            "New 4 10", "Ext 5 up", "Ext 6 up", "Ext 7 down", "Ext 8 down",
            "Status",
        ]),
        ("An upward cabin takes an upward call ahead of it", [
            "New 2 20", "Int 0 15", "Step 4", "Status", "Ext 10 up",
            "Status",
        ]),
        ("An upward cabin refuses an upward call behind it", [
            "New 2 20", "Int 0 15", "Step 6", "Status", "Ext 3 up",
            "Status",
        ]),
        ("A downward cabin takes a downward call below it", [
            "New 2 20", "Int 0 18", "Step 20", "Status", "Int 0 2",
            "Step 3", "Status", "Ext 10 down", "Status",
        ]),
        ("Wrong direction pays the building height", [
            "New 2 10", "Int 0 9", "Step 3", "Status", "Ext 5 down",
            "Status",
        ]),
        ("The call on the same floor as an upward cabin", [
            "New 2 10", "Int 0 8", "Step 3", "Status", "Ext 4 up", "Status",
        ]),
        ("An internal button is never handed to another cabin", [
            "New 3 10", "Int 2 9", "Status", "Step 3", "Status",
        ]),
        ("An internal button on the cabin's own floor", [
            "New 1 5", "Int 0 1", "Status", "Step", "Status", "Step",
            "Status",
        ]),
        ("A cabin sweeps up then turns around", [
            "New 1 10", "Int 0 5", "Int 0 3", "Status", "Step 8", "Status",
        ]),
        ("Stops above win before stops below", [
            "New 1 10", "Int 0 1", "Int 0 6", "Step", "Status", "Step 6",
            "Status",
        ]),
        ("Every floor visited on one sweep", [
            "New 1 5", "Int 0 2", "Int 0 3", "Int 0 4", "Int 0 5",
            "Step 10", "Status",
        ]),
        ("Bad floors are rejected on both request methods", [
            "New 2 5", "TryExt 0 up", "TryExt 6 up", "TryExt 5 up",
            "TryInt 0 0", "TryInt 0 6", "TryInt 0 5", "Status",
        ]),
        ("Bad direction is rejected", [
            "New 2 5", "TryExt 3 sideways", "TryExt 3 UP", "TryExt 3 up",
            "TryExt 3 down", "Status",
        ]),
        ("A rejected request changes nothing", [
            "New 2 5", "TryExt 9 up", "TryInt 1 9", "Status", "Step",
            "Status",
        ]),
        ("A cabin out of service does nothing at all", [
            "New 2 10", "Int 0 8", "Oos 0", "Status", "Step 4", "Status",
        ]),
        ("Its stops move to the nearest cabin in service", [
            "New 3 20", "Int 0 5", "Int 0 12", "Int 0 18", "Status",
            "Oos 0", "Status",
        ]),
        ("Reassigned stops go out in ascending floor order", [
            "New 2 20", "Int 1 19", "Step 5", "Status", "Int 0 2",
            "Int 0 20", "Oos 0", "Status",
        ]),
        ("With nothing left in service the stops are lost", [
            "New 2 10", "Int 0 6", "Int 1 8", "Oos 1", "Status", "Oos 0",
            "Status", "Step 3", "Status",
        ]),
        ("A dispatched call is dropped when nothing is in service", [
            "New 2 10", "Oos 0", "Oos 1", "Ext 5 up", "Ext 1 down",
            "Status", "Step 2", "Status",
        ]),
        ("Coming back in service starts idle and empty", [
            "New 2 10", "Int 0 9", "Oos 0", "Status", "Ins 0", "Status",
            "Step 2", "Status",
        ]),
        ("An out of service cabin never wins a call", [
            "New 3 10", "Oos 0", "Ext 1 up", "Ext 2 up", "Status", "Ins 0",
            "Ext 1 up", "Status",
        ]),
        ("Taking out an already idle cabin", [
            "New 2 8", "Oos 0", "Oos 0", "Status", "Ins 0", "Ins 0",
            "Status",
        ]),
        ("Status shows a dash when a cabin has no stops", [
            "New 3 6", "Status", "Int 1 4", "Status", "Step 3", "Status",
        ]),
        ("Stops are always listed in ascending order", [
            "New 1 20", "Int 0 15", "Int 0 3", "Int 0 9", "Int 0 20",
            "Status",
        ]),
        ("A step where nothing happens", [
            "New 2 5", "Step", "Step", "Status", "Int 0 2", "Step 2",
            "Step", "Status",
        ]),
        ("Two cabins move on the same tick", [
            "New 2 10", "Int 0 5", "Int 1 8", "Status", "Step 3", "Status",
        ]),
        ("Events come out in cabin id order", [
            "New 3 6", "Int 2 4", "Int 1 3", "Int 0 2", "Step 2", "Status",
        ]),
        ("A full sweep of a tall building", [
            "New 1 30", "Int 0 30", "Step 30", "Status", "Step", "Status",
            "Int 0 1", "Step 30", "Status",
        ]),
        ("Calls arriving while the cabin is already moving", [
            "New 1 15", "Int 0 12", "Step 2", "Ext 6 up", "Status",
            "Step 4", "Status", "Ext 14 up", "Status",
        ]),
        ("Every cabin busy so the call waits behind a sweep", [
            "New 2 12", "Int 0 12", "Int 1 11", "Step 3", "Status",
            "Ext 2 down", "Status",
        ]),
    ]


def fuzz(rng, count, service, label):
    """Random banks. Only a service run takes cabins out and puts them back."""
    made = []
    for index in range(count):
        cabins = rng.randint(1, 3)
        floors = rng.choice([4, 6, 10])
        lines = ["New %d %d" % (cabins, floors)]
        for _step in range(rng.randint(12, 24)):
            roll = rng.random()
            if roll < 0.28:
                lines.append("Ext %d %s" % (rng.randint(1, floors), rng.choice(DIRECTIONS)))
            elif roll < 0.50:
                lines.append("Int %d %d" % (rng.randrange(cabins), rng.randint(1, floors)))
            elif roll < 0.76:
                lines.append("Step %d" % rng.randint(1, 4))
            elif roll < 0.92:
                if service:
                    lines.append("%s %d" % (rng.choice(SERVICE), rng.randrange(cabins)))
                else:
                    lines.append("Step %d" % rng.randint(1, 4))
            else:
                lines.append("Status")
        if service and not any(line.startswith("Oos") for line in lines):
            lines.insert(rng.randint(2, len(lines)), "Oos %d" % rng.randrange(cabins))
        lines.extend(["Status", "Step 6", "Status"])
        made.append(("%s %d" % (label, index + 1), lines))
    return made


def level_of(lines):
    return 2 if any(line.split()[0] in SERVICE for line in lines) else 1


def cases(rng):
    out = []
    for name, lines in targeted():
        out.append({"name": name, "level": level_of(lines), "input": "\n".join(lines)})
    made = fuzz(rng, 8, False, "Random bank") + fuzz(rng, 8, True, "Random bank with repairs")
    for name, lines in made:
        out.append({"name": name, "level": level_of(lines), "input": "\n".join(lines)})
    return out
