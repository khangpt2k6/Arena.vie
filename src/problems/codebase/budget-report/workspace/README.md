# Budget Tracker

A small command line tool that reads bank transactions from a CSV file and
prints a monthly report.

## Setup

The environment is ready. Everything used here is in the Python standard
library, so there is nothing to install.

```
python main.py 2026-03     # print the report for March 2026
pytest                     # run the tests in tests/
```

## Project layout

```
main.py              entry point: reads data/march.csv, prints the report
budget/models.py     Transaction
budget/money.py      format_cents
budget/parser.py     parse_csv
budget/report.py     the report functions (unfinished)
data/march.csv       sample data
tests/               tests you can run with pytest
```

Amounts are stored as whole cents in `Transaction.amount_cents`. Spending is
negative, income is positive.

## Your task

### 1. Implement the report functions in `budget/report.py`

`monthly_totals(transactions) -> dict[str, int]`

- Return the net amount (income plus spending) per month, in cents.
- The key is the month as `"YYYY-MM"`. Use `Transaction.month`.
- Keys are in ascending month order.
- An empty list returns `{}`.

`spending_by_category(transactions, month) -> list[tuple[str, int]]`

- Only transactions in `month` with a negative amount count as spending.
- Return one `(category, cents)` pair per category, where `cents` is the total
  spent as a **positive** number.
- Sort by amount, largest first. Break ties by category name, A to Z.
- A month with no spending returns `[]`.

`render_report(transactions, month) -> str`

Return the report as one string, lines joined with `"\n"`, no trailing newline.
Format money with `format_cents` from `budget/money.py`.

```
Report for 2026-03
Income:   $3,200.00
Spending: $1,275.50
Net:      $1,924.50

Top categories:
  rent        $900.00
  groceries   $245.50
  transport   $100.00
```

- `Income` is the sum of positive amounts in the month.
- `Spending` is the sum of negative amounts in the month, shown as a positive
  number.
- `Net` is income minus spending. It can be negative, for example `-$20.00`.
- The labels are padded so the amounts start in column 11: `"Income:   "`,
  `"Spending: "`, `"Net:      "`.
- `Top categories` lists at most 3 categories from `spending_by_category`.
  Each line is two spaces, the category name padded with spaces to 12
  characters, then the amount.
- If the month has no spending, the only line under `Top categories:` is
  `  (none)`.

### 2. Fix a bug in the parser

Categories are typed by hand in the CSV, so the same category shows up as
`groceries`, `Groceries` and ` groceries `. Today these are counted as three
different categories.

Change `parse_csv` so every category is stored in lowercase with surrounding
whitespace removed.

## Rules

- Do not change the signatures of existing functions.
- Keep amounts as integer cents. Do not use floats for money.

## How you are graded

Hidden tests call the functions above directly. They check the returned
values and the exact report text. The tests in `tests/` are a subset of them.
