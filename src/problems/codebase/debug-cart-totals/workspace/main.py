from shop.cart import Cart
from shop.receipt import render_receipt


def main():
    cart = Cart()
    cart.add("mug", 2, 800)
    cart.add("tea", 1, 450)
    cart.add("mug", 1, 900)  # the price of a mug went up to 9.00
    cart.remove("tea", 1)  # the shopper changed their mind about the tea
    print(render_receipt(cart))


if __name__ == "__main__":
    main()
