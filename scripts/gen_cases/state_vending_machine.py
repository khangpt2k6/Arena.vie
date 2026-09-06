"""Hidden cases for state-vending-machine.

Commands: New | Restock item count price | Coin amount | Select item |
Dispense | Refund | State | Stock item
"""

ITEMS = ["cola", "chips", "gum"]


def targeted():
    return [
        ("A new machine is idle and empty", [
            "New", "State", "Stock cola", "Dispense", "Refund", "State",
        ]),
        ("Select in idle asks for a coin first", [
            "New", "Restock cola 1 75", "Select cola", "State", "Stock cola",
        ]),
        ("Select in idle wins even over an unknown item", [
            "New", "Select ghost", "State", "Coin 10", "Select ghost",
            "State",
        ]),
        ("Unknown item after paying", [
            "New", "Restock cola 1 75", "Coin 100", "Select ghost", "State",
            "Refund", "State",
        ]),
        ("Sold out beats not enough money", [
            "New", "Restock cola 0 500", "Coin 10", "Select cola", "State",
            "Stock cola",
        ]),
        ("Sold out after the last one goes", [
            "New", "Restock cola 1 50", "Coin 50", "Select cola",
            "Dispense", "Stock cola", "Coin 50", "Select cola", "State",
        ]),
        ("Not enough money reports the shortfall", [
            "New", "Restock cola 2 75", "Coin 25", "Select cola", "State",
            "Coin 25", "Select cola", "State", "Coin 25", "Select cola",
            "State",
        ]),
        ("A failed select leaves the balance alone", [
            "New", "Restock cola 1 100", "Coin 30", "Select cola",
            "Select cola", "Select cola", "Refund", "State",
        ]),
        ("Exact change dispenses with zero back", [
            "New", "Restock cola 1 75", "Coin 75", "Select cola",
            "Dispense", "State", "Stock cola",
        ]),
        ("Overpaying returns the difference", [
            "New", "Restock cola 1 75", "Coin 100", "Select cola",
            "Dispense", "State",
        ]),
        ("Coins add up across several inserts", [
            "New", "Restock cola 1 100", "Coin 25", "Coin 25", "Coin 25",
            "Coin 25", "Select cola", "Dispense", "State",
        ]),
        ("A non positive coin is rejected", [
            "New", "Coin 0", "State", "Coin -5", "State", "Coin 10",
            "State", "Coin 0", "State", "Refund",
        ]),
        ("A rejected coin never moves the balance", [
            "New", "Restock cola 1 10", "Coin 10", "Coin 0", "Coin -1",
            "Select cola", "Dispense", "State",
        ]),
        ("Refund with nothing in the machine", [
            "New", "Refund", "State", "Refund", "Refund", "State",
        ]),
        ("Refund from has_money returns to idle", [
            "New", "Coin 40", "State", "Refund", "State", "Refund",
        ]),
        ("Refund from ready drops the selection", [
            "New", "Restock cola 2 50", "Coin 100", "Select cola", "State",
            "Refund", "State", "Dispense", "Stock cola",
        ]),
        ("Dispense outside ready says nothing selected", [
            "New", "Restock cola 1 10", "Dispense", "Coin 50", "Dispense",
            "State", "Select cola", "Dispense", "Dispense", "State",
        ]),
        ("A coin while ready keeps the machine ready", [
            "New", "Restock cola 1 50", "Coin 50", "Select cola", "State",
            "Coin 25", "State", "Dispense", "State",
        ]),
        ("Selecting again while ready re-checks the price", [
            "New", "Restock cola 2 50", "Restock chips 2 90", "Coin 100",
            "Select cola", "Select chips", "State", "Dispense", "State",
        ]),
        ("Restocking works in idle and never moves the state", [
            "New", "Restock cola 3 75", "State", "Restock chips 1 50",
            "State", "Stock cola", "Stock chips",
        ]),
        ("Restocking while ready does not disturb the selection", [
            "New", "Restock cola 1 50", "Coin 50", "Select cola",
            "Restock chips 5 10", "State", "Dispense", "State",
            "Stock chips",
        ]),
        ("Restocking an existing slot adds and repriced", [
            "New", "Restock cola 2 50", "Stock cola", "Restock cola 3 80",
            "Stock cola", "Coin 80", "Select cola", "Dispense",
            "Stock cola",
        ]),
        ("Restocking zero of an existing item keeps the count", [
            "New", "Restock cola 2 50", "Restock cola 0 30", "Stock cola",
            "Coin 30", "Select cola", "Dispense", "Stock cola",
        ]),
        ("Stock of an item the machine never had", [
            "New", "Stock ghost", "Restock cola 1 10", "Stock ghost",
            "Stock cola", "Coin 10", "Select cola", "Dispense",
            "Stock ghost",
        ]),
        ("A price of zero dispenses immediately", [
            "New", "Restock cola 1 0", "Coin 5", "Select cola", "State",
            "Dispense", "State",
        ]),
        ("Buying every item in one session", [
            "New", "Restock cola 1 30", "Restock chips 1 40",
            "Restock gum 1 50", "Coin 30", "Select cola", "Dispense",
            "Coin 40", "Select chips", "Dispense", "Coin 50", "Select gum",
            "Dispense", "State", "Stock cola", "Stock chips", "Stock gum",
        ]),
        ("Change from one purchase does not carry over", [
            "New", "Restock cola 2 30", "Coin 100", "Select cola",
            "Dispense", "State", "Select cola", "State", "Coin 30",
            "Select cola", "Dispense",
        ]),
        ("Draining a slot then restocking it", [
            "New", "Restock cola 2 20", "Coin 20", "Select cola",
            "Dispense", "Coin 20", "Select cola", "Dispense", "Stock cola",
            "Coin 20", "Select cola", "Restock cola 1 20", "Coin 0",
            "Select cola", "Dispense", "Stock cola",
        ]),
        ("Shortfall shrinks coin by coin", [
            "New", "Restock cola 1 100", "Coin 10", "Select cola", "Coin 20",
            "Select cola", "Coin 30", "Select cola", "Coin 39",
            "Select cola", "Coin 1", "Select cola", "Dispense",
        ]),
        ("Refund after a shortfall gives everything back", [
            "New", "Restock cola 1 100", "Coin 33", "Select cola", "Coin 33",
            "Select cola", "Refund", "State", "Select cola",
        ]),
        ("Unknown item never changes the state", [
            "New", "Restock cola 1 10", "Coin 50", "Select nope",
            "Select nope", "State", "Select cola", "State", "Dispense",
        ]),
        ("Sold out never changes the state", [
            "New", "Restock cola 0 10", "Coin 50", "Select cola", "State",
            "Select cola", "State", "Refund",
        ]),
        ("Dispense clears everything at once", [
            "New", "Restock cola 3 25", "Coin 100", "Select cola",
            "Dispense", "State", "Stock cola", "Dispense", "Refund",
            "Select cola",
        ]),
    ]


def fuzz(rng, count):
    made = []
    for index in range(count):
        lines = ["New"]
        for item in ITEMS:
            lines.append("Restock %s %d %d" % (item, rng.randint(0, 2), rng.choice([0, 25, 50, 75])))
        for _step in range(rng.randint(14, 28)):
            roll = rng.random()
            if roll < 0.28:
                lines.append("Coin %d" % rng.choice([-5, 0, 5, 25, 50, 100]))
            elif roll < 0.52:
                lines.append("Select %s" % rng.choice(ITEMS + ["ghost"]))
            elif roll < 0.68:
                lines.append("Dispense")
            elif roll < 0.78:
                lines.append("Refund")
            elif roll < 0.88:
                lines.append("State")
            elif roll < 0.95:
                lines.append("Stock %s" % rng.choice(ITEMS + ["ghost"]))
            else:
                lines.append("Restock %s %d %d" % (
                    rng.choice(ITEMS), rng.randint(0, 2), rng.choice([10, 60])))
        lines.append("State")
        for item in ITEMS:
            lines.append("Stock %s" % item)
        made.append(("Random session %d" % (index + 1), lines))
    return made


def cases(rng):
    out = []
    for name, lines in targeted():
        out.append({"name": name, "level": 1, "input": "\n".join(lines)})
    for name, lines in fuzz(rng, 17):
        out.append({"name": name, "level": 1, "input": "\n".join(lines)})
    return out
