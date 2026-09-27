from shop.cart import Cart
from shop.pricing.rules.bulk import BulkDiscount
from shop.pricing.rules.percent_off import PercentOff


def make_cart():
    cart = Cart()
    cart.add("soap", 400, qty=4)
    cart.add("towel", 1200)
    return cart


def test_percent_off_rounds_down():
    assert PercentOff(15).discount(make_cart(), 999) == 149


def test_percent_off_needs_the_minimum():
    assert PercentOff(10, min_subtotal_cents=5000).discount(make_cart(), 2800) == 0


def test_bulk_counts_every_unit():
    assert BulkDiscount("soap", min_qty=3, cents_off_each=50).discount(make_cart(), 2800) == 200


def test_bulk_below_the_minimum():
    assert BulkDiscount("soap", min_qty=5, cents_off_each=50).discount(make_cart(), 2800) == 0
