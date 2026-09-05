class StandardShipping:
    def quote(self, weight, distance):
        raise NotImplementedError


class ExpressShipping:
    def quote(self, weight, distance):
        raise NotImplementedError


class FreightShipping:
    def quote(self, weight, distance):
        raise NotImplementedError


class ShippingCalculator:
    def __init__(self):
        raise NotImplementedError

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
