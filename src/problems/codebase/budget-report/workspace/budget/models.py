from dataclasses import dataclass


@dataclass(frozen=True)
class Transaction:
    """One line of the bank statement.

    amount_cents is negative for spending and positive for income.
    """

    date: str  # "YYYY-MM-DD"
    amount_cents: int
    category: str
    note: str = ""

    @property
    def month(self) -> str:
        """The month as "YYYY-MM"."""
        return self.date[:7]
