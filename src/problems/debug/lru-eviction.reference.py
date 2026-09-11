# One entry per bug you fix: (function or method name, one line on the root cause)
# Methods are written Class.method, for example ('LRUCache.put', 'why').
BUGS = [
    ('LRUCache.get', 'a read has to promote, or the recency order is only ever write order'),
    ('LRUCache.put', 'capacity 0 has to reject every put, and < 0 lets one through'),
    ('RecencyList.unlink', 'only the forward pointer was repaired, so tail.prev kept naming a detached node'),
]


class Node:
    """One node in the doubly linked list. It only knows its neighbours."""

    def __init__(self, key=None, value=None):
        self.key = key
        self.value = value
        self.prev = None
        self.next = None


class RecencyList:
    """A doubly linked list with a sentinel at each end.

    Kept apart from the cache so all pointer wiring lives in one place and can
    be reasoned about on its own.
    """

    def __init__(self):
        self.head = Node()
        self.tail = Node()
        self.head.next = self.tail
        self.tail.prev = self.head

    def push_front(self, node):
        node.prev = self.head
        node.next = self.head.next
        self.head.next.prev = node
        self.head.next = node

    def unlink(self, node):
        node.prev.next = node.next
        node.next.prev = node.prev
        node.prev = None
        node.next = None

    def move_to_front(self, node):
        self.unlink(node)
        self.push_front(node)

    def pop_back(self):
        node = self.tail.prev
        if node is self.head:
            return None
        self.unlink(node)
        return node

    def keys(self):
        result = []
        node = self.head.next
        while node is not self.tail:
            result.append(node.key)
            node = node.next
        return result


class LRUCache:
    """A key to node map plus a recency list.

    get and put are O(1). keys is O(n) because it walks the list, which is the
    floor for anything that returns n items.
    """

    def __init__(self, capacity):
        self.capacity = int(capacity)
        self._nodes = {}
        self._order = RecencyList()
        self.hits = 0
        self.misses = 0
        self.evictions = 0

    def get(self, key):
        node = self._nodes.get(key)
        if node is None:
            self.misses += 1
            return -1
        self.hits += 1
        self._order.move_to_front(node)
        return node.value

    def put(self, key, value):
        node = self._nodes.get(key)
        if node is not None:
            node.value = value
            self._order.move_to_front(node)
            return
        if self.capacity <= 0:
            return
        if len(self._nodes) >= self.capacity:
            self._evict()
        node = Node(key, value)
        self._nodes[key] = node
        self._order.push_front(node)

    def _evict(self):
        node = self._order.pop_back()
        if node is not None:
            del self._nodes[node.key]
            self.evictions += 1

    def size(self):
        return len(self._nodes)

    def keys(self):
        return self._order.keys()

    def stats(self):
        return {"hits": self.hits, "misses": self.misses, "evictions": self.evictions}
