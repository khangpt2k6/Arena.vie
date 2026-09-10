class ATM:
    """A cash machine holding notes in a fixed set of denominations."""

    def __init__(self, denominations):
        raise NotImplementedError

    def load(self, denomination, count):
        raise NotImplementedError

    def count(self, denomination):
        raise NotImplementedError

    def total(self):
        raise NotImplementedError

    def notes(self):
        raise NotImplementedError

    def inventory(self):
        raise NotImplementedError

    def can_dispense(self, amount):
        raise NotImplementedError

    def withdraw(self, amount):
        raise NotImplementedError

    def empty(self):
        raise NotImplementedError
