class TransactionFeed:
    """Loads bank feed payloads and answers balance and spending questions.

    Every amount you return is an int number of cents. Never do money math in
    floats.
    """

    def __init__(self) -> None:
        raise NotImplementedError

    def load(self, payload: str) -> int:
        """Read one JSON payload. Return how many transactions it recorded."""
        raise NotImplementedError

    def balance(self, account_id: str) -> int | None:
        """Opening balance minus posted transactions, in cents, or None."""
        raise NotImplementedError

    def available(self, account_id: str) -> int | None:
        """The balance minus pending transactions, in cents, or None."""
        raise NotImplementedError

    def spending(self, month: str) -> dict[str, int]:
        """Posted cents per category for a 'YYYY-MM' month."""
        raise NotImplementedError
