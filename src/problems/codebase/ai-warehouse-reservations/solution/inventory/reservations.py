from inventory.allocation import check_line, plan_allocation
from inventory.errors import (
    BackorderPending,
    InventoryError,
    ReservationClosed,
    ReservationExpired,
    ReservationNotFound,
    UnknownWarehouse,
)
from inventory.ledger import StockLedger
from inventory.models import (
    ACTIVE,
    BACKORDERED,
    COMMITTED,
    EXPIRED,
    RELEASED,
    Allocation,
    Reservation,
    Warehouse,
)

DEFAULT_TTL = 15 * 60   # seconds a hold lasts before expire_due() takes it back


class ReservationService:
    """Holds stock for orders until they ship, are cancelled or time out."""

    def __init__(self, ledger: StockLedger, warehouses: list[Warehouse], clock):
        self.ledger = ledger
        self.warehouses = warehouses
        self.clock = clock
        # Every reservation ever made, by id. Dicts keep insertion order, so
        # iterating this walks reservations in the order they were made.
        self._reservations: dict[str, Reservation] = {}

    def reserve(
        self,
        order_id: str,
        lines: list[tuple[str, int]],
        ttl: int = DEFAULT_TTL,
        backorder: bool = False,
    ) -> Reservation:
        """Hold stock for every (sku, qty) line of an order, or for none of them.

        Lines are planned and held one after another, so a later line sees
        what the earlier ones took. If any line fails, the ledger goes back
        to how it was and the error propagates. With `backorder`, a line that
        is short holds what there is and owes the rest.
        """
        snapshot = self.ledger.snapshot()
        allocations = []
        owed: dict[str, int] = {}
        try:
            for sku, qty in lines:
                take = qty
                if backorder:
                    # A bad line is still an error, backorder or not.
                    check_line(self.ledger, sku, qty)
                    take = min(qty, self.ledger.total_available(sku))
                    if take < qty:
                        owed[sku] = owed.get(sku, 0) + qty - take
                if take == 0:
                    continue
                # The part that can be held follows the same rules as any line.
                for allocation in plan_allocation(self.ledger, self.warehouses, sku, take):
                    self.ledger.hold(allocation.warehouse, allocation.sku, allocation.qty)
                    allocations.append(allocation)
        except InventoryError:
            self.ledger.restore(snapshot)
            raise

        now = self.clock.now()
        reservation = Reservation(
            id=f"R{len(self._reservations) + 1}",
            order_id=order_id,
            allocations=allocations,
            created_at=now,
            expires_at=now + ttl,
            status=BACKORDERED if owed else ACTIVE,
            ttl=ttl,
            backorders=owed,
        )
        self._reservations[reservation.id] = reservation
        return reservation

    def get(self, reservation_id: str) -> Reservation:
        return self._find(reservation_id)

    def release(self, reservation_id: str) -> None:
        """The order was cancelled. "Stage 2" in README.md has the rules."""
        reservation = self._find(reservation_id)
        self._require_open(reservation)
        self._return_holds(reservation)
        # A released reservation no longer owes anything, so it drops out of
        # backorders() through its status.
        reservation.status = RELEASED

    def commit(self, reservation_id: str) -> None:
        """The order shipped. "Stage 2" in README.md has the rules."""
        reservation = self._find(reservation_id)
        self._require_open(reservation)
        if reservation.status == BACKORDERED:
            raise BackorderPending(reservation.id)
        if reservation.is_expired(self.clock.now()):
            # Too late to ship. The stock goes back before the error, so a
            # caller that gives up leaves nothing held.
            self._return_holds(reservation)
            reservation.status = EXPIRED
            raise ReservationExpired(reservation.id)
        for allocation in reservation.allocations:
            self.ledger.ship(allocation.warehouse, allocation.sku, allocation.qty)
        reservation.status = COMMITTED

    def expire_due(self) -> list[str]:
        """Take back every lapsed hold. "Stage 2" in README.md has the rules."""
        now = self.clock.now()
        expired = []
        # Backordered reservations do not lapse, so only active ones are checked.
        for reservation in self._reservations.values():
            if reservation.status == ACTIVE and reservation.is_expired(now):
                self._return_holds(reservation)
                reservation.status = EXPIRED
                expired.append(reservation.id)
        return expired

    def backorders(self, sku: str) -> list[tuple[str, int]]:
        """(reservation id, units owed) for `sku`, oldest reservation first."""
        return [
            (reservation.id, reservation.backorders[sku])
            for reservation in self._reservations.values()
            if reservation.status == BACKORDERED and sku in reservation.backorders
        ]

    def restock(self, warehouse: str, sku: str, qty: int) -> list[str]:
        """New stock arrives at `warehouse`. "Stage 3" in README.md has the rules."""
        if warehouse not in {known.code for known in self.warehouses}:
            raise UnknownWarehouse(warehouse)
        self.ledger.add_stock(warehouse, sku, qty)

        filled = []
        for reservation_id, owed in self.backorders(sku):
            available = self.ledger.available(warehouse, sku)
            if available == 0:
                break
            take = min(owed, available)
            reservation = self._reservations[reservation_id]
            self.ledger.hold(warehouse, sku, take)
            reservation.allocations.append(Allocation(warehouse, sku, take))
            if take == owed:
                del reservation.backorders[sku]
            else:
                reservation.backorders[sku] = owed - take
            if not reservation.backorders:
                # Fully covered: the hold starts now, with the ttl it was made with.
                reservation.status = ACTIVE
                reservation.expires_at = self.clock.now() + reservation.ttl
            filled.append(reservation_id)
        return filled

    def _find(self, reservation_id: str) -> Reservation:
        reservation = self._reservations.get(reservation_id)
        if reservation is None:
            raise ReservationNotFound(reservation_id)
        return reservation

    def _require_open(self, reservation: Reservation) -> None:
        """Raise ReservationClosed unless the reservation still holds stock."""
        if reservation.status not in (ACTIVE, BACKORDERED):
            raise ReservationClosed(f"{reservation.id} is {reservation.status}")

    def _return_holds(self, reservation: Reservation) -> None:
        """Give every unit `reservation` holds back to the ledger."""
        for allocation in reservation.allocations:
            self.ledger.unhold(allocation.warehouse, allocation.sku, allocation.qty)
