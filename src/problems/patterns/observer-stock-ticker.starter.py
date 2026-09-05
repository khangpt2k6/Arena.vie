class Observer:
    """The contract every listener has to follow."""

    def on_price_change(self, symbol, old_price, new_price):
        raise NotImplementedError


class Stock:
    def __init__(self, symbol, price):
        self.symbol = symbol
        self._price = float(price)
        self._observers = []

    @property
    def price(self):
        return self._price

    def subscribe(self, observer):
        raise NotImplementedError

    def unsubscribe(self, observer):
        raise NotImplementedError

    def set_price(self, price):
        raise NotImplementedError


class PriceLogger(Observer):
    def __init__(self):
        self.messages = []

    def on_price_change(self, symbol, old_price, new_price):
        raise NotImplementedError


class ThresholdAlert(Observer):
    def __init__(self, threshold):
        self.threshold = float(threshold)
        self.messages = []

    def on_price_change(self, symbol, old_price, new_price):
        raise NotImplementedError
