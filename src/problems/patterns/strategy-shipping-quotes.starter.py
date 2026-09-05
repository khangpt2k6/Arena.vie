class ShippingStrategy:
    """The quoting contract every pricing scheme has to follow."""

    def quote(self, weight, distance):
        raise NotImplementedError


class StandardShipping(ShippingStrategy):
    def quote(self, weight, distance):
        raise NotImplementedError


class ExpressShipping(ShippingStrategy):
    def quote(self, weight, distance):
        raise NotImplementedError


class FreightShipping(ShippingStrategy):
    def quote(self, weight, distance):
        raise NotImplementedError


class ShippingCalculator:
    def __init__(self):
        self._strategies = {}

    def register(self, name, strategy):
        raise NotImplementedError

    def unregister(self, name):
        raise NotImplementedError

    def names(self):
        raise NotImplementedError

    def quote(self, name, weight, distance):
        raise NotImplementedError

    def quote_all(self, weight, distance):
        raise NotImplementedError

    def cheapest(self, weight, distance):
        raise NotImplementedError
