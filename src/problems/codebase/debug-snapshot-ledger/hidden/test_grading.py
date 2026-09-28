from ledger.ledger import Ledger
from ledger.statement import render_statement


def session():
    ledger = Ledger()
    ledger.post("salary", 3200)
    ledger.snapshot("start")
    ledger.post("rent", -900)
    ledger.post("food", -120)
    return ledger


def test_snapshot_is_not_changed_by_later_posts():
    ledger = session()
    ledger.restore("start")
    assert ledger.entries() == ["salary"]


def test_restore_puts_the_balance_back():
    ledger = session()
    assert ledger.restore("start") == 3200
    assert ledger.balance() == 3200


def test_restore_twice():
    ledger = session()
    ledger.restore("start")
    ledger.post("gift", 50)
    assert ledger.restore("start") == 3200
    assert ledger.entries() == ["salary"]


def test_two_snapshots():
    ledger = session()
    ledger.snapshot("after-bills")
    ledger.post("bonus", 500)
    assert ledger.restore("start") == 3200
    assert ledger.restore("after-bills") == 2180
    assert ledger.entries() == ["salary", "rent", "food"]


def test_snapshot_again_replaces_it():
    ledger = session()
    assert ledger.snapshot("start") == 3
    ledger.post("bonus", 500)
    assert ledger.restore("start") == 2180
    assert ledger.names() == ["start"]


def test_restore_right_after_snapshot():
    ledger = Ledger()
    ledger.post("a", 5)
    ledger.snapshot("s")
    assert ledger.restore("s") == 5
    assert ledger.entries() == ["a"]


def test_unknown_snapshot_changes_nothing():
    ledger = session()
    assert ledger.restore("nope") == 2180
    assert ledger.entries() == ["salary", "rent", "food"]


def test_undo_on_empty_ledger():
    ledger = Ledger()
    assert ledger.undo_last() is False
    assert ledger.balance() == 0


def test_undo_until_empty():
    ledger = Ledger()
    ledger.post("a", 10)
    assert ledger.undo_last() is True
    assert ledger.undo_last() is False
    assert ledger.entries() == []


def test_posts_only():
    ledger = Ledger()
    for amount in [100, -30, 7]:
        ledger.post("x", amount)
    assert ledger.balance() == 77


def test_statement_after_restore():
    ledger = session()
    ledger.restore("start")
    assert render_statement(ledger) == "Statement\n  salary\nBalance: 3200"
