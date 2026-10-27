from payroll.calculator import run_payroll
from payroll.employees import load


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


def test_full_month_at_one_salary():
    [check] = run_payroll(load([employee()]), "2026-09")
    assert check.gross == 1_000_000
    assert check.state == 0


def test_new_hire_is_paid_for_the_days_they_worked():
    # Hired Wednesday 16 September: 11 of September's 22 business days.
    hire = employee(hired="2026-09-16", salary_history=[{"effective": "2026-09-16", "annual": "$96,000"}])
    [check] = run_payroll(load([hire]), "2026-09")
    assert check.gross == 400_000
