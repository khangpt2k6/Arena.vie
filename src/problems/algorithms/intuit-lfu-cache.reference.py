# The LRU cache from the first part of the round, once per use count.
# values maps key -> value and counts maps key -> how many times it was used.
# buckets maps a count to an OrderedDict of the keys with that count, oldest
# use first, which is an LRU list per count. low is the smallest count that
# has any key, so eviction pops the oldest key of buckets[low].
# get and put are O(1): a use moves one key from bucket c to bucket c + 1, and
# low only changes in two ways. It goes up by one when the key just moved was
# the last one at low, and it drops to 1 when a new key arrives.


class LFUCache:

    def __init__(self, capacity: int):
        self.capacity = capacity
        self.values = {}
        self.counts = {}
        self.buckets = defaultdict(OrderedDict)
        self.low = 0

    def _touch(self, key: int) -> None:
        count = self.counts[key]
        bucket = self.buckets[count]
        del bucket[key]
        if not bucket:
            del self.buckets[count]
            if self.low == count:
                self.low = count + 1
        self.counts[key] = count + 1
        self.buckets[count + 1][key] = None

    def get(self, key: int) -> int:
        if key not in self.values:
            return -1
        self._touch(key)
        return self.values[key]

    def put(self, key: int, value: int) -> None:
        if self.capacity <= 0:
            return
        if key in self.values:
            self.values[key] = value
            self._touch(key)
            return
        if len(self.values) >= self.capacity:
            bucket = self.buckets[self.low]
            old, _ = bucket.popitem(last=False)
            if not bucket:
                del self.buckets[self.low]
            del self.values[old]
            del self.counts[old]
        self.values[key] = value
        self.counts[key] = 1
        self.buckets[1][key] = None
        self.low = 1
