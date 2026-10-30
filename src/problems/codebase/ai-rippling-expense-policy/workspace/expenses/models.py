from dataclasses import dataclass
from datetime import date, timedelta


def normalize_label(text: str) -> str:
    """Categories and merchants are typed by people: " Meals " and "meals" are the same."""
    return text.strip().casefold()


@dataclass(frozen=True)
class Expense:
    """One line an employee submitted, as it was on the receipt."""

    expense_id: str
    employee_id: str
    trip_id: str | None   # None when the expense is not part of a trip
    spent_on: date
    category: str         # normalized: "meals", "lodging", "airfare", ...
    merchant: str         # as printed on the receipt
    amount_cents: int     # in `currency`, never converted here
    currency: str         # "USD", "EUR", "GBP" or "CAD"


@dataclass(frozen=True)
class Trip:
    trip_id: str
    employee_id: str
    destination: str
    start: date           # the first day of the trip
    end: date             # the last day of the trip, included

    def days(self) -> list[date]:
        """Every day of the trip, first to last, both included."""
        return [self.start + timedelta(days=offset) for offset in range((self.end - self.start).days + 1)]

    def contains(self, day: date) -> bool:
        return self.start <= day <= self.end


@dataclass(frozen=True)
class Violation:
    """One broken rule, as the report shows it."""

    rule_id: str
    employee_id: str
    trip_id: str | None
    expense_id: str | None    # the expense, or None for a rule about a whole trip or a day
    day: date | None          # the day, for a rule checked per day; otherwise None
    amount_cents: int         # the USD amount that broke the rule
    limit_cents: int | None   # the limit it went over, or None for a rule with no limit
    message: str
