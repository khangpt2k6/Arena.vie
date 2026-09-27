import csv
import io
from decimal import Decimal, InvalidOperation

from budget.models import Transaction

HEADER = ["date", "amount", "category", "note"]


def to_cents(text: str) -> int:
    """'12.50' -> 1250, '-4.2' -> -420."""
    try:
        value = Decimal(text.strip())
    except InvalidOperation:
        raise ValueError(f"not an amount: {text!r}") from None
    return int((value * 100).to_integral_value())


def parse_csv(text: str) -> list[Transaction]:
    """Read transactions from CSV text with a date,amount,category,note header."""
    reader = csv.reader(io.StringIO(text))
    rows = [row for row in reader if row]
    if not rows or [cell.strip() for cell in rows[0]] != HEADER:
        raise ValueError("expected header: " + ",".join(HEADER))

    transactions = []
    for line_number, row in enumerate(rows[1:], start=2):
        if len(row) != len(HEADER):
            raise ValueError(f"line {line_number}: expected {len(HEADER)} columns")
        date, amount, category, note = row
        transactions.append(
            Transaction(
                date=date.strip(),
                amount_cents=to_cents(amount),
                category=category.strip().lower(),
                note=note.strip(),
            )
        )
    return transactions
