import pytest

from inventory.clock import ManualClock
from inventory.ledger import StockLedger
from inventory.models import Allocation, Warehouse
from inventory.reservations import ReservationService

WAREHOUSES = [Warehouse("EWR", "Newark", 1), Warehouse("ORD", "Chicago", 2), Warehouse("DFW", "Dallas", 2)]


def build(stock):
    """A service over `stock`, a {(warehouse, sku): qty} dict."""
    ledger = StockLedger()
    for (warehouse, sku), qty in stock.items():
        ledger.add_stock(warehouse, sku, qty)
    clock = ManualClock()
    return ReservationService(ledger, WAREHOUSES, clock), ledger, clock


def test_stage3_short_order_is_backordered():
    service, ledger, _clock = build({("EWR", "MUG-01"): 2})
    reservation = service.reserve("O-1", [("MUG-01", 5)], backorder=True)
    assert reservation.status == "backordered"
    assert reservation.allocations == [Allocation("EWR", "MUG-01", 2)]
    assert service.backorders("MUG-01") == [(reservation.id, 3)]
    assert ledger.available("EWR", "MUG-01") == 0


def test_stage3_restock_fills_the_oldest_backorder_first():
    service, _ledger, _clock = build({("EWR", "MUG-01"): 1})
    first = service.reserve("O-1", [("MUG-01", 4)], backorder=True)
    second = service.reserve("O-2", [("MUG-01", 2)], backorder=True)
    assert service.restock("ORD", "MUG-01", 4) == [first.id, second.id]
    assert service.get(first.id).status == "active"
    assert service.backorders("MUG-01") == [(second.id, 1)]


def test_stage3_backordered_reservation_cannot_ship():
    from inventory.errors import BackorderPending

    service, _ledger, _clock = build({("EWR", "MUG-01"): 1})
    reservation = service.reserve("O-1", [("MUG-01", 3)], backorder=True)
    with pytest.raises(BackorderPending):
        service.commit(reservation.id)
    assert service.get(reservation.id).status == "backordered"
