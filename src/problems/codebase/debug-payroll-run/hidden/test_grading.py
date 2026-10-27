from datetime import date

from payroll import cache
from payroll.calculator import run_payroll
from payroll.dates import business_days
from payroll.employees import load
from payroll.money import fmt, parse, split
from payroll.register import render
from payroll.tax import federal, state


def employee(**fields):
    record = {
        "id": 1,
        "name": "Test Person",
        "state": "WA",
        "hired": "2020-01-01",
        "salary_history": [{"effective": "2020-01-01", "annual": "$120,000"}],
    }
    record.update(fields)
    return record


def one(record, period="2026-09", ytd=None):
    [check] = run_payroll(load([record]), period, ytd)
    return check


# ---- already right on the code you were given --------------------------------


def test_format_negative_and_thousands():
    assert fmt(-123456) == "-$1,234.56"
    assert fmt(0) == "$0.00"


def test_split_hands_out_every_cent():
    assert split(100, [2, 1]) == [67, 33]
    assert split(10, [0, 0]) == [0, 0]
    assert sum(split(99_999, [3, 7, 11, 13])) == 99_999


def test_parse_whole_amounts_and_numbers():
    assert parse("$1,250") == 125_000
    assert parse(90000) == 9_000_000
    assert parse("") == 0
    assert parse(None) == 0


def test_full_month_on_an_old_salary():
    check = one(employee())
    assert (check.gross, check.retirement, check.state) == (1_000_000, 0, 0)


def test_october_full_month():
    assert one(employee(), "2026-10").gross == 1_000_000


def test_federal_brackets():
    assert federal(0) == 0
    assert federal(50_000) == 5_000
    assert federal(1_000_000) == 180_392


def test_clean_state_codes_withhold():
    assert state(1_000_000, "CA") == 60_000
    assert state(1_000_000, "TX") == 0


def test_left_before_the_month_is_paid_nothing():
    check = one(employee(left="2026-08-14"))
    assert (check.gross, check.net) == (0, 0)


def test_register_totals_row():
    checks = run_payroll(load([employee(), employee(id=2, name="Second Person")]), "2026-09")
    last = render(checks).splitlines()[-1]
    assert last.startswith("Total")
    assert "$20,000.00" in last


# ---- the bug reports -----------------------------------------------------------


def test_parse_keeps_every_cent():
    assert parse("$19.99") == 1_999
    assert parse("0.29") == 29
    assert parse("1,000.10") == 100_010
    assert parse("-4.35") == -435


def test_bonus_lands_in_gross():
    assert one(employee(bonus="$19.99")).gross == 1_001_999


def test_business_days_include_both_ends():
    assert business_days(date(2026, 9, 30), date(2026, 9, 30)) == 1
    assert business_days(date(2026, 9, 1), date(2026, 9, 30)) == 22


def test_salary_starting_on_the_hire_date():
    record = employee(hired="2026-09-16", salary_history=[{"effective": "2026-09-16", "annual": "$96,000"}])
    assert one(record).gross == 400_000


def test_last_day_mid_month():
    # Left Friday 11 September: 9 of 22 business days.
    assert one(employee(left="2026-09-11", salary_history=[{"effective": "2020-01-01", "annual": "$132,000"}])).gross == 450_000


def test_raise_on_the_first_of_the_month():
    record = employee(
        salary_history=[
            {"effective": "2025-03-01", "annual": "$120,000"},
            {"effective": "2026-09-01", "annual": "$132,000"},
        ]
    )
    assert one(record).gross == 1_100_000


def test_raise_in_the_middle_of_the_month():
    record = employee(
        salary_history=[
            {"effective": "2024-01-01", "annual": 90000},
            {"effective": "2026-09-16", "annual": 99000},
        ]
    )
    assert one(record).gross == 787_500


def test_rate_lookup_remembers_each_day():
    [person] = load(
        [employee(salary_history=[{"effective": "2026-01-01", "annual": 60000}, {"effective": "2026-07-01", "annual": 72000}])]
    )
    cache.clear()
    assert cache.cached_rate(person, date(2026, 3, 2)) == 6_000_000
    assert cache.cached_rate(person, date(2026, 7, 1)) == 7_200_000


def test_imported_state_codes():
    for code in [" ca", "Ca", "CA "]:
        check = one(employee(state=code))
        assert check.state == 60_000


def test_ytd_cap_counts_earlier_months():
    record = employee(id=105, retirement_percent=10, salary_history=[{"effective": "2019-06-03", "annual": "$180,000"}])
    check = one(record, ytd={"105": 2_300_000})
    assert check.retirement == 50_000


def test_preview_is_repeatable():
    record = employee(id=7, retirement_percent=50, salary_history=[{"effective": "2020-01-01", "annual": "$360,000"}])
    ytd = {"7": 0}
    first = one(record, ytd=ytd)
    second = one(record, ytd=ytd)
    assert first.retirement == second.retirement == 1_500_000
    assert ytd == {"7": 0}
