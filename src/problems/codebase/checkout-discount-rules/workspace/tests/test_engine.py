from shop.cart import Cart
from shop.pricing.engine import price
from shop.pricing.registry import build_rules


def make_cart():
    cart = Cart()
    cart.add("soap", 400, qty=4)
    cart.add("towel", 1200)
    return cart


def test_no_rules():
    receipt = price(make_cart(), [])
    assert (receipt.subtotal_cents, receipt.discounts, receipt.total_cents) == (2800, [], 2800)


def test_rules_apply_in_priority_order():
    rules = build_rules(
        [
            {"type": "percent_off", "percent": 10, "priority": 50},
            {"type": "bulk", "sku": "soap", "min_qty": 3, "cents_off_each": 50, "priority": 20},
        ]
    )
    receipt = price(make_cart(), rules)
    assert receipt.discounts == [("bulk", 200), ("percent_off", 260)]
    assert receipt.total_cents == 2340


def test_buy_x_get_y_from_config():
    rules = build_rules([{"type": "buy_x_get_y", "sku": "soap", "buy": 2, "free": 1}])
    assert price(make_cart(), rules).discounts == [("buy_x_get_y", 400)]
