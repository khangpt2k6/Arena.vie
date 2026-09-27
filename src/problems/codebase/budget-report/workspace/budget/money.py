def format_cents(cents: int) -> str:
    """Format whole cents as dollars.

    >>> format_cents(123456)
    '$1,234.56'
    >>> format_cents(-2000)
    '-$20.00'
    >>> format_cents(5)
    '$0.05'
    """
    sign = "-" if cents < 0 else ""
    cents = abs(cents)
    return f"{sign}${cents // 100:,}.{cents % 100:02d}"
