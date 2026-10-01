import pytest

from inventory.clock import ManualClock
from inventory.errors import InsufficientStock
from inventory.loader import load_stock, load_warehouses
from inventory.models import Allocation
from inventory.reservations import ReservationService


def build():
    """The service over data/, the way main.py runs it, with a clock the test controls."""
    warehouses = load_warehouses("data/warehouses.json")
    ledger = load_stock("data/stock.csv", warehouses)
    clock = ManualClock()
    return ReservationService(ledger, warehouses, clock), ledger, clock


def test_stage1_one_warehouse_covers_the_order():
    service, ledger, _clock = build()
    reservation = service.reserve("O-1041", [("MUG-01", 8)])
    # Newark ranks first but has 6. Chicago can send all 8 in one shipment.
    assert reservation.allocations == [Allocation("ORD", "MUG-01", 8)]
    assert ledger.held("ORD", "MUG-01") == 8


def test_stage1_failed_reservation_holds_nothing():
    service, ledger, _clock = build()
    with pytest.raises(InsufficientStock):
        service.reserve("O-1042", [("MUG-01", 3), ("TEE-M", 50)])
    assert ledger.held("EWR", "MUG-01") == 0
    assert ledger.total_available("MUG-01") == 19


def test_stage2_release_returns_the_stock():
    service, ledger, _clock = build()
    reservation = service.reserve("O-1", [("MUG-01", 8)])
    service.release(reservation.id)
    assert service.get(reservation.id).status == "released"
    assert ledger.available("ORD", "MUG-01") == 10


def test_stage2_commit_ships_the_stock():
    service, ledger, _clock = build()
    reservation = service.reserve("O-1", [("CAP-01", 5)])
    service.commit(reservation.id)
    assert service.get(reservation.id).status == "committed"
    assert (ledger.on_hand("ORD", "CAP-01"), ledger.held("ORD", "CAP-01")) == (7, 0)


def test_stage2_expire_due_takes_back_lapsed_holds():
    service, ledger, clock = build()
    reservation = service.reserve("O-1", [("CAP-01", 5)], ttl=60)
    clock.advance(59)
    assert service.expire_due() == []
    clock.advance(1)
    assert service.expire_due() == [reservation.id]
    assert ledger.available("ORD", "CAP-01") == 12
