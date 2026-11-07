class Deal:
    """Buy `buy` of a sku and get `free` more free, in repeating groups."""

    def __init__(self, buy, free):
        self._buy = buy
        self._free = free

    def saving(self, quantity, unit_price):
        """Cents saved on a line: every full group of buy + free makes free items cost nothing."""
        groups = quantity // (self._buy + self._free)
        return groups * self._free * unit_price


class Cart:
    """A basket of lines, one per sku, that owns its own contents.

    The lines live in a dict keyed by sku, which in Python keeps insertion
    order for free. That order is part of what the cart promises, so it is
    worth saying out loud rather than relying on it by accident.

    Deals are kept in their own dict, keyed by sku, apart from the lines. A
    deal is a rule about a sku, not part of a line, so it outlives the line and
    is applied fresh to whatever the line holds each time total is asked.
    """

    def __init__(self):
        # sku -> [quantity, unit_price]. Nothing outside ever sees this.
        self._lines = {}
        # sku -> Deal. Survives remove and clear, since it is not a line.
        self._deals = {}

    @staticmethod
    def _check(quantity, unit_price=None):
        if quantity <= 0:
            raise ValueError('quantity must be positive')
        if unit_price is None:
            return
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

    def add_deal(self, sku, buy, free):
        self._deals[sku] = Deal(buy, free)

    def total(self):
        """The subtotal minus what every deal saves on the line it covers."""
        saved = sum(
            deal.saving(*self._lines[sku])
            for sku, deal in self._deals.items()
            if sku in self._lines
        )
        return self.subtotal() - saved
