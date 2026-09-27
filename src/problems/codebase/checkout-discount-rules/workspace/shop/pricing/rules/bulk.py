from shop.cart import Cart
from shop.pricing.rules.base import Rule


class BulkDiscount(Rule):
    """`cents_off_each` off every unit of `sku` once at least `min_qty` are bought."""

    name = "bulk"

    def __init__(self, sku: str, min_qty: int, cents_off_each: int, priority: int = 100):
        super().__init__(priority)
        self.sku = sku
        self.min_qty = min_qty
        self.cents_off_each = cents_off_each

    def discount(self, cart: Cart, running_cents: int) -> int:
        qty = cart.quantity(self.sku)
        if qty < self.min_qty:
            return 0
        return qty * self.cents_off_each
