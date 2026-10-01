from datetime import date

import pytest

from rides.app import build_service
from rides.errors import PromoExpired
from rides.models import RideRequest
from rides.promos import Promo, PromoBook

TODAY = date(2026, 10, 1)


def test_stage2_percent_promo_rounds_half_up():
    # 15% of 1250 is 187.5, which rounds up to 188.
    assert Promo("SAVE15", "percent", 15).discount(1250) == 188


def test_stage2_percent_promo_is_capped():
    assert Promo("SAVE15", "percent", 15, max_discount_cents=600).discount(5000) == 600


def test_stage2_flat_promo_never_exceeds_the_fare():
    assert Promo("FIVEOFF", "flat", 500).discount(1200) == 500
    assert Promo("FIVEOFF", "flat", 500).discount(300) == 300


def test_stage2_expired_promo_is_refused():
    book = PromoBook([Promo("FALL26", "percent", 10, expires=date(2026, 9, 30))])
    with pytest.raises(PromoExpired):
        book.check(book.find("FALL26"), "r-1", 0, 2000, TODAY)


def test_stage2_quote_with_a_promo():
    pricing = build_service(today=lambda: TODAY)
    quote = pricing.quote(RideRequest("r-1", "standard", "downtown", 8400, 1260), promo_code=" save15 ")
    # 15% of the 1825 trip fare is 273.75, so 274 off. The booking fee is never discounted.
    assert (quote.promo_code, quote.discount_cents, quote.total_cents) == ("SAVE15", 274, 1726)
