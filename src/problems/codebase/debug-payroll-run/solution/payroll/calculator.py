"""One month's payroll: gross, deductions, withholding and net for everyone."""

from dataclasses import dataclass

from . import cache, tax
from .dates import business_days, month_bounds
from .deductions import retirement
from .rates import segments


@dataclass
class Paycheck:
    employee_id: str
    name: str
    gross: int
    retirement: int
    federal: int
    state: int
    net: int


def gross_pay(employee, start, end):
    """Salary for the business days employed in [start, end], plus any bonus.

    A month's salary is a twelfth of the annual one. Someone employed for part
    of the month gets the share of it their business days make up. When the
    salary changes inside the month, each piece is paid at its own rate and
    rounded to the cent on its own.
    """
    first = max(start, employee.hired)
    last = min(end, employee.left) if employee.left else end
    if first > last:
        return 0
    month_days = business_days(start, end)
    pay = 0
    for piece_start, piece_end in segments(employee.history, first, last):
        annual = cache.cached_rate(employee, piece_start)
        pay += round(annual / 12 * business_days(piece_start, piece_end) / month_days)
    return pay + employee.bonus


def run_payroll(employees, period, ytd=None):
    """Paychecks for a "YYYY-MM" period, in the order the employees are given.

    `ytd` holds each employee's 401(k) contributions earlier this year. The run
    reads it and never changes it, so a preview can be run as often as you
    like.
    """
    cache.clear()
    contributed = dict(ytd or {})
    start, end = month_bounds(period)
    checks = []
    for employee in employees:
        gross = gross_pay(employee, start, end)
        pre_tax = retirement(employee, gross, contributed)
        taxable = gross - pre_tax
        federal = tax.federal(taxable)
        state = tax.state(taxable, employee.state)
        checks.append(
            Paycheck(
                employee_id=employee.id,
                name=employee.name,
                gross=gross,
                retirement=pre_tax,
                federal=federal,
                state=state,
                net=gross - pre_tax - federal - state,
            )
        )
    return checks
