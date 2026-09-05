class LRUCache:
    """Evicts the least recently used entry. Every operation has to be O(1)."""

    def __init__(self, capacity: int) -> None:
        raise NotImplementedError

    def get(self, key: str) -> int:
        """The value, or -1 when the key is absent."""
        raise NotImplementedError

    def put(self, key: str, value: int) -> None:
        raise NotImplementedError

    def size(self) -> int:
        raise NotImplementedError

    def keys(self) -> list[str]:
        """Keys from most recently used to least recently used."""
        raise NotImplementedError

    def stats(self) -> dict[str, int]:
        """Keys hits, misses and evictions."""
        raise NotImplementedError
