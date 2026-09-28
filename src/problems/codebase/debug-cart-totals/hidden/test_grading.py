import pytest

from shop.cart import Cart
from shop.receipt import render_receipt


def test_reprice_keeps_position():
    cart = Cart()
    cart.add("mug", 2, 800)
    cart.add("tea", 1, 450)
    assert cart.add("mug", 1, 900) == 3
    assert cart.lines() == ["mug x3 @900", "tea x1 @450"]


def test_reprice_many_times():
    cart = Cart()
    cart.add("pen", 1, 100)
    cart.add("pen", 1, 120)
    cart.add("pen", 3, 90)
    assert cart.subtotal() == 5 * 90


def test_exact_remove_deletes_the_line():
    cart = Cart()
    cart.add("tea", 2, 450)
    assert cart.remove("tea", 2) == 0
    assert cart.lines() == []
    assert cart.quantity("tea") == 0


def test_removed_sku_comes_back_at_the_end():
    cart = Cart()
    cart.add("a", 1, 10)
    cart.add("b", 1, 20)
    cart.remove("a", 1)
    cart.add("a", 1, 30)
    assert cart.lines() == ["b x1 @20", "a x1 @30"]


def test_overshoot_remove_deletes_the_line():
    cart = Cart()
    cart.add("a", 2, 10)
    assert cart.remove("a", 5) == 0
    assert cart.count() == 0


def test_partial_remove_keeps_the_rest():
    cart = Cart()
    cart.add("a", 5, 10)
    assert cart.remove("a", 2) == 3
    assert cart.subtotal() == 30


def test_remove_missing_sku():
    cart = Cart()
    assert cart.remove("ghost", 1) == 0
    assert cart.lines() == []


def test_validation_messages_and_order():
    cart = Cart()
    with pytest.raises(ValueError, match="^quantity must be positive$"):
        cart.add("a", -1, -5)
    with pytest.raises(ValueError, match="^price must not be negative$"):
        cart.add("a", 1, -5)
    with pytest.raises(ValueError, match="^quantity must be positive$"):
        cart.remove("a", 0)
    assert cart.lines() == []


def test_clear_counts_lines():
    cart = Cart()
    cart.add("a", 3, 10)
    cart.add("b", 1, 10)
    assert cart.clear() == 2
    assert cart.clear() == 0


def test_receipt_for_the_sample_order():
    cart = Cart()
    cart.add("mug", 2, 800)
    cart.add("tea", 1, 450)
    cart.add("mug", 1, 900)
    cart.remove("tea", 1)
    assert render_receipt(cart) == "Receipt\n  mug x3 @900\nItems: 3\nTotal: $27.00"
