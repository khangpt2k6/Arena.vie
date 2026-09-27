from budget.models import Transaction
from budget.money import format_cents

TOP_CATEGORIES = 3


def monthly_totals(transactions: list[Transaction]) -> dict[str, int]:
    """Net amount per month in cents, keyed "YYYY-MM", in month order."""
    totals: dict[str, int] = {}
    for transaction in transactions:
        totals[transaction.month] = totals.get(transaction.month, 0) + transaction.amount_cents
    return dict(sorted(totals.items()))


def spending_by_category(transactions: list[Transaction], month: str) -> list[tuple[str, int]]:
    """Money spent per category in `month`, as positive cents, largest first."""
    spent: dict[str, int] = {}
    for transaction in transactions:
        if transaction.month == month and transaction.amount_cents < 0:
            spent[transaction.category] = spent.get(transaction.category, 0) - transaction.amount_cents
    return sorted(spent.items(), key=lambda item: (-item[1], item[0]))


def render_report(transactions: list[Transaction], month: str) -> str:
    """The text report for one month. See README.md for the exact format."""
    in_month = [transaction for transaction in transactions if transaction.month == month]
    income = sum(t.amount_cents for t in in_month if t.amount_cents > 0)
    spending = -sum(t.amount_cents for t in in_month if t.amount_cents < 0)

    lines = [
        f"Report for {month}",
        f"Income:   {format_cents(income)}",
        f"Spending: {format_cents(spending)}",
        f"Net:      {format_cents(income - spending)}",
        "",
        "Top categories:",
    ]
    top = spending_by_category(transactions, month)[:TOP_CATEGORIES]
    if not top:
        lines.append("  (none)")
    for category, cents in top:
        lines.append(f"  {category.ljust(12)}{format_cents(cents)}")
    return "\n".join(lines)
