class Observer:
    """The listener interface. Stock knows this contract, never a concrete class."""

    def on_price_change(self, symbol, old_price, new_price):
        raise NotImplementedError


class Stock:
    """The publishing subject. It must not know any listener class name."""

    def __init__(self, symbol, price):
        self.symbol = symbol
        self._price = float(price)
        self._observers = []

    @property
    def price(self):
        return self._price

    def subscribe(self, observer):
        if observer not in self._observers:
            self._observers.append(observer)

    def unsubscribe(self, observer):
        if observer in self._observers:
            self._observers.remove(observer)

    def set_price(self, price):
        old = self._price
        new = float(price)
        if new == old:
            return
        self._price = new
        # Iterate a copy so a listener may unsubscribe from inside its callback.
        for observer in list(self._observers):
            observer.on_price_change(self.symbol, old, new)


class PriceLogger(Observer):
    def __init__(self):
        self.messages = []

    def on_price_change(self, symbol, old_price, new_price):
        self.messages.append("%s %.2f -> %.2f" % (symbol, old_price, new_price))


class ThresholdAlert(Observer):
    def __init__(self, threshold):
        self.threshold = float(threshold)
        self.messages = []

    def on_price_change(self, symbol, old_price, new_price):
        if old_price <= self.threshold < new_price:
            self.messages.append("ALERT %s %.2f" % (symbol, new_price))
