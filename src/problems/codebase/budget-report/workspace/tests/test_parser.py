import pytest

from budget.parser import parse_csv, to_cents


def test_to_cents():
    assert to_cents("12.50") == 1250
    assert to_cents("-4.2") == -420
    assert to_cents("0.05") == 5


def test_parse_reads_every_row():
    text = "date,amount,category,note\n2026-03-01,-9.99,books,novel\n2026-03-02,100,salary,\n"
    rows = parse_csv(text)
    assert len(rows) == 2
    assert rows[0].amount_cents == -999
    assert rows[0].month == "2026-03"
    assert rows[1].note == ""


def test_parse_rejects_a_bad_header():
    with pytest.raises(ValueError, match="expected header"):
        parse_csv("when,how much\n2026-03-01,5\n")
