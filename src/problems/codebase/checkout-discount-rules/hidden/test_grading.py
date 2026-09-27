import pytest

from shop.cart import Cart
from shop.pricing.engine import price
from shop.pricing.registry import RULE_TYPES, build_rules
from shop.pricing.rules.base import Rule


def cart_of(*lines):
    cart = Cart()
    for sku, unit, qty in lines:
        cart.add(sku, unit, qty)
    return cart


class Fixed(Rule):
    """A rule written by the grader: always takes the same amount off."""

    def __init__(self, name, cents, priority=100):
        super().__init__(priority)
        self.name = name
        self.cents = cents
        self.seen = None

    def discount(self, cart, running_cents):
        self.seen = running_cents
        return self.cents


def test_priority_order():
    rules = [Fixed("late", 100, priority=90), Fixed("early", 200, priority=10), Fixed("middle", 300, priority=50)]
    receipt = price(cart_of(("a", 1000, 1)), rules)
    assert [name for name, _cents in receipt.discounts] == ["early", "middle", "late"]


def test_equal_priority_keeps_list_order():
    rules = [Fixed("b", 1, priority=5), Fixed("a", 1, priority=5), Fixed("c", 1, priority=1)]
    receipt = price(cart_of(("a", 1000, 1)), rules)
    assert [name for name, _cents in receipt.discounts] == ["c", "b", "a"]


def test_each_rule_sees_the_running_total():
    first, second = Fixed("first", 250, priority=1), Fixed("second", 100, priority=2)
    price(cart_of(("a", 1000, 1)), [second, first])
    assert (first.seen, second.seen) == (1000, 750)


def test_stacked_percentages():
    rules = build_rules([{"type": "percent_off", "percent": 50, "priority": 1}, {"type": "percent_off", "percent": 50, "priority": 2}])
    receipt = price(cart_of(("a", 1000, 1)), rules)
    assert receipt.discounts == [("percent_off", 500), ("percent_off", 250)]
    assert receipt.total_cents == 250


def test_total_never_goes_negative():
    receipt = price(cart_of(("a", 300, 1)), [Fixed("big", 1000, priority=1), Fixed("after", 50, priority=2)])
    assert receipt.discounts == [("big", 300)]
    assert receipt.total_cents == 0


def test_zero_discounts_are_left_out():
    rules = build_rules([{"type": "bulk", "sku": "soap", "min_qty": 10, "cents_off_each": 5}])
    receipt = price(cart_of(("soap", 100, 2)), rules)
    assert (receipt.discounts, receipt.total_cents) == ([], 200)


def test_buy_x_get_y_class():
    from shop.pricing.rules.buy_x_get_y import BuyXGetY

    rule = BuyXGetY("apple", buy=2, free=1)
    assert isinstance(rule, Rule)
    assert rule.name == "buy_x_get_y"
    assert rule.priority == 100
    assert rule.discount(cart_of(("apple", 300, 7)), 2100) == 600


def test_buy_x_get_y_partial_group():
    from shop.pricing.rules.buy_x_get_y import BuyXGetY

    assert BuyXGetY("apple", buy=3, free=2).discount(cart_of(("apple", 100, 9)), 900) == 200
    assert BuyXGetY("apple", buy=3, free=2).discount(cart_of(("apple", 100, 4)), 400) == 0


def test_buy_x_get_y_missing_sku():
    from shop.pricing.rules.buy_x_get_y import BuyXGetY

    assert BuyXGetY("pear", buy=1, free=1).discount(cart_of(("apple", 100, 4)), 400) == 0


def test_buy_x_get_y_registered():
    assert "buy_x_get_y" in RULE_TYPES
    rules = build_rules([{"type": "buy_x_get_y", "sku": "cup", "buy": 1, "free": 1, "priority": 5}])
    assert rules[0].priority == 5
    assert price(cart_of(("cup", 250, 5)), rules).discounts == [("buy_x_get_y", 500)]


def test_unknown_type_is_a_value_error():
    with pytest.raises(ValueError, match="^unknown rule type: coupon$"):
        build_rules([{"type": "coupon", "code": "X"}])


def test_config_file_receipt():
    import json

    with open("config/rules.json", encoding="utf-8") as handle:
        rules = build_rules(json.load(handle))
    receipt = price(cart_of(("soap", 400, 4), ("towel", 1200, 1)), rules)
    assert receipt.discounts == [("bulk", 200), ("percent_off", 260)]
    assert receipt.total_cents == 2340
