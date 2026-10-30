import json
from datetime import date
from decimal import Decimal

from expenses.errors import UnknownCurrency
from expenses.models import Expense
from expenses.money import convert


class Rates:
    """USD per one unit of each currency, as finance published them on `as_of`."""

    def __init__(self, usd_per_unit: dict[str, str | Decimal], as_of: date | None = None):
        self._usd_per_unit = {code.upper(): Decimal(rate) for code, rate in usd_per_unit.items()}
        self.as_of = as_of

    def rate(self, currency: str) -> Decimal:
        try:
            return self._usd_per_unit[currency.upper()]
        except KeyError:
            raise UnknownCurrency(currency) from None

    def to_usd(self, expense: Expense) -> int:
        """The expense's amount in USD cents.

        The report, every rule and every trip total read amounts through here,
        one expense at a time.
        """
        return convert(expense.amount_cents, self.rate(expense.currency))


def load_rates(path: str = "config/rates.json") -> Rates:
    """Rates in the file are strings, like "1.2650", so they stay exact."""
    with open(path, encoding="utf-8") as handle:
        raw = json.load(handle)
    return Rates(raw["usd_per_unit"], date.fromisoformat(raw["as_of"]))
