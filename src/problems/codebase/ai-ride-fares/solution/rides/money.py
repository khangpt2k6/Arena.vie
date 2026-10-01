"""Money helpers. Every amount in this codebase is whole cents in an int."""

from decimal import ROUND_HALF_UP, Decimal


def to_cents(text: str) -> int:
    """A dollar amount as written in config, in cents: "2.35" -> 235, "7" -> 700."""
    # Decimal, not float: float("1.15") * 100 is 114.99999999999999.
    return round_half_up(Decimal(text.strip()) * 100)


def round_half_up(value: Decimal) -> int:
    """Round to a whole number of cents, halves up: 2.5 -> 3, 3.5 -> 4.

    Python's round() sends halves to the even neighbour (2.5 -> 2), which is
    not how fares are rounded. Use this instead.
    """
    return int(Decimal(value).quantize(Decimal(1), rounding=ROUND_HALF_UP))


def scale(cents: int, factor: Decimal) -> int:
    """`cents` times `factor`, rounded half up: scale(1825, Decimal("1.5")) == 2738."""
    return round_half_up(Decimal(cents) * Decimal(factor))


def percent_of(cents: int, percent: int) -> int:
    """`percent` percent of `cents`, rounded half up: percent_of(1250, 15) == 188."""
    return round_half_up(Decimal(cents) * percent / 100)


def format_cents(cents: int) -> str:
    """1234 -> "$12.34", -500 -> "-$5.00"."""
    sign = "-" if cents < 0 else ""
    cents = abs(cents)
    return f"{sign}${cents // 100:,}.{cents % 100:02d}"
