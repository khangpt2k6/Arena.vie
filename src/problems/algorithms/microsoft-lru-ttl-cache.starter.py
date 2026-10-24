class LRUCache:

    def __init__(self, capacity: int):
        pass

    # ---- level 1 ----------------------------------------------------------
    def get(self, key: int) -> int:
        pass

    def put(self, key: int, value: int) -> None:
        pass

    # ---- level 2 ----------------------------------------------------------
    def advance(self, seconds: int) -> None:
        pass

    def putWithTtl(self, key: int, value: int, ttl: int) -> None:
        pass

    # ---- level 3 ----------------------------------------------------------
    def stats(self) -> List[int]:
        pass

    def resize(self, capacity: int) -> int:
        pass


# Your LRUCache object will be instantiated and called as such:
# obj = LRUCache(capacity)
# param_1 = obj.get(key)
# obj.put(key, value)
# obj.advance(seconds)
# obj.putWithTtl(key, value, ttl)
# param_5 = obj.stats()
# param_6 = obj.resize(capacity)
