class LRUCache:
    """Evicts the least recently used entry. Every operation has to be O(1)."""

    def __init__(self, capacity):
        raise NotImplementedError

    def get(self, key):
        raise NotImplementedError

    def put(self, key, value):
        raise NotImplementedError

    def size(self):
        raise NotImplementedError

    def keys(self):
        """Keys from most recently used to least recently used."""
        raise NotImplementedError

    def stats(self):
        """A dict with the keys hits, misses and evictions."""
        raise NotImplementedError
