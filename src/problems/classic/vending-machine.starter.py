COINS = (100, 25, 10, 5)


class VendingMachine:
    def __init__(self) -> None:
        raise NotImplementedError

    def restock(self, item: str, count: int, price: int) -> None:
        """Add count units of item and set its price."""
        raise NotImplementedError

    def insert(self, coin: int) -> int:
        """Accept one coin and return the balance."""
        raise NotImplementedError

    def buy(self, item: str) -> int:
        """Sell one item and return the change."""
        raise NotImplementedError

    def refund(self) -> int:
        """Give back the whole balance."""
        raise NotImplementedError
