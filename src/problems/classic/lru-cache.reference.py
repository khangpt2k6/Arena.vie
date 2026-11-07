import heapq


class Node:
    """One node in the doubly linked list. It only knows its neighbours."""

    def __init__(self, key=None, value=None):
        self.key = key
        self.value = value
        self.expires_at = None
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

    def back(self):
        node = self.tail.prev
        return None if node is self.head else node

    def keys(self):
        result = []
        node = self.head.next
        while node is not self.tail:
            result.append(node.key)
            node = node.next
        return result


class ExpiryQueue:
    """Nodes in expiry order, soonest first, as a min heap.

    A later put can change a node's expiry, and an evicted node leaves its old
    entry behind. Rather than search the heap for those, each entry remembers
    the expiry it was pushed with and is skipped when it no longer matches.
    """

    def __init__(self):
        self._heap = []
        self._pushed = 0

    def push(self, node):
        self._pushed += 1
        heapq.heappush(self._heap, (node.expires_at, self._pushed, node))

    def pop_due(self, now):
        """Yield every live node whose expiry time is now or earlier."""
        while self._heap and self._heap[0][0] <= now:
            expires_at, _, node = heapq.heappop(self._heap)
            if node.expires_at == expires_at:
                yield node


class LRUCache:
    """A key to node map, a recency list, and a queue of expiry times.

    Every entry in the map is alive. Time only moves inside tick, so tick is
    where expired entries leave, and get, put, size and keys never have to ask
    whether an entry is still alive. get and put are O(1), plus O(log n) for a
    put with a ttl. keys is O(n) because it walks the list.
    """

    def __init__(self, capacity):
        self.capacity = int(capacity)
        self._nodes = {}
        self._order = RecencyList()
        self._expiry = ExpiryQueue()
        self._now = 0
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

    def put(self, key, value, ttl=None):
        node = self._nodes.get(key)
        if node is not None:
            node.value = value
            self._order.move_to_front(node)
        elif self.capacity <= 0:
            return
        else:
            if len(self._nodes) >= self.capacity:
                self._drop(self._order.back())
                self.evictions += 1
            node = Node(key, value)
            self._nodes[key] = node
            self._order.push_front(node)
        self._set_life(node, ttl)

    def tick(self, seconds):
        self._now += seconds
        for node in self._expiry.pop_due(self._now):
            self._drop(node)

    def _set_life(self, node, ttl):
        """Every put sets the expiry from scratch: ttl seconds from now, or never."""
        node.expires_at = None if ttl is None else self._now + ttl
        if node.expires_at is not None:
            self._expiry.push(node)

    def _drop(self, node):
        """The one place an entry leaves both structures, by eviction or expiry."""
        self._order.unlink(node)
        del self._nodes[node.key]
        node.expires_at = None

    def size(self):
        return len(self._nodes)

    def keys(self):
        return self._order.keys()

    def stats(self):
        return {"hits": self.hits, "misses": self.misses, "evictions": self.evictions}
