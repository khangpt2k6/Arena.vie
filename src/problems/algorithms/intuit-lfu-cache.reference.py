# The LRU cache from the first part of the round, once per use count.
# _values maps key -> value and _counts maps key -> how many times it was used.
# _buckets maps a count to an OrderedDict of the keys with that count, oldest
# use first, which is an LRU list per count. _low is the smallest count that
# has any key, so eviction pops the oldest key of _buckets[_low].
# get and put are O(1): a use moves one key from bucket c to bucket c + 1, and
# _low only changes in two ways. It goes up by one when the key just moved was
# the last one at _low, and it drops to 1 when a new key arrives.


class LFUCache:

    def __init__(self, capacity: int):
        self._capacity = capacity
        self._values = {}
        self._counts = {}
        self._buckets = defaultdict(OrderedDict)
        self._low = 0

    def _touch(self, key: int) -> None:
        count = self._counts[key]
        bucket = self._buckets[count]
        del bucket[key]
        if not bucket:
            del self._buckets[count]
            if self._low == count:
                self._low = count + 1
        self._counts[key] = count + 1
        self._buckets[count + 1][key] = None

    def get(self, key: int) -> int:
        if key not in self._values:
            return -1
        self._touch(key)
        return self._values[key]

    def put(self, key: int, value: int) -> None:
        if self._capacity <= 0:
            return
        if key in self._values:
            self._values[key] = value
            self._touch(key)
            return
        if len(self._values) >= self._capacity:
            bucket = self._buckets[self._low]
            old, _ = bucket.popitem(last=False)
            if not bucket:
                del self._buckets[self._low]
            del self._values[old]
            del self._counts[old]
        self._values[key] = value
        self._counts[key] = 1
        self._buckets[1][key] = None
        self._low = 1
