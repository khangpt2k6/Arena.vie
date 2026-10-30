"""Reads the sample data in data/ into models."""

import csv
import json
from datetime import date

from expenses.models import Expense, Trip, normalize_label
from expenses.money import to_cents


def parse_expense(row: dict[str, str]) -> Expense:
    """One CSV row. The amount is a decimal string in the expense's own currency."""
    return Expense(
        expense_id=row["expense_id"].strip(),
        employee_id=row["employee_id"].strip(),
        trip_id=row["trip_id"].strip() or None,
        spent_on=date.fromisoformat(row["date"].strip()),
        category=normalize_label(row["category"]),
        merchant=row["merchant"].strip(),
        amount_cents=to_cents(row["amount"]),
        currency=row["currency"].strip().upper(),
    )


def load_expenses(path: str = "data/expenses.csv") -> list[Expense]:
    """Every expense, in the order it was submitted, which is file order."""
    with open(path, newline="", encoding="utf-8") as handle:
        return [parse_expense(row) for row in csv.DictReader(handle)]


def load_trips(path: str = "data/trips.json") -> list[Trip]:
    with open(path, encoding="utf-8") as handle:
        raw = json.load(handle)
    return [
        Trip(
            trip_id=entry["trip_id"],
            employee_id=entry["employee_id"],
            destination=entry["destination"],
            start=date.fromisoformat(entry["start"]),
            end=date.fromisoformat(entry["end"]),
        )
        for entry in raw
    ]
