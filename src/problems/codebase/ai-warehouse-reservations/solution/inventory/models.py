from dataclasses import dataclass, field

# Reservation statuses. Active and backordered reservations hold stock.
ACTIVE = "active"
BACKORDERED = "backordered"
RELEASED = "released"
COMMITTED = "committed"
EXPIRED = "expired"


@dataclass(frozen=True)
class Warehouse:
    code: str
    name: str
    rank: int   # lower ships faster, so it is tried first


@dataclass
class StockLevel:
    """One SKU in one warehouse."""

    on_hand: int = 0   # physically on the shelves
    held: int = 0      # on the shelves, but promised to a reservation

    @property
    def available(self) -> int:
        return self.on_hand - self.held


@dataclass(frozen=True)
class Allocation:
    """`qty` units of `sku` held in `warehouse` for one reservation."""

    warehouse: str
    sku: str
    qty: int


@dataclass
class Reservation:
    id: str
    order_id: str
    allocations: list[Allocation]
    created_at: int
    expires_at: int
    status: str = ACTIVE
    ttl: int = 0                                              # seconds, as passed to reserve()
    backorders: dict[str, int] = field(default_factory=dict)  # sku to units still owed

    def is_expired(self, now: int) -> bool:
        """A hold lapses at expires_at itself, not a second later."""
        return now >= self.expires_at
