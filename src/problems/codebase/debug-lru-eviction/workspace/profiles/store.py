from cache.lru import LRUCache

MISS = -1


class ProfileStore:
    """Reads user profiles, with an LRU cache in front of the slow database.

    `database` is any dict of user id to profile. `reads` counts how many
    times the database itself was asked, which is the number the cache exists
    to keep low.
    """

    def __init__(self, database: dict, capacity: int):
        self._database = database
        self._cache = LRUCache(capacity)
        self.reads = 0

    def get(self, user_id: str):
        cached = self._cache.get(user_id)
        if cached != MISS:
            return cached
        self.reads += 1
        profile = self._database[user_id]
        self._cache.put(user_id, profile)
        return profile
