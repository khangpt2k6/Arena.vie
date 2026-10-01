"""Promo codes: find one, check it still applies, and price the discount."""

from dataclasses import dataclass
from datetime import datetime

from shop import db

SELECT_PROMO = """
    SELECT code, percent_off, amount_off_cents, min_subtotal_cents,
           max_uses, uses, expires_at
    FROM promo_codes
    WHERE code = ?
"""


class PromoError(Exception):
    """The code cannot be used on this order. The message says why."""


@dataclass
class Promo:
    code: str
    percent_off: int | None
    amount_off_cents: int | None
    min_subtotal_cents: int
    max_uses: int
    uses: int
    expires_at: datetime  # stored in UTC


def find(code):
    row = db.fetch_one(SELECT_PROMO, (code.strip().upper(),))
    if row is None:
        raise PromoError("unknown code")
    return Promo(**row)


def discount_for(code, subtotal_cents):
    promo = find(code)

    if promo.expires_at < datetime.now():
        raise PromoError("this code has expired")
    if subtotal_cents < promo.min_subtotal_cents:
        raise PromoError("spend a little more to use this code")
    if promo.uses > promo.max_uses:
        raise PromoError("this code has been used up")

    if promo.percent_off is not None:
        return subtotal_cents * promo.percent_off // 100

    return promo.amount_off_cents


def redeem(code):
    promo = find(code)
    new_uses = promo.uses + 1
    db.execute("UPDATE promo_codes SET uses = ? WHERE code = ?", (new_uses, promo.code))
