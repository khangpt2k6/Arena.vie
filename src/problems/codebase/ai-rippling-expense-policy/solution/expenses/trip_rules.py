"""Rules checked against all of one trip's expenses together."""

from datetime import date
from typing import Callable

from expenses.models import Expense, Trip, Violation, normalize_label
from expenses.money import format_cents, percent_of, to_cents
from expenses.registry import register
from expenses.rules import Rule

# The first and the last day of a trip are travel days. Their meal cap is this
# percent of the full daily cap.
TRAVEL_DAY_PERCENT = 75


class TripRule(Rule):
    """A rule checked against all of one trip's expenses together."""

    def check_trip(
        self, trip: Trip, expenses: list[Expense], usd: Callable[[Expense], int]
    ) -> list[Violation]:
        """Every violation on this trip. `usd(expense)` is an expense's amount in USD."""
        raise NotImplementedError

    def violation(
        self,
        trip: Trip,
        amount_cents: int,
        limit_cents: int | None,
        day: date | None = None,
        expense_id: str | None = None,
    ) -> Violation:
        return Violation(
            rule_id=self.rule_id,
            employee_id=trip.employee_id,
            trip_id=trip.trip_id,
            expense_id=expense_id,
            day=day,
            amount_cents=amount_cents,
            limit_cents=limit_cents,
            message=self.message,
        )


@register("outside_trip")
class OutsideTrip(TripRule):
    """A trip expense dated before the trip starts or after it ends."""

    @classmethod
    def from_config(cls, rule_id, entry):
        return cls(rule_id, entry.get("message", "dated outside the trip"))

    def check_trip(self, trip, expenses, usd):
        return [
            self.violation(trip, usd(expense), None, expense_id=expense.expense_id)
            for expense in expenses
            if not trip.contains(expense.spent_on)
        ]


@register("trip_total_over")
class TripTotalOver(TripRule):
    """A trip whose expenses add up to more than `limit` in USD."""

    def __init__(self, rule_id: str, message: str, limit_cents: int):
        super().__init__(rule_id, message)
        self.limit_cents = limit_cents

    @classmethod
    def from_config(cls, rule_id, entry):
        limit = to_cents(entry["limit"])
        return cls(rule_id, entry.get("message", f"trip over {format_cents(limit)}"), limit)

    def check_trip(self, trip, expenses, usd):
        total = sum(usd(expense) for expense in expenses)
        if total > self.limit_cents:
            return [self.violation(trip, total, self.limit_cents)]
        return []


@register("daily_meal_cap")
class DailyMealCap(TripRule):
    """Meals on one day of a trip may add up to the day's cap. "Stage 2" in README.md."""

    def __init__(self, rule_id: str, message: str, limit_cents: int, category: str = "meals"):
        super().__init__(rule_id, message)
        self.limit_cents = limit_cents   # the full cap, for a day in the middle of a trip
        self.category = category

    @classmethod
    def from_config(cls, rule_id, entry):
        limit = to_cents(entry["limit"])
        category = normalize_label(entry.get("category", "meals"))
        return cls(rule_id, entry.get("message", f"{category} over the daily cap"), limit, category)

    def day_cap(self, trip, day: date) -> int:
        """The most that meals on `day` may add up to, in USD cents."""
        # A one day trip starts and ends on the same day: 75% once, not twice.
        if day == trip.start or day == trip.end:
            return percent_of(self.limit_cents, TRAVEL_DAY_PERCENT)
        return self.limit_cents

    def check_trip(self, trip, expenses, usd):
        """One violation for each day of the trip whose meals go over day_cap."""
        spent: dict[date, int] = {}
        for expense in expenses:
            if expense.category == self.category:
                # Each meal is converted on its own, then the day is summed.
                spent[expense.spent_on] = spent.get(expense.spent_on, 0) + usd(expense)
        found = []
        # trip.days() walks the trip in order, so meals outside it are never read.
        for day in trip.days():
            cap = self.day_cap(trip, day)
            if spent.get(day, 0) > cap:
                found.append(self.violation(trip, spent[day], cap, day=day))
        return found
