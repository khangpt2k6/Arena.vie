"""Hidden cases for servicenow-loan-emi.

Commands: New | Quote principal rate_bp months |
Open id customer principal rate_bp months | TryOpen ... | Pay id |
TryPay id | Balance id | Interest id | Loans customer |
Prepay id amount keep | TryPrepay id amount keep

Part 2 adds prepay, so a case with a Prepay or TryPrepay line is level 2.

The generator keeps its own model of every loan, with the EMI worked out as
an exact fraction. An EMI whose exact value sits within a thousandth of a
cent of a half is never used, so a float solution cannot round it the other
way. A prepayment either clears the loan or leaves at least 10,000 cents,
the guarantee the statement makes.
"""

import math
from fractions import Fraction

CUSTOMERS = ["ann", "bob", "cyd", "dev"]
RATES = [0, 350, 650, 850, 999, 1200, 1475, 1800, 2400]
FLOOR = 10000


def exact_emi(principal, rate_bp, months):
    if rate_bp == 0:
        return Fraction(principal, months)
    r = Fraction(rate_bp, 120000)
    growth = (1 + r) ** months
    return principal * r * growth / (growth - 1)


def rounded(value):
    return math.floor(value + Fraction(1, 2))


def near_half(value):
    return abs(value - math.floor(value) - Fraction(1, 2)) < Fraction(1, 1000)


def interest(balance, rate_bp):
    return (2 * balance * rate_bp + 120000) // 240000


class Model:
    def __init__(self, principal, rate_bp, months, customer):
        self.balance = principal
        self.rate = rate_bp
        self.left = months
        self.emi = rounded(exact_emi(principal, rate_bp, months))
        self.customer = customer

    def pay(self):
        owed = interest(self.balance, self.rate)
        final = self.left == 1 or self.emi - owed >= self.balance
        amount = self.balance + owed if final else self.emi
        self.balance -= amount - owed
        self.left = 0 if self.balance == 0 else self.left - 1

    def prepay(self, amount, keep):
        self.balance -= min(amount, self.balance)
        if self.balance == 0:
            self.left = 0
        elif keep == "tenure":
            self.emi = rounded(exact_emi(self.balance, self.rate, self.left))
        else:
            balance, months = self.balance, 0
            while balance > 0:
                months += 1
                balance -= min(self.emi - interest(balance, self.rate), balance)
            self.left = months


def terms(rng):
    """Loan terms whose EMI is safe to round, as (principal, rate, months)."""
    while True:
        principal = rng.choice([
            rng.randint(FLOOR, 200000),
            rng.randint(200000, 5000000),
            rng.randint(5000000, 100000000),
        ])
        rate = rng.choice(RATES)
        months = rng.choice([1, rng.randint(2, 6), rng.randint(6, 18), rng.randint(18, 120)])
        if not near_half(exact_emi(principal, rate, months)):
            return principal, rate, months


def safe_prepay(loan, amount, keep):
    if keep != "tenure" or amount >= loan.balance:
        return True
    left_over = loan.balance - amount
    return not near_half(exact_emi(left_over, loan.rate, loan.left))


def prepay_line(rng, loan_id, loan):
    keep = rng.choice(["tenure", "emi"])
    if loan.balance > 2 * FLOOR and rng.random() < 0.8:
        amount = rng.randint(1, loan.balance - FLOOR)
    else:
        amount = loan.balance + rng.choice([0, 0, 1, 5000])
    if not safe_prepay(loan, amount, keep):
        return None
    loan.prepay(amount, keep)
    return "Prepay %s %d %s" % (loan_id, amount, keep)


def bad_line(rng, loans, opened):
    roll = rng.random()
    if roll < 0.4 and opened:
        loan_id = rng.choice(opened)
        return "TryOpen %s %s 50000 850 12" % (loan_id, rng.choice(CUSTOMERS))
    principal, rate, months = rng.choice([(0, 850, 12), (50000, -100, 12), (50000, 850, 0), (-5, 0, 3)])
    return "TryOpen z%d %s %d %d %d" % (len(opened), rng.choice(CUSTOMERS), principal, rate, months)


def run(rng, with_prepay):
    lines = ["New"]
    loans = {}
    opened = []
    for _step in range(rng.randint(22, 40)):
        roll = rng.random()
        live = [loan_id for loan_id in opened if loans[loan_id].left > 0]
        closed = [loan_id for loan_id in opened if loans[loan_id].left == 0]
        if roll < 0.14 or not live:
            principal, rate, months = terms(rng)
            loan_id = "L%d" % (len(opened) + 1)
            customer = rng.choice(CUSTOMERS[:3])
            loans[loan_id] = Model(principal, rate, months, customer)
            opened.append(loan_id)
            lines.append("Open %s %s %d %d %d" % (loan_id, customer, principal, rate, months))
        elif roll < 0.46:
            loan_id = rng.choice(live)
            loans[loan_id].pay()
            lines.append("Pay %s" % loan_id)
        elif roll < 0.52:
            principal, rate, months = terms(rng)
            lines.append("Quote %d %d %d" % (principal, rate, months))
        elif roll < 0.56:
            lines.append(bad_line(rng, loans, opened))
        elif roll < 0.60 and closed:
            lines.append("TryPay %s" % rng.choice(closed))
        elif roll < 0.68:
            lines.append("Balance %s" % rng.choice(opened))
        elif roll < 0.74:
            lines.append("Interest %s" % rng.choice(opened))
        elif roll < 0.80:
            lines.append("Loans %s" % rng.choice(CUSTOMERS))
        elif with_prepay and roll < 0.92:
            loan_id = rng.choice(live)
            line = prepay_line(rng, loan_id, loans[loan_id])
            if line:
                lines.append(line)
        elif with_prepay and roll < 0.96:
            if closed and rng.random() < 0.5:
                lines.append("TryPrepay %s 1000 emi" % rng.choice(closed))
            else:
                lines.append("TryPrepay %s %d tenure" % (rng.choice(live), rng.choice([0, -250])))
        else:
            loan_id = rng.choice(live)
            loans[loan_id].pay()
            lines.append("Pay %s" % loan_id)
    for customer in CUSTOMERS[:3]:
        lines.append("Loans %s" % customer)
    for loan_id in opened:
        lines.append("Balance %s" % loan_id)
    return lines


def level_of(lines):
    return 2 if any("Prepay " in line for line in lines) else 1


def cases(rng):
    out = []
    for index in range(10):
        lines = run(rng, False)
        out.append({"name": "Random loan desk run %d" % (index + 1), "level": level_of(lines),
                    "input": "\n".join(lines)})
    for index in range(10):
        lines = run(rng, True)
        out.append({"name": "Random loan desk run with prepayments %d" % (index + 1),
                    "level": level_of(lines), "input": "\n".join(lines)})
    return out
