from blobs.app import build_service
from blobs.cache import MetadataCache
from blobs.clock import ManualClock
from blobs.models import BlobProperties


def props(name):
    return BlobProperties("logs", name, '"0x1"', last_modified=0, size=1)


def test_stage2_second_read_is_a_hit():
    cache = MetadataCache(capacity=2, ttl=30, clock=ManualClock(0))
    assert cache.get("logs/a") is None
    cache.put("logs/a", props("a"))
    assert cache.get("logs/a") == props("a")
    stats = cache.stats()
    assert (stats.hits, stats.misses, stats.evictions) == (1, 1, 0)


def test_stage2_evicts_the_least_recently_used():
    cache = MetadataCache(capacity=2, ttl=30, clock=ManualClock(0))
    cache.put("logs/a", props("a"))
    cache.put("logs/b", props("b"))
    cache.get("logs/a")
    cache.put("logs/c", props("c"))
    assert cache.keys() == ["logs/a", "logs/c"]
    assert cache.stats().evictions == 1


def test_stage2_entry_expires_at_its_ttl():
    clock = ManualClock(100)
    cache = MetadataCache(capacity=2, ttl=30, clock=clock)
    cache.put("logs/a", props("a"))
    clock.advance(29)
    assert cache.get("logs/a") == props("a")
    clock.advance(1)
    assert cache.get("logs/a") is None


def test_stage2_overwrite_is_not_served_stale():
    service = build_service(clock=ManualClock(1000))
    service.put_blob("configs", "app.json", b"{}")
    service.get_properties("configs", "app.json")
    newer = service.put_blob("configs", "app.json", b'{"debug": true}')
    assert service.get_properties("configs", "app.json").etag == newer.etag
