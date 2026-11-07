class ATM:
    """A cash machine holding notes in a fixed set of denominations."""

    def __init__(self, denominations):
        raise NotImplementedError

    def load(self, denomination, count):
        """Add notes of one value. Return how many of it are held now."""
        raise NotImplementedError

    def count(self, denomination):
        raise NotImplementedError

    def total(self):
        raise NotImplementedError

    def notes(self):
        raise NotImplementedError

    def inventory(self):
        """Entries like '50 x3', largest value first."""
        raise NotImplementedError

    def can_dispense(self, amount):
        raise NotImplementedError

    def withdraw(self, amount):
        """Pay exactly amount, or raise and take nothing out."""
        raise NotImplementedError

    def empty(self):
        raise NotImplementedError
