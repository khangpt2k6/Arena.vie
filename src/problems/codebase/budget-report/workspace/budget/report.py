from budget.models import Transaction
from budget.money import format_cents


def monthly_totals(transactions: list[Transaction]) -> dict[str, int]:
    """Net amount per month in cents, keyed "YYYY-MM", in month order."""
    raise NotImplementedError


def spending_by_category(transactions: list[Transaction], month: str) -> list[tuple[str, int]]:
    """Money spent per category in `month`, as positive cents, largest first."""
    raise NotImplementedError


def render_report(transactions: list[Transaction], month: str) -> str:
    """The text report for one month. See README.md for the exact format."""
    raise NotImplementedError
