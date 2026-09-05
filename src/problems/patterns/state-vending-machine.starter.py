class Slot:
    """One product slot holding a count and a price."""

    def __init__(self, item, count, price):
        self.item = item
        self.count = int(count)
        self.price = int(price)


class State:
    """The base state. Each child overrides only what it allows."""

    name = "?"

    def insert_coin(self, machine, amount):
        raise NotImplementedError

    def select(self, machine, item):
        return "insert coin first"

    def dispense(self, machine):
        return "nothing selected"

    def refund(self, machine):
        raise NotImplementedError


class VendingMachine:
    def __init__(self):
        self._slots = {}
        self._state = None
        self.balance = 0
        self.selection = None

    def restock(self, item, count, price):
        raise NotImplementedError

    def stock(self, item):
        raise NotImplementedError

    def state_name(self):
        raise NotImplementedError

    def insert_coin(self, amount):
        raise NotImplementedError

    def select(self, item):
        raise NotImplementedError

    def dispense(self):
        raise NotImplementedError

    def refund(self):
        raise NotImplementedError
