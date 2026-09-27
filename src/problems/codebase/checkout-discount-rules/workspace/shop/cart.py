from dataclasses import dataclass


@dataclass(frozen=True)
class LineItem:
    sku: str
    unit_cents: int
    qty: int

    @property
    def total_cents(self) -> int:
        return self.unit_cents * self.qty


class Cart:
    """What the customer is buying. One line per sku."""

    def __init__(self):
        self._items: dict[str, LineItem] = {}

    def add(self, sku: str, unit_cents: int, qty: int = 1) -> None:
        existing = self._items.get(sku)
        if existing is not None:
            qty += existing.qty
        self._items[sku] = LineItem(sku, unit_cents, qty)

    def items(self) -> list[LineItem]:
        return list(self._items.values())

    def quantity(self, sku: str) -> int:
        item = self._items.get(sku)
        return item.qty if item is not None else 0

    def unit_price(self, sku: str) -> int:
        item = self._items.get(sku)
        return item.unit_cents if item is not None else 0

    def subtotal_cents(self) -> int:
        return sum(item.total_cents for item in self._items.values())
