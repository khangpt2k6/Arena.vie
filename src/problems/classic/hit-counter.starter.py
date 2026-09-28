class HitCounter:
    """Counts the hits in the last `window` seconds.

    Timestamps passed to hit and get_hits never decrease.
    """

    def __init__(self, window: int = 300) -> None:
        raise NotImplementedError

    def hit(self, timestamp: int) -> None:
        """Record one hit at timestamp."""
        raise NotImplementedError

    def get_hits(self, timestamp: int) -> int:
        """Hits at times t with timestamp - window < t <= timestamp."""
        raise NotImplementedError
