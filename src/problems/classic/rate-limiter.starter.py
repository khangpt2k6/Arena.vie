class Limiter:
    """The contract the gateway knows. Nothing else about a limiter is visible."""

    def allow(self, key: str, timestamp: float) -> bool:
        raise NotImplementedError

    def remaining(self, key: str, timestamp: float) -> int:
        raise NotImplementedError


class FixedWindow(Limiter):
    """At most limit requests per key in each fixed block of window seconds."""

    def __init__(self, limit: int, window: float) -> None:
        raise NotImplementedError

    def allow(self, key: str, timestamp: float) -> bool:
        raise NotImplementedError

    def remaining(self, key: str, timestamp: float) -> int:
        raise NotImplementedError


class SlidingWindowLog(Limiter):
    """At most limit requests per key in the last window seconds."""

    def __init__(self, limit: int, window: float) -> None:
        raise NotImplementedError

    def allow(self, key: str, timestamp: float) -> bool:
        raise NotImplementedError

    def remaining(self, key: str, timestamp: float) -> int:
        raise NotImplementedError


class Gateway:
    def __init__(self) -> None:
        raise NotImplementedError

    def add_rule(self, route: str, limiter) -> None:
        raise NotImplementedError

    def request(self, timestamp: float, client: str, route: str) -> str:
        """'allow' or 'reject'."""
        raise NotImplementedError

    def stats(self) -> str:
        """Shaped like 'allowed=4 rejected=1'."""
        raise NotImplementedError


# ---- level 2 --------------------------------------------------------------
class TokenBucket(Limiter):
    """Holds up to `capacity` tokens and refills them continuously."""

    def __init__(self, capacity: int, refill_per_second: float) -> None:
        raise NotImplementedError

    def allow(self, key: str, timestamp: float) -> bool:
        raise NotImplementedError

    def remaining(self, key: str, timestamp: float) -> int:
        raise NotImplementedError
