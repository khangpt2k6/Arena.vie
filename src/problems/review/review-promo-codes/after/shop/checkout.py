"""Checkout: turn a cart into a quote, then charge for it."""

from dataclasses import dataclass

from shop.payments import charge
from shop.promo import PromoError, discount_for, redeem
from shop.tax import tax_for

SHIPPING_FLAT_CENTS = 499
FREE_SHIPPING_OVER_CENTS = 5000


@dataclass
class Quote:
    subtotal_cents: int
    discount_cents: int
    shipping_cents: int
    tax_cents: int

    @property
    def total_cents(self):
        return (
            self.subtotal_cents
            - self.discount_cents
            + self.shipping_cents
            + self.tax_cents
        )


def subtotal(cart):
    return sum(line.unit_price_cents * line.quantity for line in cart.lines)


def shipping(subtotal_cents):
    if subtotal_cents >= FREE_SHIPPING_OVER_CENTS:
        return 0
    return SHIPPING_FLAT_CENTS


def quote(cart, region, promo_code=None):
    sub = subtotal(cart)
    discount = discount_for(promo_code, sub) if promo_code else 0
    return Quote(
        subtotal_cents=sub,
        discount_cents=discount,
        shipping_cents=shipping(sub),
        tax_cents=tax_for(sub - discount, region),
    )


def checkout(cart, region, card_token, promo_code=None):
    try:
        q = quote(cart, region, promo_code)
    except PromoError:
        q = quote(cart, region)
        promo_code = None

    receipt = charge(card_token, q.total_cents)
    if promo_code:
        redeem(promo_code)
    return {"total_cents": q.total_cents, "receipt_id": receipt.id}
