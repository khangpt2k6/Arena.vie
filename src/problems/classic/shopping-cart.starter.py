class Cart:
    """A basket of lines, one per sku, that owns its own contents."""

    def __init__(self):
        raise NotImplementedError

    def add(self, sku, quantity, unit_price):
        raise NotImplementedError

    def remove(self, sku, quantity):
        raise NotImplementedError

    def quantity(self, sku):
        raise NotImplementedError

    def count(self):
        raise NotImplementedError

    def subtotal(self):
        raise NotImplementedError

    def lines(self):
        raise NotImplementedError

    def clear(self):
        raise NotImplementedError

    # ---- level 2 ----------------------------------------------------------
    def add_deal(self, sku, buy, free):
        """Buy `buy`, get `free` more free, on this sku."""
        raise NotImplementedError

    def total(self):
        """The subtotal minus what the deals save."""
        raise NotImplementedError
