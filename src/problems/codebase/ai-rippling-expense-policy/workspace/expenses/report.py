"""The report main.py prints: one line per trip, totals per employee, then every violation."""

from collections import Counter
from dataclasses import dataclass

from expenses.currency import Rates
from expenses.models import Expense, Trip, Violation
from expenses.money import format_cents


@dataclass(frozen=True)
class TripSummary:
    trip_id: str
    employee_id: str
    destination: str
    days: int
    total_cents: int   # every expense on the trip, in USD
    violations: int    # how many violations name this trip


def summarize_trips(
    trips: list[Trip], expenses: list[Expense], rates: Rates, violations: list[Violation] = ()
) -> list[TripSummary]:
    """One summary per trip, in the order of `trips`."""
    totals = {trip.trip_id: 0 for trip in trips}
    for expense in expenses:
        if expense.trip_id in totals:
            totals[expense.trip_id] += rates.to_usd(expense)
    counts = Counter(violation.trip_id for violation in violations)
    return [
        TripSummary(
            trip_id=trip.trip_id,
            employee_id=trip.employee_id,
            destination=trip.destination,
            days=len(trip.days()),
            total_cents=totals[trip.trip_id],
            violations=counts[trip.trip_id],
        )
        for trip in trips
    ]


def employee_totals(expenses: list[Expense], rates: Rates) -> dict[str, int]:
    """USD spent by each employee, on trips or not, by employee id A to Z."""
    totals: dict[str, int] = {}
    for expense in expenses:
        totals[expense.employee_id] = totals.get(expense.employee_id, 0) + rates.to_usd(expense)
    return dict(sorted(totals.items()))


def render_report(
    trips: list[Trip], expenses: list[Expense], rates: Rates, violations: list[Violation]
) -> str:
    lines = ["Trips"]
    for summary in summarize_trips(trips, expenses, rates, violations):
        days = f"{summary.days} day" + ("" if summary.days == 1 else "s")
        lines.append(
            f"  {summary.trip_id:<5} {summary.employee_id:<6} {summary.destination:<10}"
            f" {days:<7} {format_cents(summary.total_cents):>11}   {summary.violations} flagged"
        )
    lines.append("")
    lines.append("Employees")
    for employee_id, total in employee_totals(expenses, rates).items():
        lines.append(f"  {employee_id:<6} {format_cents(total):>11}")
    lines.append("")
    lines.append(f"Violations ({len(violations)})")
    for violation in violations:
        subject = violation.expense_id or violation.trip_id or ""
        if violation.day is not None:
            subject = f"{subject} {violation.day.isoformat()}"
        limit = f" (limit {format_cents(violation.limit_cents)})" if violation.limit_cents is not None else ""
        lines.append(
            f"  {subject:<16} {violation.rule_id:<18} {format_cents(violation.amount_cents):>10}"
            f"{limit}  {violation.message}"
        )
    return "\n".join(lines)
