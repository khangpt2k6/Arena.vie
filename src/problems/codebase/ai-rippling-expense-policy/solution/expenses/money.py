"""Money helpers. Every amount in this codebase is whole cents in an int."""

from decimal import ROUND_HALF_UP, Decimal


def to_cents(text: str) -> int:
    """An amount as written in config or a CSV, in cents: "12.30" -> 1230, "7" -> 700."""
    if not isinstance(text, str):
        raise TypeError(f'amounts are written as strings, like "12.50", not {text!r}')
    return round_half_up(Decimal(text.strip()) * 100)


def round_half_up(value: Decimal) -> int:
    """To a whole number of cents, halves up: 2.5 -> 3, 46.5 -> 47.

    Python's round() sends halves to the even neighbour (2.5 -> 2). Nothing in
    the policy rounds that way.
    """
    return int(Decimal(value).quantize(Decimal(1), rounding=ROUND_HALF_UP))


def convert(cents: int, rate: Decimal) -> int:
    """`cents` of another currency in USD cents, at `rate` USD per unit, rounded half up.

    convert(1000, Decimal("1.2650")) == 1265
    """
    # Decimal, and half up. As floats 300 * 1.265 is 379.49999999999994, and
    # round() sends an exact half like 632.5 to the even neighbour, 632,
    # whether it is given a float or a Decimal.
    return round_half_up(Decimal(cents) * Decimal(rate))


def percent_of(cents: int, percent: int) -> int:
    """`percent` percent of `cents`, rounded half up: percent_of(1250, 15) == 188."""
    return round_half_up(Decimal(cents) * percent / 100)


def format_cents(cents: int) -> str:
    """1234 -> "$12.34", -500 -> "-$5.00"."""
    sign = "-" if cents < 0 else ""
    cents = abs(cents)
    return f"{sign}${cents // 100:,}.{cents % 100:02d}"
