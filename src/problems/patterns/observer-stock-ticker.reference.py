class Observer:
    """Giao dien quan sat. Stock chi biet toi hop dong nay, khong biet lop cu the."""

    def on_price_change(self, symbol, old_price, new_price):
        raise NotImplementedError


class Stock:
    """Chu the phat tin. No khong duoc biet ten lop nao cua ben quan sat."""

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
        # Duyet ban sao de mot ben quan sat co the tu huy dang ky trong callback.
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
