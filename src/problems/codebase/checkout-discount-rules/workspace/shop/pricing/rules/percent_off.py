from shop.cart import Cart
from shop.pricing.rules.base import Rule


class PercentOff(Rule):
    """Take `percent` off the running total, rounded down to whole cents.

    Only applies when the cart's subtotal is at least `min_subtotal_cents`.
    """

    name = "percent_off"

    def __init__(self, percent: int, min_subtotal_cents: int = 0, priority: int = 100):
        super().__init__(priority)
        self.percent = percent
        self.min_subtotal_cents = min_subtotal_cents

    def discount(self, cart: Cart, running_cents: int) -> int:
        if cart.subtotal_cents() < self.min_subtotal_cents:
            return 0
        return running_cents * self.percent // 100
