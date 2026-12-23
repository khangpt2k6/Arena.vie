class Dispatcher:
    """Matches food orders to the nearest free delivery partner."""

    def __init__(self, reach: int) -> None:
        raise NotImplementedError

    def add_partner(self, name: str, x: int, y: int) -> bool:
        """Add a new partner at (x, y), then return True. Names are unique."""
        raise NotImplementedError

    def place(self, order_id: str, x: int, y: int) -> str | None:
        """Place an order at a restaurant at (x, y). The partner who gets it, or None."""
        raise NotImplementedError

    def deliver(self, order_id: str, x: int, y: int) -> str | None:
        """The partner drops the order at (x, y). The next order they take, or None."""
        raise NotImplementedError

    def cancel(self, order_id: str) -> bool:
        """Cancel a waiting or assigned order. True if it was cancelled."""
        raise NotImplementedError

    def status(self, order_id: str) -> str:
        """'waiting', 'assigned', 'delivered' or 'cancelled'."""
        raise NotImplementedError

    def partner_of(self, order_id: str) -> str | None:
        """The partner who has or delivered the order, or None."""
        raise NotImplementedError

    def free(self) -> list[str]:
        """Names of the free partners, sorted."""
        raise NotImplementedError
