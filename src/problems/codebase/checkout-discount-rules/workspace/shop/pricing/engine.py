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
    discounts = []
    for rule in rules:
        amount = rule.discount(cart, subtotal)
        if amount:
            discounts.append((rule.name, amount))
    total = subtotal - sum(amount for _name, amount in discounts)
    return Receipt(subtotal, discounts, total)
