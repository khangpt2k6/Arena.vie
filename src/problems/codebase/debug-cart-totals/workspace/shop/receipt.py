from shop.cart import Cart


def dollars(cents: int) -> str:
    """1234 -> '$12.34'."""
    return f"${cents // 100}.{cents % 100:02d}"


def render_receipt(cart: Cart) -> str:
    """The receipt the shop prints at checkout, one row per cart line."""
    rows = [f"  {line}" for line in cart.lines()] or ["  (empty)"]
    return "\n".join(["Receipt", *rows, f"Items: {cart.count()}", f"Total: {dollars(cart.subtotal())}"])
