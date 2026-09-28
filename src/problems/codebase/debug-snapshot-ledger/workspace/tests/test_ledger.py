from ledger.ledger import Ledger


def test_post_keeps_a_running_balance():
    ledger = Ledger()
    assert ledger.post("salary", 3200) == 3200
    assert ledger.post("rent", -900) == 2300
    assert ledger.entries() == ["salary", "rent"]


def test_undo_removes_the_last_entry():
    ledger = Ledger()
    ledger.post("salary", 3200)
    ledger.post("rent", -900)
    assert ledger.undo_last() is True
    assert ledger.balance() == 3200


def test_names_in_the_order_first_saved():
    ledger = Ledger()
    ledger.snapshot("b")
    ledger.snapshot("a")
    ledger.snapshot("b")
    assert ledger.names() == ["b", "a"]


def test_restore_goes_back_to_the_snapshot():
    ledger = Ledger()
    ledger.post("salary", 3200)
    ledger.snapshot("month-start")
    ledger.post("rent", -900)
    assert ledger.restore("month-start") == 3200
    assert ledger.entries() == ["salary"]
