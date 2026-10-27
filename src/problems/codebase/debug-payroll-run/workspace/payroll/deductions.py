"""Pre-tax 401(k) contributions, capped per calendar year."""

ANNUAL_LIMIT = 2_350_000  # $23,500


def retirement(employee, gross, ytd={}):
    """This month's contribution, in cents, and it is added to `ytd`.

    `ytd` maps an employee id to what they have contributed so far this year.
    The contribution is the employee's percent of gross pay, rounded to the
    cent, but never more than what is left under the annual limit.
    """
    already = ytd.get(employee.id, 0)
    wanted = round(gross * employee.retirement_percent / 100)
    amount = max(0, min(wanted, ANNUAL_LIMIT - already))
    ytd[employee.id] = already + amount
    return amount
