import json

from shop.cart import Cart
from shop.pricing.engine import price
from shop.pricing.registry import build_rules


def money(cents: int) -> str:
    return f"${cents // 100}.{cents % 100:02d}"


def main():
    with open("config/rules.json", encoding="utf-8") as handle:
        rules = build_rules(json.load(handle))

    cart = Cart()
    cart.add("soap", 400, qty=4)
    cart.add("towel", 1200)

    receipt = price(cart, rules)
    print(f"Subtotal: {money(receipt.subtotal_cents)}")
    for name, cents in receipt.discounts:
        print(f"  {name:<12} -{money(cents)}")
    print(f"Total:    {money(receipt.total_cents)}")


if __name__ == "__main__":
    main()
