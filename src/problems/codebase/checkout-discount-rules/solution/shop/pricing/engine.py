from dataclasses import dataclass

from shop.cart import Cart
from shop.pricing.rules.base import Rule


@dataclass
class Receipt:
    subtotal_cents: int
    discounts: list[tuple[str, int]]  # (rule name, cents off), in the order applied
    total_cents: int


def price(cart: Cart, rules: list[Rule]) -> Receipt:
    """Apply every rule to the cart and return the receipt."""
    subtotal = cart.subtotal_cents()
    running = subtotal
    discounts = []
    # sorted is stable, so rules with the same priority keep their list order.
    for rule in sorted(rules, key=lambda rule: rule.priority):
        amount = min(rule.discount(cart, running), running)
        if amount:
            discounts.append((rule.name, amount))
            running -= amount
    return Receipt(subtotal, discounts, running)
