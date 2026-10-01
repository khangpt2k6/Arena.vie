from inventory.allocation import plan_allocation
from inventory.errors import InventoryError, ReservationClosed, ReservationNotFound
from inventory.ledger import StockLedger
from inventory.models import ACTIVE, Reservation, Warehouse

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

    def reserve(self, order_id: str, lines: list[tuple[str, int]], ttl: int = DEFAULT_TTL) -> Reservation:
        """Hold stock for every (sku, qty) line of an order, or for none of them.

        Lines are planned and held one after another, so a later line sees
        what the earlier ones took. If any line fails, the ledger goes back
        to how it was and the error propagates.
        """
        snapshot = self.ledger.snapshot()
        allocations = []
        try:
            for sku, qty in lines:
                for allocation in plan_allocation(self.ledger, self.warehouses, sku, qty):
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
        )
        self._reservations[reservation.id] = reservation
        return reservation

    def get(self, reservation_id: str) -> Reservation:
        return self._find(reservation_id)

    def release(self, reservation_id: str) -> None:
        """The order was cancelled. "Stage 2" in README.md has the rules."""
        # TODO(stage 2)
        raise NotImplementedError

    def commit(self, reservation_id: str) -> None:
        """The order shipped. "Stage 2" in README.md has the rules."""
        # TODO(stage 2)
        raise NotImplementedError

    def expire_due(self) -> list[str]:
        """Take back every lapsed hold. "Stage 2" in README.md has the rules."""
        # TODO(stage 2)
        raise NotImplementedError

    def _find(self, reservation_id: str) -> Reservation:
        reservation = self._reservations.get(reservation_id)
        if reservation is None:
            raise ReservationNotFound(reservation_id)
        return reservation

    def _require_open(self, reservation: Reservation) -> None:
        """Raise ReservationClosed unless the reservation still holds stock."""
        if reservation.status != ACTIVE:
            raise ReservationClosed(f"{reservation.id} is {reservation.status}")

    def _return_holds(self, reservation: Reservation) -> None:
        """Give every unit `reservation` holds back to the ledger."""
        for allocation in reservation.allocations:
            self.ledger.unhold(allocation.warehouse, allocation.sku, allocation.qty)
