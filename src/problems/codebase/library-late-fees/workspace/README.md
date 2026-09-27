# Library Loans

The lending code for a small library: a catalog of books, registered members,
and a service that checks books out and takes them back.

## Setup

The environment is ready. Everything used here is in the Python standard
library, so there is nothing to install.

```
pytest                 # run the tests in tests/
pytest -k late         # run only the tests whose name contains "late"
```

## Project layout

```
library/catalog.py     Catalog: books and copies on the shelf
library/members.py     Member, Members
library/loans.py       Loan, LoanService: checkout and return
library/policy.py      rules that change often (loan length per tier)
library/clock.py       SystemClock, FixedClock
library/errors.py      LoanError
tests/test_loans.py    tests you can run with pytest
```

`LoanService` gets a clock in its constructor. The app passes `SystemClock`,
the tests pass `FixedClock`, which only moves when `advance(days)` is called.

Every refusal is a `LoanError` with a short message.

## Your task

### 1. Bug: returning a loan twice

Reported by a librarian: returning the same loan a second time puts another
copy back on the shelf, so the catalog shows more copies than the library owns.

A second `return_book` for the same loan must raise
`LoanError("loan already returned")` and change nothing.

### 2. Bug: due dates depend on the real date

Reported by a developer: `test_due_date_for_a_standard_member` passes on some
days and fails on others.

Due dates must be computed from the clock the service was given. Find where
the real date is used instead and fix it.

### 3. Feature: late fees

When a book is returned after its due date, the member is charged a late fee.

- `days_late` is the number of days between `due_on` and the return date.
  Returning on the due date or earlier is not late, and the fee is 0.
- The fee is `days_late` times the daily rate for the member's tier:
  - `standard`: 25 cents per day
  - `premium`: 10 cents per day
- The fee for one loan is never more than 1000 cents.
- Add the fee to the member's `balance_cents`.
- `return_book` returns the fee in cents.

Put the rates and the cap in `library/policy.py`, next to `LOAN_DAYS`.

### 4. Feature: block members who owe too much

`checkout` must raise `LoanError("balance too high")` when the member's
`balance_cents` is greater than 500. A balance of exactly 500 is allowed.

When the checkout is refused, no copy is taken from the shelf.

## Rules

- Do not change the signatures of existing methods.
- Keep money as integer cents.

## How you are graded

Hidden tests build a `LoanService` with a `FixedClock` and call it directly.
They check return values, balances, copies on the shelf and the exact error
messages. The tests in `tests/` are a subset of them.
