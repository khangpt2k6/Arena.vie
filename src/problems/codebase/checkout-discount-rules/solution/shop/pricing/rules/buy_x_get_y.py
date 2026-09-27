from shop.cart import Cart
from shop.pricing.rules.base import Rule


class BuyXGetY(Rule):
    """For every `buy + free` units of `sku`, `free` of them cost nothing."""

    name = "buy_x_get_y"

    def __init__(self, sku: str, buy: int, free: int, priority: int = 100):
        super().__init__(priority)
        self.sku = sku
        self.buy = buy
        self.free = free

    def discount(self, cart: Cart, running_cents: int) -> int:
        groups = cart.quantity(self.sku) // (self.buy + self.free)
        return groups * self.free * cart.unit_price(self.sku)
