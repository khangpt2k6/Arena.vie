from dataclasses import replace

from inventory.errors import InsufficientStock, InvalidQuantity
from inventory.models import StockLevel


class StockLedger:
    """On hand and held quantities for every (warehouse, sku) pair.

    Nothing outside this class touches a StockLevel. `held` is stock still on
    the shelf but promised to a reservation, and `available` is what is left
    to promise.
    """

    def __init__(self):
        self._levels: dict[tuple[str, str], StockLevel] = {}

    # Reading

    def knows(self, sku: str) -> bool:
        """Whether any warehouse has ever stocked `sku`."""
        return any(key[1] == sku for key in self._levels)

    def on_hand(self, warehouse: str, sku: str) -> int:
        return self._peek(warehouse, sku).on_hand

    def held(self, warehouse: str, sku: str) -> int:
        return self._peek(warehouse, sku).held

    def available(self, warehouse: str, sku: str) -> int:
        return self._peek(warehouse, sku).available

    def total_available(self, sku: str) -> int:
        return sum(level.available for key, level in self._levels.items() if key[1] == sku)

    # Changing

    def add_stock(self, warehouse: str, sku: str, qty: int) -> None:
        """New units arrive on the shelves."""
        if qty <= 0:
            raise InvalidQuantity(f"cannot add {qty} of {sku}")
        self._level(warehouse, sku).on_hand += qty

    def hold(self, warehouse: str, sku: str, qty: int) -> None:
        """Promise `qty` units to a reservation. They stay on the shelf."""
        if qty <= 0:
            raise InvalidQuantity(f"cannot hold {qty} of {sku}")
        available = self.available(warehouse, sku)
        if qty > available:
            raise InsufficientStock(sku, qty, available)
        self._level(warehouse, sku).held += qty

    def unhold(self, warehouse: str, sku: str, qty: int) -> None:
        """Take back a promise. The units become available again."""
        if qty <= 0 or qty > self.held(warehouse, sku):
            raise InvalidQuantity(f"cannot unhold {qty} of {sku} in {warehouse}")
        self._level(warehouse, sku).held -= qty

    def ship(self, warehouse: str, sku: str, qty: int) -> None:
        """Held units leave the building. "Stage 2" in README.md has the rules."""
        if qty <= 0 or qty > self.held(warehouse, sku):
            raise InvalidQuantity(f"cannot ship {qty} of {sku} from {warehouse}")
        level = self._level(warehouse, sku)
        level.held -= qty
        level.on_hand -= qty

    # All or nothing

    def snapshot(self) -> dict[tuple[str, str], StockLevel]:
        """Every level as it is now.

        Later changes to the ledger never show up in a snapshot, so the same
        snapshot can be restored more than once.
        """
        # StockLevel is mutable, so copying the dict alone would share every
        # level with the ledger. Copy the levels too.
        return {key: replace(level) for key, level in self._levels.items()}

    def restore(self, snapshot: dict[tuple[str, str], StockLevel]) -> None:
        """Put every level back to how it was when `snapshot` was taken."""
        # Copy again, or the next hold would change the snapshot itself.
        self._levels = {key: replace(level) for key, level in snapshot.items()}

    def _peek(self, warehouse: str, sku: str) -> StockLevel:
        """The level for reading. A pair never stocked reads as zero."""
        return self._levels.get((warehouse, sku), StockLevel())

    def _level(self, warehouse: str, sku: str) -> StockLevel:
        """The level for writing, created on first use."""
        return self._levels.setdefault((warehouse, sku), StockLevel())
