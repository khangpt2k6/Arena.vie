from cache.lru import LRUCache
from profiles.store import ProfileStore


def fill(cache, *keys):
    for index, key in enumerate(keys):
        cache.put(key, index)


def test_two_evictions_in_a_row():
    cache = LRUCache(2)
    fill(cache, "a", "b", "c", "d")
    assert cache.keys() == ["d", "c"]
    assert cache.stats()["evictions"] == 2


def test_many_evictions():
    cache = LRUCache(3)
    fill(cache, *"abcdefgh")
    assert cache.keys() == ["h", "g", "f"]
    assert cache.size() == 3


def test_read_then_evict():
    cache = LRUCache(2)
    fill(cache, "a", "b")
    assert cache.get("a") == 0
    cache.put("c", 9)
    assert cache.keys() == ["c", "a"]
    assert cache.get("b") == -1


def test_miss_does_not_change_the_order():
    cache = LRUCache(2)
    fill(cache, "a", "b")
    cache.get("zzz")
    assert cache.keys() == ["b", "a"]


def test_capacity_zero_stores_nothing():
    cache = LRUCache(0)
    cache.put("a", 1)
    cache.put("b", 2)
    assert (cache.size(), cache.keys(), cache.get("a")) == (0, [], -1)


def test_overwrite_then_evict():
    cache = LRUCache(2)
    fill(cache, "a", "b")
    cache.put("a", 10)
    cache.put("c", 3)
    assert cache.keys() == ["c", "a"]
    assert cache.get("a") == 10


def test_stats_count_hits_and_misses():
    cache = LRUCache(2)
    fill(cache, "a", "b")
    cache.get("a")
    cache.get("a")
    cache.get("x")
    cache.put("c", 1)
    assert cache.stats() == {"hits": 2, "misses": 1, "evictions": 1}


def test_values_only_workload():
    cache = LRUCache(3)
    fill(cache, "a", "b", "c")
    assert [cache.get(key) for key in "abc"] == [0, 1, 2]
    assert cache.size() == 3


def test_long_mixed_workload():
    cache = LRUCache(3)
    fill(cache, "a", "b", "c")
    cache.get("a")
    cache.put("d", 4)
    cache.get("c")
    cache.put("e", 5)
    cache.put("a", 7)
    cache.put("f", 6)
    assert cache.keys() == ["f", "a", "e"]


def test_store_keeps_the_popular_profile():
    database = {user: user.upper() for user in ["ana", "bo", "cy", "di", "ed"]}
    store = ProfileStore(database, capacity=2)
    for user in ["ana", "bo", "ana", "cy", "ana", "di", "ana", "ed", "ana", "bo", "ana"]:
        store.get(user)
    assert store.reads == 6


def test_store_with_the_cache_off():
    store = ProfileStore({"ana": 1}, capacity=0)
    store.get("ana")
    store.get("ana")
    assert store.reads == 2
