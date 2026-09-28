class MinHeap:
    """An array backed binary heap over (priority, sequence, name) triples.

    It knows nothing about tasks. The scheduler pushes a task's priority, the
    order it was added in, and its name.
    """

    def __init__(self):
        self._items = []

    def __len__(self):
        return len(self._items)

    def _less(self, left, right):
        first = self._items[left]
        second = self._items[right]
        if first[0] != second[0]:
            return first[0] < second[0]
        return first[1] < second[1]

    def _swap(self, left, right):
        self._items[left], self._items[right] = self._items[right], self._items[left]

    def _sift_up(self, index):
        while index > 0:
            parent = (index - 1) // 2
            if not self._less(index, parent):
                break
            self._swap(index, parent)
            index = parent

    def _sift_down(self, index):
        size = len(self._items)
        while True:
            child = 2 * index + 1
            if child >= size:
                break
            right = child + 1
            if right < size and self._less(right, child):
                child = right
            if not self._less(child, index):
                break
            self._swap(index, child)
            index = child

    def push(self, priority, sequence, name):
        self._items.append((priority, sequence, name))
        self._sift_up(len(self._items) - 1)

    def pop(self):
        top = self._items[0]
        last = self._items.pop()
        if self._items:
            self._items[0] = last
            self._sift_down(0)
        return top[2]
