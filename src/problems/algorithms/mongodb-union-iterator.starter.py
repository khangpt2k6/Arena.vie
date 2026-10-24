class ListIterator:
    """Given by the interviewer. Do not change it. Yields its values in
    strictly increasing order, each one once."""

    def __init__(self, values: List[int]):
        self._values = values
        self._index = 0

    def hasNext(self) -> bool:
        return self._index < len(self._values)

    def next(self) -> int:
        if not self.hasNext():
            raise RuntimeError("No elements left")
        value = self._values[self._index]
        self._index += 1
        return value


class UnionIterator:

    def __init__(self, *lists: List[int]):
        # Level 1 always passes two lists. Read the values only through these
        # iterators, never through the lists themselves.
        self.iterators = [ListIterator(values) for values in lists]

    # ---- level 1 ----------------------------------------------------------
    def hasNext(self) -> bool:
        pass

    def next(self) -> int:
        pass

    # ---- level 2 ----------------------------------------------------------
    # The constructor now gets any number of lists, none included. hasNext
    # and next keep their meaning.


# Your UnionIterator object will be instantiated and called as such:
# obj = UnionIterator(*lists)
# param_1 = obj.hasNext()
# param_2 = obj.next()
