class CircuitBreaker:
    """Stops calls to a failing service, then lets one trial call through."""

    def __init__(self, failure_threshold, cooldown):
        raise NotImplementedError

    def state(self, now) -> str:
        """'closed', 'open' or 'half_open'."""
        raise NotImplementedError

    def allow(self, now) -> bool:
        raise NotImplementedError

    def record_success(self) -> None:
        raise NotImplementedError

    def record_failure(self, now) -> None:
        raise NotImplementedError


class PriceService:
    """Reads prices through the breaker and falls back to the last good value."""

    def __init__(self, client, breaker):
        raise NotImplementedError

    def price(self, sku) -> int | None:
        raise NotImplementedError
