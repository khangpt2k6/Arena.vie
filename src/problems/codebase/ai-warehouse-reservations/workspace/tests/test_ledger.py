from inventory.ledger import StockLedger
from inventory.loader import load_stock, load_warehouses


def levels(ledger, warehouse, sku):
    return (ledger.on_hand(warehouse, sku), ledger.held(warehouse, sku), ledger.available(warehouse, sku))


def test_stage1_hold_and_unhold():
    ledger = StockLedger()
    ledger.add_stock("EWR", "MUG-01", 5)
    ledger.hold("EWR", "MUG-01", 3)
    assert levels(ledger, "EWR", "MUG-01") == (5, 3, 2)
    ledger.unhold("EWR", "MUG-01", 2)
    assert levels(ledger, "EWR", "MUG-01") == (5, 1, 4)


def test_stage1_loader_adds_up_bins():
    ledger = load_stock("data/stock.csv", load_warehouses("data/warehouses.json"))
    assert ledger.on_hand("EWR", "MUG-01") == 6
    assert ledger.total_available("MUG-01") == 19


def test_stage2_ship_takes_stock_off_the_shelf():
    ledger = StockLedger()
    ledger.add_stock("EWR", "MUG-01", 5)
    ledger.hold("EWR", "MUG-01", 3)
    ledger.ship("EWR", "MUG-01", 2)
    assert levels(ledger, "EWR", "MUG-01") == (3, 1, 2)
