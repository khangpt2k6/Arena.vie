"""Checkout: turn a cart into a quote, then charge for it."""

from dataclasses import dataclass

from shop.payments import charge
from shop.tax import tax_for

SHIPPING_FLAT_CENTS = 499
FREE_SHIPPING_OVER_CENTS = 5000


@dataclass
class Quote:
    subtotal_cents: int
    shipping_cents: int
    tax_cents: int

    @property
    def total_cents(self):
        return self.subtotal_cents + self.shipping_cents + self.tax_cents


def subtotal(cart):
    return sum(line.unit_price_cents * line.quantity for line in cart.lines)


def shipping(subtotal_cents):
    if subtotal_cents >= FREE_SHIPPING_OVER_CENTS:
        return 0
    return SHIPPING_FLAT_CENTS


def quote(cart, region):
    sub = subtotal(cart)
    return Quote(
        subtotal_cents=sub,
        shipping_cents=shipping(sub),
        tax_cents=tax_for(sub, region),
    )


def checkout(cart, region, card_token):
    q = quote(cart, region)
    receipt = charge(card_token, q.total_cents)
    return {"total_cents": q.total_cents, "receipt_id": receipt.id}
