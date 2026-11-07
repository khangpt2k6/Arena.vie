class SplitStrategy:
    """The contract. Given an amount and the people sharing it, return the shares."""

    def shares(self, amount: int, participants: list) -> list:
        raise NotImplementedError


class EqualSplit(SplitStrategy):
    def shares(self, amount: int, participants: list) -> list:
        raise NotImplementedError


class ExactSplit(SplitStrategy):
    def __init__(self, values: list) -> None:
        raise NotImplementedError

    def shares(self, amount: int, participants: list) -> list:
        raise NotImplementedError


class PercentSplit(SplitStrategy):
    def __init__(self, percentages: list) -> None:
        raise NotImplementedError

    def shares(self, amount: int, participants: list) -> list:
        raise NotImplementedError


class ExpenseSharing:
    def __init__(self) -> None:
        raise NotImplementedError

    def add_user(self, user_id: str) -> None:
        raise NotImplementedError

    def add_expense(self, paid_by: str, amount: int, participants: list, strategy) -> None:
        raise NotImplementedError

    def settle(self, payer: str, payee: str, amount: int) -> None:
        raise NotImplementedError

    def balances(self, user_id: str) -> str:
        """Shaped like 'bob=-1000 carol=500', or '-' when settled up."""
        raise NotImplementedError

    def net(self, user_id: str) -> int:
        raise NotImplementedError

    # ---- level 2 ----------------------------------------------------------
    def simplify(self) -> list[str]:
        """The fewest payments that settle everyone."""
        raise NotImplementedError
