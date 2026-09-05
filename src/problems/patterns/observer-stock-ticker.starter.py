class Stock:
    def __init__(self, symbol, price):
        raise NotImplementedError

    @property
    def price(self):
        raise NotImplementedError

    def subscribe(self, observer):
        raise NotImplementedError

    def unsubscribe(self, observer):
        raise NotImplementedError

    def set_price(self, price):
        raise NotImplementedError


class PriceLogger:
    """The judge reads self.messages directly, so that name is part of the contract."""

    def __init__(self):
        self.messages = []

    def on_price_change(self, symbol, old_price, new_price):
        raise NotImplementedError


class ThresholdAlert:
    def __init__(self, threshold):
        self.threshold = float(threshold)
        self.messages = []

    def on_price_change(self, symbol, old_price, new_price):
        raise NotImplementedError
