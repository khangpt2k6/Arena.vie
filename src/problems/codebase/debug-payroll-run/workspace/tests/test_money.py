from payroll.money import fmt, parse, split


def test_format_adds_thousands_and_cents():
    assert fmt(123456789) == "$1,234,567.89"
    assert fmt(-300) == "-$3.00"
    assert fmt(5) == "$0.05"


def test_split_always_adds_up():
    shares = split(1000, [1, 1, 1])
    assert sum(shares) == 1000
    assert shares == [334, 333, 333]


def test_parse_bonus_to_the_cent():
    assert parse("$19.99") == 1999
