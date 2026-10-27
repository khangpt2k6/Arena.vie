"""Calendar helpers. Payroll runs once a month and counts business days."""

from datetime import date, timedelta


def parse_day(text):
    """A YYYY-MM-DD string as a date, or None for an empty value."""
    if text is None or str(text).strip() == "":
        return None
    year, month, day = (int(part) for part in str(text).strip().split("-"))
    return date(year, month, day)


def month_bounds(period):
    """The first and last day of a "YYYY-MM" pay period."""
    year, month = (int(part) for part in period.split("-"))
    first = date(year, month, 1)
    following = date(year + month // 12, month % 12 + 1, 1)
    return first, following - timedelta(days=1)


def business_days(start, end):
    """Weekdays from start to end, both days included. Holidays are not modelled."""
    days = 0
    current = start
    while current <= end:
        if current.weekday() < 5:
            days += 1
        current += timedelta(days=1)
    return days
