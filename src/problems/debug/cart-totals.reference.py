# One entry per bug you fix: (function or method name, one line on the root cause)
# Methods are written Class.method, for example ('Cart.clear', 'why').
BUGS = [
    ('Cart.add', 'adding to an existing line kept the old unit price'),
    ('Cart.remove', 'removing exactly the quantity held left a zero line behind'),
]


class Cart:
    """A basket of lines, one per sku, that owns its own contents.

    The lines live in a dict keyed by sku, which in Python keeps insertion
    order for free. That order is part of what the cart promises, so it is
    worth saying out loud rather than relying on it by accident.
    """

    def __init__(self):
        # sku -> [quantity, unit_price]. Nothing outside ever sees this.
        self._lines = {}

    @staticmethod
    def _check(quantity, unit_price=None):
        if not isinstance(quantity, int) or isinstance(quantity, bool):
            raise ValueError('quantity must be a whole number')
        if quantity <= 0:
            raise ValueError('quantity must be positive')
        if unit_price is None:
            return
        if not isinstance(unit_price, int) or isinstance(unit_price, bool):
            raise ValueError('price must be whole cents')
        if unit_price < 0:
            raise ValueError('price must not be negative')

    def add(self, sku, quantity, unit_price):
        """Add to a line, repricing it, and report the quantity now held."""
        self._check(quantity, unit_price)
        line = self._lines.get(sku)
        if line is None:
            self._lines[sku] = [quantity, unit_price]
            return quantity
        # Adding to a line keeps its place in the basket and takes the new
        # price, because the newest price is the one the shopper just saw.
        line[0] += quantity
        line[1] = unit_price
        return line[0]

    def remove(self, sku, quantity):
        """Take some off a line and report what is left, or 0 once it is gone."""
        self._check(quantity)
        line = self._lines.get(sku)
        if line is None:
            return 0
        if quantity >= line[0]:
            del self._lines[sku]
            return 0
        line[0] -= quantity
        return line[0]

    def quantity(self, sku):
        line = self._lines.get(sku)
        return line[0] if line else 0

    def count(self):
        return sum(line[0] for line in self._lines.values())

    def subtotal(self):
        return sum(line[0] * line[1] for line in self._lines.values())

    def lines(self):
        return [
            '%s x%d @%d' % (sku, line[0], line[1])
            for sku, line in self._lines.items()
        ]

    def clear(self):
        dropped = len(self._lines)
        self._lines = {}
        return dropped
