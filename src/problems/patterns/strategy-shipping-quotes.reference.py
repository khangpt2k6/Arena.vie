class ShippingStrategy:
    """The quoting contract. Every pricing scheme is its own class."""

    def quote(self, weight, distance):
        raise NotImplementedError


class StandardShipping(ShippingStrategy):
    def quote(self, weight, distance):
        return 0.5 * weight + 0.1 * distance


class ExpressShipping(ShippingStrategy):
    def quote(self, weight, distance):
        return 1.2 * weight + 0.25 * distance + 5.0


class FreightShipping(ShippingStrategy):
    MIN_WEIGHT = 50.0
    FLOOR = 40.0

    def quote(self, weight, distance):
        if weight < self.MIN_WEIGHT:
            return self.FLOOR
        return 0.3 * weight + 0.05 * distance


class ShippingCalculator:
    """It only calls quote on some object. It knows no class at all."""

    def __init__(self):
        self._strategies = {}

    def register(self, name, strategy):
        self._strategies[name] = strategy

    def unregister(self, name):
        self._strategies.pop(name, None)

    def names(self):
        return list(self._strategies)

    def quote(self, name, weight, distance):
        if name not in self._strategies:
            raise KeyError(name)
        return self._strategies[name].quote(float(weight), float(distance))

    def quote_all(self, weight, distance):
        return [(name, self.quote(name, weight, distance)) for name in self._strategies]

    def cheapest(self, weight, distance):
        quotes = self.quote_all(weight, distance)
        if not quotes:
            return None
        best_name, best_price = quotes[0]
        for name, price in quotes[1:]:
            if price < best_price:
                best_name, best_price = name, price
        return best_name, best_price
