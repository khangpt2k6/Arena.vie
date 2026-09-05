class VendingMachine:
    def __init__(self):
        raise NotImplementedError

    def restock(self, item, count, price):
        raise NotImplementedError

    def stock(self, item):
        raise NotImplementedError

    def state_name(self):
        """One of 'idle', 'has_money', 'ready'."""
        raise NotImplementedError

    def insert_coin(self, amount):
        raise NotImplementedError

    def select(self, item):
        raise NotImplementedError

    def dispense(self):
        raise NotImplementedError

    def refund(self):
        raise NotImplementedError
