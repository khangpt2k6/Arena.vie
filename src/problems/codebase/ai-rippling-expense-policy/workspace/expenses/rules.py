"""The rule interface, and the rules checked one expense at a time."""

from expenses.errors import PolicyError
from expenses.models import Expense, Violation, normalize_label
from expenses.money import format_cents, to_cents
from expenses.registry import register


class Rule:
    """One entry of the policy.

    A kind of rule is a subclass registered under the `kind` its config entry
    uses. It reads its own fields in from_config and knows nothing about any
    other kind.
    """

    def __init__(self, rule_id: str, message: str):
        self.rule_id = rule_id
        self.message = message

    @classmethod
    def from_config(cls, rule_id: str, entry: dict) -> "Rule":
        """Build the rule from its config entry, which also holds "kind"."""
        raise NotImplementedError


class ExpenseRule(Rule):
    """A rule checked against one expense at a time."""

    limit_cents: int | None = None

    def flags(self, expense: Expense, usd_cents: int) -> bool:
        """True when `expense` breaks the rule. `usd_cents` is its amount in USD."""
        raise NotImplementedError

    def violation(self, expense: Expense, usd_cents: int) -> Violation:
        return Violation(
            rule_id=self.rule_id,
            employee_id=expense.employee_id,
            trip_id=expense.trip_id,
            expense_id=expense.expense_id,
            day=None,
            amount_cents=usd_cents,
            limit_cents=self.limit_cents,
            message=self.message,
        )


def _labels(rule_id: str, entry: dict, field: str) -> frozenset[str]:
    values = entry[field]
    if not isinstance(values, list) or not values or not all(isinstance(v, str) for v in values):
        raise PolicyError(rule_id, f"{field} must be a non-empty list of strings")
    return frozenset(normalize_label(value) for value in values)


@register("amount_over")
class AmountOver(ExpenseRule):
    """An expense over `limit` in USD. With `category`, only expenses in that category."""

    def __init__(self, rule_id: str, message: str, limit_cents: int, category: str | None = None):
        super().__init__(rule_id, message)
        self.limit_cents = limit_cents
        self.category = category

    @classmethod
    def from_config(cls, rule_id, entry):
        limit = to_cents(entry["limit"])
        category = normalize_label(entry["category"]) if "category" in entry else None
        default = f"{category} over {format_cents(limit)}" if category else f"over {format_cents(limit)}"
        return cls(rule_id, entry.get("message", default), limit, category)

    def flags(self, expense, usd_cents):
        if self.category is not None and expense.category != self.category:
            return False
        return usd_cents > self.limit_cents


@register("category_in")
class CategoryIn(ExpenseRule):
    """An expense in one of `categories`."""

    def __init__(self, rule_id: str, message: str, categories: frozenset[str]):
        super().__init__(rule_id, message)
        self.categories = categories

    @classmethod
    def from_config(cls, rule_id, entry):
        categories = _labels(rule_id, entry, "categories")
        default = "category is " + " or ".join(sorted(categories))
        return cls(rule_id, entry.get("message", default), categories)

    def flags(self, expense, usd_cents):
        return expense.category in self.categories


@register("merchant_in")
class MerchantIn(ExpenseRule):
    """An expense at one of `merchants`, ignoring case and spaces at the ends."""

    def __init__(self, rule_id: str, message: str, merchants: frozenset[str]):
        super().__init__(rule_id, message)
        self.merchants = merchants

    @classmethod
    def from_config(cls, rule_id, entry):
        merchants = _labels(rule_id, entry, "merchants")
        return cls(rule_id, entry.get("message", "merchant is on the list"), merchants)

    def flags(self, expense, usd_cents):
        return normalize_label(expense.merchant) in self.merchants


@register("on_weekend")
class OnWeekend(ExpenseRule):
    """An expense dated on a Saturday or a Sunday."""

    @classmethod
    def from_config(cls, rule_id, entry):
        return cls(rule_id, entry.get("message", "spent on a weekend"))

    def flags(self, expense, usd_cents):
        return expense.spent_on.weekday() >= 5
