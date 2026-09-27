from budget.models import Transaction
from budget.parser import parse_csv
from budget.report import monthly_totals, render_report, spending_by_category


def t(date, cents, category="misc"):
    return Transaction(date, cents, category)


def test_monthly_totals_empty():
    assert monthly_totals([]) == {}


def test_monthly_totals_sorted_by_month():
    rows = [t("2026-05-02", 100), t("2026-01-09", -300), t("2026-05-20", -50), t("2025-12-31", 7)]
    assert list(monthly_totals(rows).items()) == [("2025-12", 7), ("2026-01", -300), ("2026-05", 50)]


def test_spending_ignores_income_and_other_months():
    rows = [t("2026-03-01", 5000, "salary"), t("2026-02-28", -900, "food"), t("2026-03-04", -250, "food")]
    assert spending_by_category(rows, "2026-03") == [("food", 250)]


def test_spending_ties_break_by_name():
    rows = [t("2026-03-01", -500, "rent"), t("2026-03-02", -500, "books"), t("2026-03-03", -700, "car")]
    assert spending_by_category(rows, "2026-03") == [("car", 700), ("books", 500), ("rent", 500)]


def test_spending_empty_month():
    assert spending_by_category([t("2026-03-01", 100)], "2026-03") == []


def test_report_keeps_top_three():
    rows = [
        t("2026-06-01", 100000, "salary"),
        t("2026-06-02", -100, "a"),
        t("2026-06-03", -400, "b"),
        t("2026-06-04", -300, "c"),
        t("2026-06-05", -200, "d"),
    ]
    assert render_report(rows, "2026-06").splitlines()[-3:] == [
        "  b           $4.00",
        "  c           $3.00",
        "  d           $2.00",
    ]


def test_report_negative_net():
    rows = [t("2026-07-01", 1000, "salary"), t("2026-07-02", -3000, "rent")]
    assert render_report(rows, "2026-07").splitlines()[1:4] == [
        "Income:   $10.00",
        "Spending: $30.00",
        "Net:      -$20.00",
    ]


def test_report_month_without_spending():
    rows = [t("2026-08-01", 250000, "salary"), t("2026-09-01", -100, "food")]
    assert render_report(rows, "2026-08") == "\n".join(
        [
            "Report for 2026-08",
            "Income:   $2,500.00",
            "Spending: $0.00",
            "Net:      $2,500.00",
            "",
            "Top categories:",
            "  (none)",
        ]
    )


def test_parser_normalises_categories():
    text = "date,amount,category,note\n2026-03-01,-1,Groceries,\n2026-03-02,-2, groceries ,\n2026-03-03,-3,GROCERIES,\n"
    assert [row.category for row in parse_csv(text)] == ["groceries", "groceries", "groceries"]


def test_sample_file_report():
    with open("data/march.csv", encoding="utf-8") as handle:
        rows = parse_csv(handle.read())
    assert render_report(rows, "2026-03") == "\n".join(
        [
            "Report for 2026-03",
            "Income:   $3,200.00",
            "Spending: $1,275.50",
            "Net:      $1,924.50",
            "",
            "Top categories:",
            "  rent        $900.00",
            "  groceries   $245.50",
            "  transport   $100.00",
        ]
    )
