# Payroll

Monthly payroll for a small company. It reads the HR export, works out each
person's gross pay, 401(k), federal and state withholding and net pay, and
prints a register. Finance runs a preview before every payday, and the
September preview has a pile of complaints against it. Find the cause of each
one and fix it without breaking anything that works today.

## Setup

Everything here is standard library Python. There is nothing to install.

```
python main.py            # preview September 2026 from data/
python main.py 2026-10    # preview another month
pytest                    # run the tests in tests/
```

## Project layout

```
payroll/money.py         parse amounts from the export, format them, split them
payroll/dates.py         pay period bounds, business days
payroll/employees.py     Employee, RateChange, load() for the export's records
payroll/rates.py         which salary is in force on a day, cutting a month at raises
payroll/cache.py         remembers salary lookups during one run
payroll/tax.py           federal brackets and flat state rates
payroll/deductions.py    pre-tax 401(k) with the annual limit
payroll/calculator.py    gross pay and run_payroll()
payroll/register.py      the printed register
data/employees.json      the HR export
data/ytd.json            401(k) contributed earlier this year, in cents, by employee id
main.py                  loads data/ and prints the preview
tests/                   tests you can run with pytest
```

## How payroll should work

All amounts are integer cents inside the program.

**The export.** Each employee is a dict. The old HR system wrote some of them
by hand, so `id` can be a number or a string, an amount can be `"$1,250.00"`,
`"96,000"`, `"19.99"` or a bare number, a state code can have stray spaces or
lower case letters, and an empty string or `null` means the field is not set.
Amounts are parsed to the exact cent.

**Salary.** `salary_history` lists annual salaries, each in force from its
`effective` date on, including that day. A month's salary is a twelfth of the
annual one.

**Business days.** Monday to Friday. Holidays are not modelled. A range of days
counts both its first and its last day.

**Gross pay** for a `"YYYY-MM"` period:

- Someone employed for the whole month gets the month's salary.
- Someone hired or leaving inside the month gets the share of it their business
  days make up: business days employed over business days in the month. The
  hire date and the last day both count as worked.
- When the salary changes inside the month, the month is cut at the change.
  Each piece is paid at the salary in force for it, its share is worked out
  the same way, and each piece is rounded to the cent on its own.
- A `bonus` is added on top, once.

**401(k).** `retirement_percent` of gross pay, rounded to the cent, before tax.
The year's contributions stop at $23,500: `data/ytd.json` says what each person
has put in already this year, and a month never takes more than what is left.
`run_payroll` only reads `ytd`. A preview can be run as many times as you like
and always gives the same answer.

**Withholding.** Taxable pay is gross minus 401(k). Federal tax runs taxable
pay times 12 through the brackets in `payroll/tax.py` and withholds a twelfth
of the result. State tax is a flat rate on taxable pay by state code. The
tables are simplified on purpose. They are not one of the bugs.

**Net pay** is gross minus 401(k), federal and state.

## Bug reports

### 1. The September preview crashes

> `python main.py` stops with `ValueError: no salary in force on 2026-09-16`.
> August ran fine.

### 2. Priya's raise is missing

> Priya Nair moved to $132,000 effective September 1. The preview should pay
> her $11,000.00 gross for September.

### 3. Marco is paid the old salary all month

> Marco Bell went from $90,000 to $99,000 on Wednesday September 16. Our
> spreadsheet has his September gross at $7,875.00: 11 business days at each
> salary.

### 4. Dana's first paycheck is short

> Dana Okafor started on Wednesday September 16 at $96,000. That is 11 of
> September's 22 business days, so $4,000.00 gross.

`tests/test_payroll.py` has a test for this one.

### 5. Ana's spot bonus lost a cent

> Ana Ruiz got a $19.99 spot bonus. The register shows her gross as $9,186.65.
> It should be $9,186.66.

`tests/test_money.py` has a test for this one.

### 6. No California tax for Lee

> Lee Park came over from the old HR system. He lives in California, but the
> preview withholds no state tax for him. It should be $475.20.

### 7. Sam's 401(k) goes over the limit

> Sam Lee had contributed $23,000 by the end of August. September should take
> only the last $500, and the preview takes $1,500.

There are no tests for reports 1, 2, 3, 6 and 7 yet.

## Your task

Fix the bugs in the code, not in the tests or the data. Change only what is
needed. A report can have more than one cause, two reports can share one, and
fixing one bug can make another show up.

## How you are graded

Hidden tests call `load`, `run_payroll` and the helpers in `payroll/` directly
and check the numbers. Some of them already pass on the code you were given
and must still pass after your fix. The tests in `tests/` are graded too.
