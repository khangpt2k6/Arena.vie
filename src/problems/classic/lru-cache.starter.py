class Node:
    """One node in the doubly linked list."""

    def __init__(self, key=None, value=None):
        self.key = key
        self.value = value
        self.prev = None
        self.next = None


class RecencyList:
    """The recency list. Kept apart so pointer wiring lives in one place."""

    def __init__(self):
        self.head = Node()
        self.tail = Node()
        self.head.next = self.tail
        self.tail.prev = self.head

    def push_front(self, node):
        raise NotImplementedError

    def unlink(self, node):
        raise NotImplementedError

    def move_to_front(self, node):
        raise NotImplementedError

    def pop_back(self):
        raise NotImplementedError

    def keys(self):
        raise NotImplementedError


class LRUCache:
    def __init__(self, capacity):
        self.capacity = int(capacity)
        self._nodes = {}
        self._order = RecencyList()
        self.hits = 0
        self.misses = 0
        self.evictions = 0

    def get(self, key):
        raise NotImplementedError

    def put(self, key, value):
        raise NotImplementedError

    def size(self):
        raise NotImplementedError

    def keys(self):
        raise NotImplementedError

    def stats(self):
        raise NotImplementedError
