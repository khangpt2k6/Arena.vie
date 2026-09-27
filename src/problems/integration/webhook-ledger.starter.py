class Ledger:
    """Keeps the latest known state of every order from webhook events."""

    def __init__(self, client):
        raise NotImplementedError

    def handle(self, event) -> str:
        """'applied', 'ignored', 'stale', 'duplicate' or 'failed'."""
        raise NotImplementedError

    def status(self, order_id) -> str | None:
        raise NotImplementedError

    def revenue(self) -> int:
        raise NotImplementedError
