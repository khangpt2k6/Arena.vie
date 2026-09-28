import pytest

from shop.cart import Cart


def test_new_lines_keep_their_order():
    cart = Cart()
    cart.add("apple", 3, 150)
    cart.add("pear", 2, 90)
    assert cart.lines() == ["apple x3 @150", "pear x2 @90"]
    assert cart.count() == 5
    assert cart.subtotal() == 630


def test_partial_remove():
    cart = Cart()
    cart.add("apple", 3, 150)
    assert cart.remove("apple", 1) == 2
    assert cart.quantity("apple") == 2


def test_quantity_must_be_positive():
    cart = Cart()
    with pytest.raises(ValueError, match="quantity must be positive"):
        cart.add("apple", 0, 150)


def test_adding_again_uses_the_new_price():
    cart = Cart()
    cart.add("mug", 2, 800)
    assert cart.add("mug", 1, 900) == 3
    assert cart.subtotal() == 2700
