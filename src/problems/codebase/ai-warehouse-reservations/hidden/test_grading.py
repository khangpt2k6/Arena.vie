import pytest

from inventory.allocation import plan_allocation
from inventory.clock import ManualClock
from inventory.errors import (
    InsufficientStock,
    InvalidQuantity,
    InventoryError,
    ReservationClosed,
    ReservationExpired,
    ReservationNotFound,
    UnknownSku,
    UnknownWarehouse,
)
from inventory.ledger import StockLedger
from inventory.models import Allocation, Warehouse
from inventory.reservations import ReservationService

WAREHOUSES = [Warehouse("EWR", "Newark", 1), Warehouse("ORD", "Chicago", 2), Warehouse("DFW", "Dallas", 2)]

# The same stock as data/stock.csv: MUG-01 is 6 + 10 + 3 = 19, TEE-M is 13.
STOCK = {
    ("EWR", "MUG-01"): 6,
    ("ORD", "MUG-01"): 10,
    ("DFW", "MUG-01"): 3,
    ("EWR", "TEE-M"): 5,
    ("DFW", "TEE-M"): 8,
    ("ORD", "CAP-01"): 12,
}


def build(stock=None, start=0):
    ledger = StockLedger()
    for (warehouse, sku), qty in (STOCK if stock is None else stock).items():
        ledger.add_stock(warehouse, sku, qty)
    clock = ManualClock(start)
    return ReservationService(ledger, WAREHOUSES, clock), ledger, clock


def levels(ledger, sku):
    """(on hand, held) in every warehouse, in a fixed order."""
    return [(ledger.on_hand(code, sku), ledger.held(code, sku)) for code in ("EWR", "ORD", "DFW")]


# Stage 1: the rollback bug


def test_stage1_snapshot_does_not_follow_the_ledger():
    _service, ledger, _clock = build()
    snapshot = ledger.snapshot()
    ledger.hold("EWR", "MUG-01", 4)
    ledger.add_stock("EWR", "MUG-01", 2)
    assert (snapshot[("EWR", "MUG-01")].on_hand, snapshot[("EWR", "MUG-01")].held) == (6, 0)


def test_stage1_a_snapshot_can_be_restored_twice():
    _service, ledger, _clock = build()
    snapshot = ledger.snapshot()
    ledger.hold("EWR", "MUG-01", 4)
    ledger.restore(snapshot)
    assert levels(ledger, "MUG-01") == [(6, 0), (10, 0), (3, 0)]
    ledger.hold("EWR", "MUG-01", 5)
    ledger.add_stock("ORD", "MUG-01", 1)
    ledger.restore(snapshot)
    assert levels(ledger, "MUG-01") == [(6, 0), (10, 0), (3, 0)]


def test_stage1_failed_split_reservation_touches_nothing():
    service, ledger, _clock = build()
    with pytest.raises(InsufficientStock):
        # 12 mugs is a three way split. The tees then fail.
        service.reserve("O-1", [("MUG-01", 12), ("TEE-M", 14)])
    assert levels(ledger, "MUG-01") == [(6, 0), (10, 0), (3, 0)]
    assert levels(ledger, "TEE-M") == [(5, 0), (0, 0), (8, 0)]


def test_stage1_unknown_sku_rolls_back_too():
    service, ledger, _clock = build()
    with pytest.raises(UnknownSku):
        service.reserve("O-1", [("CAP-01", 4), ("NOPE", 1)])
    assert ledger.available("ORD", "CAP-01") == 12


def test_stage1_rollback_keeps_earlier_reservations():
    service, ledger, _clock = build()
    kept = service.reserve("O-1", [("MUG-01", 8)])
    with pytest.raises(InsufficientStock):
        service.reserve("O-2", [("MUG-01", 5), ("TEE-M", 20)])
    assert levels(ledger, "MUG-01") == [(6, 0), (10, 8), (3, 0)]
    # A failed reservation does not use up an id.
    assert service.reserve("O-3", [("CAP-01", 1)]).id == "R2"
    assert service.get(kept.id).allocations == [Allocation("ORD", "MUG-01", 8)]


def test_stage1_allocation_rules():
    _service, ledger, _clock = build()
    # Equal ranks go A to Z by code, so Dallas comes before Chicago.
    assert plan_allocation(ledger, WAREHOUSES, "MUG-01", 3) == [Allocation("EWR", "MUG-01", 3)]
    assert plan_allocation(ledger, WAREHOUSES, "MUG-01", 7) == [Allocation("ORD", "MUG-01", 7)]
    assert plan_allocation(ledger, WAREHOUSES, "MUG-01", 12) == [
        Allocation("EWR", "MUG-01", 6),
        Allocation("DFW", "MUG-01", 3),
        Allocation("ORD", "MUG-01", 3),
    ]


# Stage 2: release, commit, expire


def test_stage2_ship_rules():
    ledger = StockLedger()
    ledger.add_stock("EWR", "MUG-01", 5)
    ledger.hold("EWR", "MUG-01", 3)
    with pytest.raises(InvalidQuantity):
        ledger.ship("EWR", "MUG-01", 4)
    with pytest.raises(InvalidQuantity):
        ledger.ship("EWR", "MUG-01", 0)
    ledger.ship("EWR", "MUG-01", 3)
    assert (ledger.on_hand("EWR", "MUG-01"), ledger.held("EWR", "MUG-01")) == (2, 0)


def test_stage2_release_a_split_reservation():
    service, ledger, _clock = build()
    reservation = service.reserve("O-1", [("MUG-01", 12), ("CAP-01", 2)])
    service.release(reservation.id)
    assert service.get(reservation.id).status == "released"
    assert levels(ledger, "MUG-01") == [(6, 0), (10, 0), (3, 0)]
    assert ledger.available("ORD", "CAP-01") == 12


def test_stage2_release_twice_is_closed():
    service, _ledger, _clock = build()
    reservation = service.reserve("O-1", [("MUG-01", 2)])
    service.release(reservation.id)
    with pytest.raises(ReservationClosed):
        service.release(reservation.id)
    with pytest.raises(ReservationClosed):
        service.commit(reservation.id)


def test_stage2_unknown_ids():
    service, _ledger, _clock = build()
    for action in (service.release, service.commit):
        with pytest.raises(ReservationNotFound):
            action("R404")


def test_stage2_a_lapsed_hold_can_still_be_released():
    service, ledger, clock = build()
    reservation = service.reserve("O-1", [("CAP-01", 3)], ttl=60)
    clock.advance(120)
    service.release(reservation.id)
    assert service.get(reservation.id).status == "released"
    assert ledger.available("ORD", "CAP-01") == 12
    assert service.expire_due() == []


def test_stage2_commit_ships_every_allocation():
    service, ledger, _clock = build()
    reservation = service.reserve("O-1", [("MUG-01", 12)])
    service.commit(reservation.id)
    assert service.get(reservation.id).status == "committed"
    assert levels(ledger, "MUG-01") == [(0, 0), (7, 0), (0, 0)]
    with pytest.raises(ReservationClosed):
        service.commit(reservation.id)
    with pytest.raises(ReservationClosed):
        service.release(reservation.id)


def test_stage2_commit_one_second_before_expiry():
    service, ledger, clock = build()
    reservation = service.reserve("O-1", [("CAP-01", 3)], ttl=60)
    clock.advance(59)
    service.commit(reservation.id)
    assert (ledger.on_hand("ORD", "CAP-01"), ledger.held("ORD", "CAP-01")) == (9, 0)


def test_stage2_commit_at_expiry_gives_the_stock_back():
    service, ledger, clock = build(start=1000)
    reservation = service.reserve("O-1", [("CAP-01", 3)], ttl=60)
    clock.advance(60)
    with pytest.raises(ReservationExpired):
        service.commit(reservation.id)
    assert service.get(reservation.id).status == "expired"
    assert (ledger.on_hand("ORD", "CAP-01"), ledger.held("ORD", "CAP-01")) == (12, 0)
    with pytest.raises(ReservationClosed):
        service.commit(reservation.id)
    assert service.expire_due() == []


def test_stage2_expire_due_lists_ids_in_the_order_made():
    service, ledger, clock = build({("ORD", "CAP-01"): 50})
    # Later reservations get shorter holds, so expiry order is the reverse of
    # creation order, and R10 and R11 sort before R2 as strings.
    ids = [service.reserve(f"O-{n}", [("CAP-01", 1)], ttl=600 - n * 10).id for n in range(1, 12)]
    assert ids[-1] == "R11"
    clock.advance(600)
    assert service.expire_due() == ids
    assert ledger.held("ORD", "CAP-01") == 0
    assert service.expire_due() == []


def test_stage2_expire_due_skips_closed_and_live_holds():
    service, ledger, clock = build()
    released = service.reserve("O-1", [("CAP-01", 1)], ttl=10)
    committed = service.reserve("O-2", [("CAP-01", 1)], ttl=10)
    lapsing = service.reserve("O-3", [("CAP-01", 1)], ttl=10)
    live = service.reserve("O-4", [("CAP-01", 1)], ttl=11)
    service.release(released.id)
    service.commit(committed.id)
    clock.advance(10)
    assert service.expire_due() == [lapsing.id]
    assert service.get(live.id).status == "active"
    assert (ledger.on_hand("ORD", "CAP-01"), ledger.held("ORD", "CAP-01")) == (11, 1)


# Stage 3: backorders


def test_stage3_without_backorder_nothing_changes():
    service, ledger, _clock = build()
    with pytest.raises(InsufficientStock):
        service.reserve("O-1", [("MUG-01", 20)], backorder=False)
    with pytest.raises(InvalidQuantity):
        service.reserve("O-1", [("MUG-01", 2), ("TEE-M", 0)])
    assert levels(ledger, "MUG-01") == [(6, 0), (10, 0), (3, 0)]


def test_stage3_covered_order_is_simply_active():
    service, _ledger, _clock = build()
    reservation = service.reserve("O-1", [("MUG-01", 8)], backorder=True)
    assert reservation.status == "active"
    assert reservation.backorders == {}
    assert reservation.allocations == [Allocation("ORD", "MUG-01", 8)]
    assert service.backorders("MUG-01") == []


def test_stage3_the_held_part_follows_the_allocation_rules():
    service, ledger, _clock = build()
    reservation = service.reserve("O-1", [("MUG-01", 20), ("CAP-01", 2)], backorder=True)
    assert reservation.status == "backordered"
    assert reservation.allocations == [
        Allocation("EWR", "MUG-01", 6),
        Allocation("DFW", "MUG-01", 3),
        Allocation("ORD", "MUG-01", 10),
        Allocation("ORD", "CAP-01", 2),
    ]
    assert reservation.backorders == {"MUG-01": 1}
    assert ledger.total_available("MUG-01") == 0


def test_stage3_nothing_available_owes_everything():
    service, ledger, _clock = build({("EWR", "MUG-01"): 2})
    service.reserve("O-1", [("MUG-01", 2)])
    reservation = service.reserve("O-2", [("MUG-01", 4)], backorder=True)
    assert (reservation.status, reservation.allocations) == ("backordered", [])
    assert service.backorders("MUG-01") == [("R2", 4)]
    assert ledger.held("EWR", "MUG-01") == 2


def test_stage3_bad_lines_still_raise_and_roll_back():
    service, ledger, _clock = build()
    with pytest.raises(UnknownSku):
        service.reserve("O-1", [("MUG-01", 30), ("NOPE", 1)], backorder=True)
    with pytest.raises(InvalidQuantity):
        service.reserve("O-1", [("MUG-01", 30), ("TEE-M", 0)], backorder=True)
    assert levels(ledger, "MUG-01") == [(6, 0), (10, 0), (3, 0)]
    assert service.backorders("MUG-01") == []


def test_stage3_restock_fills_oldest_first_and_partially():
    service, ledger, _clock = build({("EWR", "MUG-01"): 1})
    first = service.reserve("O-1", [("MUG-01", 5)], backorder=True)
    second = service.reserve("O-2", [("MUG-01", 8)], backorder=True)
    third = service.reserve("O-3", [("MUG-01", 2)], backorder=True)
    assert service.backorders("MUG-01") == [(first.id, 4), (second.id, 8), (third.id, 2)]

    assert service.restock("DFW", "MUG-01", 10) == [first.id, second.id]
    assert service.backorders("MUG-01") == [(second.id, 2), (third.id, 2)]
    assert service.get(first.id).allocations == [Allocation("EWR", "MUG-01", 1), Allocation("DFW", "MUG-01", 4)]
    assert service.get(second.id).allocations == [Allocation("DFW", "MUG-01", 6)]
    assert service.get(second.id).status == "backordered"
    assert (ledger.on_hand("DFW", "MUG-01"), ledger.held("DFW", "MUG-01")) == (10, 10)


def test_stage3_restock_fills_only_from_its_own_warehouse():
    service, ledger, _clock = build({("EWR", "MUG-01"): 2})
    waiting = service.reserve("O-1", [("MUG-01", 5)], backorder=True)
    # Stock sitting in another warehouse does not fill a backorder on its own,
    # and a restock somewhere else does not reach for it either.
    ledger.add_stock("ORD", "MUG-01", 9)
    assert service.backorders("MUG-01") == [(waiting.id, 3)]
    assert service.restock("EWR", "MUG-01", 1) == [waiting.id]
    assert service.backorders("MUG-01") == [(waiting.id, 2)]
    assert service.get(waiting.id).allocations[-1] == Allocation("EWR", "MUG-01", 1)
    assert ledger.held("ORD", "MUG-01") == 0


def test_stage3_release_does_not_fill_backorders():
    service, ledger, _clock = build({("EWR", "MUG-01"): 3})
    holder = service.reserve("O-1", [("MUG-01", 3)])
    waiting = service.reserve("O-2", [("MUG-01", 2)], backorder=True)
    service.release(holder.id)
    assert service.backorders("MUG-01") == [(waiting.id, 2)]
    assert ledger.available("EWR", "MUG-01") == 3
    # The next restock picks it up, from the stock already there plus the new unit.
    assert service.restock("EWR", "MUG-01", 1) == [waiting.id]
    assert service.get(waiting.id).status == "active"
    assert ledger.available("EWR", "MUG-01") == 2


def test_stage3_restock_without_backorders():
    service, ledger, _clock = build()
    assert service.restock("ORD", "TEE-M", 4) == []
    assert ledger.available("ORD", "TEE-M") == 4
    assert service.restock("EWR", "NEW-SKU", 2) == []
    assert ledger.available("EWR", "NEW-SKU") == 2


def test_stage3_restock_errors():
    service, ledger, _clock = build()
    with pytest.raises(UnknownWarehouse):
        service.restock("SEA", "MUG-01", 5)
    with pytest.raises(InvalidQuantity):
        service.restock("EWR", "MUG-01", 0)
    assert ledger.on_hand("EWR", "MUG-01") == 6


def test_stage3_hold_starts_over_when_the_last_backorder_fills():
    service, _ledger, clock = build({("EWR", "MUG-01"): 1, ("EWR", "TEE-M"): 1}, start=100)
    reservation = service.reserve("O-1", [("MUG-01", 2), ("TEE-M", 3)], ttl=300, backorder=True)
    assert reservation.backorders == {"MUG-01": 1, "TEE-M": 2}
    clock.advance(1000)
    # Backordered reservations do not lapse.
    assert service.expire_due() == []
    service.restock("ORD", "MUG-01", 5)
    assert (service.get(reservation.id).status, service.get(reservation.id).backorders) == (
        "backordered",
        {"TEE-M": 2},
    )
    clock.advance(50)
    service.restock("DFW", "TEE-M", 2)
    filled = service.get(reservation.id)
    assert (filled.status, filled.backorders, filled.expires_at) == ("active", {}, 1450)
    clock.advance(299)
    assert service.expire_due() == []
    clock.advance(1)
    assert service.expire_due() == [reservation.id]


def test_stage3_backordered_reservation_cannot_ship():
    from inventory.errors import BackorderPending

    assert issubclass(BackorderPending, InventoryError)
    service, ledger, clock = build({("EWR", "MUG-01"): 1})
    reservation = service.reserve("O-1", [("MUG-01", 3)], ttl=60, backorder=True)
    clock.advance(500)
    with pytest.raises(BackorderPending):
        service.commit(reservation.id)
    assert service.get(reservation.id).status == "backordered"
    assert (ledger.on_hand("EWR", "MUG-01"), ledger.held("EWR", "MUG-01")) == (1, 1)


def test_stage3_releasing_a_backorder_leaves_the_queue():
    service, ledger, _clock = build({("EWR", "MUG-01"): 1})
    first = service.reserve("O-1", [("MUG-01", 3)], backorder=True)
    second = service.reserve("O-2", [("MUG-01", 2)], backorder=True)
    service.release(first.id)
    assert (service.get(first.id).status, service.get(first.id).backorders) == ("released", {})
    assert service.backorders("MUG-01") == [(second.id, 2)]
    assert ledger.held("EWR", "MUG-01") == 0
    assert service.restock("ORD", "MUG-01", 2) == [second.id]
    with pytest.raises(ReservationClosed):
        service.release(first.id)


def test_stage3_filled_backorder_ships_from_both_warehouses():
    service, ledger, _clock = build({("EWR", "MUG-01"): 2})
    reservation = service.reserve("O-1", [("MUG-01", 5)], backorder=True)
    service.restock("ORD", "MUG-01", 3)
    service.commit(reservation.id)
    assert levels(ledger, "MUG-01") == [(0, 0), (0, 0), (0, 0)]
    assert service.get(reservation.id).status == "committed"
