"""Money as integer cents. An amount is never held in a float."""

from decimal import Decimal


def parse(value):
    """An amount from the HR export, in cents.

    The export writes amounts the way people type them: "$1,250.00", "19.99",
    "-40", or a bare JSON number. An empty value is zero.
    """
    if value is None:
        return 0
    if isinstance(value, int):
        return value * 100
    text = str(value).replace("$", "").replace(",", "").strip()
    if text == "":
        return 0
    return round(Decimal(text) * 100)


def fmt(cents):
    """$1,234.50, or -$3.00 for a negative amount."""
    sign = "-" if cents < 0 else ""
    cents = abs(cents)
    return "%s$%s.%02d" % (sign, format(cents // 100, ","), cents % 100)


def split(cents, weights):
    """Share `cents` out in proportion to `weights`, to the cent.

    Each share is rounded down, then the cents left over go one each to the
    shares that lost the most in rounding, earliest first on a tie. The shares
    always add up to exactly `cents`.
    """
    total = sum(weights)
    if total == 0:
        return [0 for _ in weights]
    shares = [cents * weight // total for weight in weights]
    lost = [(cents * weight % total, -index) for index, weight in enumerate(weights)]
    for _, negative_index in sorted(lost, reverse=True)[: cents - sum(shares)]:
        shares[-negative_index] += 1
    return shares
