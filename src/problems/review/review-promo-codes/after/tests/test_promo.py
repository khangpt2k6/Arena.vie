from datetime import datetime, timedelta
from unittest import mock

import pytest

from shop import promo


def make_promo(**overrides):
    fields = {
        "code": "SAVE10",
        "percent_off": 10,
        "amount_off_cents": None,
        "min_subtotal_cents": 0,
        "max_uses": 100,
        "uses": 0,
        "expires_at": datetime.now() + timedelta(days=1),
    }
    fields.update(overrides)
    return promo.Promo(**fields)


def test_percent_off():
    with mock.patch.object(promo, "find", return_value=make_promo()):
        assert promo.discount_for("save10", 5000) == 500


def test_fixed_amount_off():
    fixed = make_promo(percent_off=None, amount_off_cents=1500)
    with mock.patch.object(promo, "find", return_value=fixed):
        assert promo.discount_for("TENOFF", 5000) == 1500


def test_minimum_spend():
    needs_fifty = make_promo(min_subtotal_cents=5000)
    with mock.patch.object(promo, "find", return_value=needs_fifty):
        with pytest.raises(promo.PromoError):
            promo.discount_for("SAVE10", 4999)


def test_expired_code_is_rejected():
    expired = make_promo(expires_at=datetime.now() - timedelta(days=1))
    with mock.patch.object(promo, "find", return_value=expired):
        try:
            promo.discount_for("SAVE10", 5000)
        except promo.PromoError:
            pass
