from cache.linked_list import Node, RecencyList


class LRUCache:
    """A key to node map plus a recency list.

    get and put are O(1). keys is O(n) because it walks the list.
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
