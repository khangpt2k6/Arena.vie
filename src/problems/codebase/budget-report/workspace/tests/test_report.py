from budget.models import Transaction
from budget.report import monthly_totals, render_report, spending_by_category

MARCH = [
    Transaction("2026-03-01", 320000, "salary"),
    Transaction("2026-03-01", -90000, "rent"),
    Transaction("2026-03-03", -12000, "groceries"),
    Transaction("2026-03-05", -4500, "transport"),
    Transaction("2026-04-01", 320000, "salary"),
]


def test_monthly_totals():
    assert monthly_totals(MARCH) == {"2026-03": 213500, "2026-04": 320000}


def test_spending_by_category_largest_first():
    assert spending_by_category(MARCH, "2026-03") == [
        ("rent", 90000),
        ("groceries", 12000),
        ("transport", 4500),
    ]


def test_render_report():
    expected = "\n".join(
        [
            "Report for 2026-03",
            "Income:   $3,200.00",
            "Spending: $1,065.00",
            "Net:      $2,135.00",
            "",
            "Top categories:",
            "  rent        $900.00",
            "  groceries   $120.00",
            "  transport   $45.00",
        ]
    )
    assert render_report(MARCH, "2026-03") == expected
