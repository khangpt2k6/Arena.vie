"""Withholding for a monthly paycheck. All amounts are cents.

Federal tax is worked out on the year: the month's taxable pay times 12 goes
through the brackets, and a twelfth of that is withheld. State tax is a flat
rate per state. These tables are simplified on purpose; the shape is real.
"""

# (upper bound of the bracket, rate). The last bracket has no upper bound.
FEDERAL_BRACKETS = [
    (1_192_500, 0.10),
    (4_847_500, 0.12),
    (10_335_000, 0.22),
    (None, 0.24),
]

# Flat state rates. A state that is not listed withholds nothing.
STATE_RATES = {
    "CA": 0.06,
    "NY": 0.05,
    "WA": 0.0,
}


def annual_federal(annual_cents):
    """Tax on a year's taxable pay, through the brackets."""
    tax = 0.0
    lower = 0
    for upper, rate in FEDERAL_BRACKETS:
        if upper is None or annual_cents <= upper:
            return tax + (annual_cents - lower) * rate
        tax += (upper - lower) * rate
        lower = upper
    return tax


def federal(monthly_taxable):
    if monthly_taxable <= 0:
        return 0
    return round(annual_federal(monthly_taxable * 12) / 12)


def state(monthly_taxable, code):
    if monthly_taxable <= 0:
        return 0
    return round(monthly_taxable * STATE_RATES.get(code, 0.0))
