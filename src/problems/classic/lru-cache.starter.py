class Node:
    """One node in the doubly linked list. It only knows its neighbours."""

    def __init__(self, key=None, value=None):
        self.key = key
        self.value = value
        self.prev = None
        self.next = None


class LRUCache:
    """Evicts the least recently used entry.

    get and put must be O(1). size and stats are O(1). keys is O(n), since it
    returns every key held.
    """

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
        """Event counts so far: {'hits': int, 'misses': int, 'evictions': int}."""
        raise NotImplementedError

    # ---- level 2 ----------------------------------------------------------
    # put also takes ttl=None now. Change its signature above.
    def tick(self, seconds: int) -> None:
        """Move the cache's clock forward by seconds."""
        raise NotImplementedError
