class TimeMap:
    """A key-value store that keeps every value a key has held.

    set runs in amortized O(1) time. get runs in O(log n) time for n values
    stored under the key. latest runs in O(1) time.
    """

    def __init__(self) -> None:
        raise NotImplementedError

    def set(self, key: str, value: str, timestamp: int) -> None:
        raise NotImplementedError

    def get(self, key: str, timestamp: int) -> str:
        """The value set at the largest timestamp at or before timestamp, or ""."""
        raise NotImplementedError

    def latest(self, key: str) -> str:
        """The value set at the largest timestamp for key, or ""."""
        raise NotImplementedError
