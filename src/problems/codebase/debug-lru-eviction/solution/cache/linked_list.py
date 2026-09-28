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
