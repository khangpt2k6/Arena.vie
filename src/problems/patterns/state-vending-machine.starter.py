class VendingMachine:
    def __init__(self) -> None:
        raise NotImplementedError

    def restock(self, item: str, count: int, price: int) -> str:
        raise NotImplementedError

    def stock(self, item: str) -> int:
        raise NotImplementedError

    def state_name(self) -> str:
        """One of 'idle', 'has_money', 'ready'."""
        raise NotImplementedError

    def insert_coin(self, amount: int) -> str:
        raise NotImplementedError

    def select(self, item: str) -> str:
        raise NotImplementedError

    def dispense(self) -> str:
        raise NotImplementedError

    def refund(self) -> str:
        raise NotImplementedError
