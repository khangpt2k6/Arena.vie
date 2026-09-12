class State:
    """The base state. Every action refuses by default, and refund works anywhere.

    Each method takes the machine, because the state holds no data of its own.
    """

    name = "?"

    def insert_coin(self, machine, amount: int) -> str:
        raise NotImplementedError

    def select(self, machine, item: str) -> str:
        raise NotImplementedError

    def dispense(self, machine) -> str:
        raise NotImplementedError

    def refund(self, machine) -> str:
        raise NotImplementedError


class IdleState(State):
    """No money in the machine. A coin is the only thing that gets you out."""

    name = "idle"


class HasMoneyState(State):
    """Money in, nothing selected. More coins are fine, and select does its checks."""

    name = "has_money"


class ReadyState(State):
    """Selected and paid for. Coins and select behave exactly as has_money does."""

    name = "ready"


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
