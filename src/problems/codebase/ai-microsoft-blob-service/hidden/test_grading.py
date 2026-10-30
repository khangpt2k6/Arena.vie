import pytest

from blobs import errors
from blobs.app import build_service
from blobs.cache import MetadataCache
from blobs.clock import ManualClock
from blobs.errors import BlobAlreadyExists, BlobNotFound, ConditionNotMet, ContainerNotFound
from blobs.models import BlobProperties
from blobs.service import BlobService
from blobs.store import BlobStore

SETTINGS = ("configs", "deploy/settings.json")


def service(start=1000):
    clock = ManualClock(start)
    return build_service(clock=clock), clock


def small_service(capacity=4, ttl=30, start=0):
    clock = ManualClock(start)
    return BlobService(BlobStore(clock), MetadataCache(capacity, ttl, clock), clock), clock


def props(name, container="logs"):
    return BlobProperties(container, name, '"0x1"', last_modified=0, size=1)


def raises(kind, status, action):
    with pytest.raises(kind) as info:
        action()
    assert info.value.status == status
    assert info.value.code == kind.__name__


# Stage 1: ETags and conditional writes


def test_stage1_same_bytes_in_the_same_second_get_a_new_etag():
    blobs, _ = service()
    first = blobs.put_blob(*SETTINGS, b"same")
    second = blobs.put_blob(*SETTINGS, b"same")
    assert second.etag != first.etag
    raises(ConditionNotMet, 412, lambda: blobs.put_blob(*SETTINGS, b"same", if_match=first.etag))


def test_stage1_set_metadata_issues_a_new_etag():
    blobs, _ = service()
    read = blobs.put_blob(*SETTINGS, b'{"replicas": 3}')
    tagged = blobs.set_metadata(*SETTINGS, {"owner": "deploy-bot"}, if_match=read.etag)
    assert tagged.etag != read.etag
    assert (tagged.size, tagged.last_modified, tagged.metadata) == (15, 1000, {"owner": "deploy-bot"})
    raises(ConditionNotMet, 412, lambda: blobs.set_metadata(*SETTINGS, {}, if_match=read.etag))
    raises(ConditionNotMet, 412, lambda: blobs.put_blob(*SETTINGS, b"x", if_match=read.etag))
    blobs.put_blob(*SETTINGS, b"x", if_match=tagged.etag)


def test_stage1_a_recreated_blob_never_reuses_an_etag():
    blobs, _ = service()
    old = blobs.put_blob(*SETTINGS, b"v1")
    blobs.delete_blob(*SETTINGS)
    new = blobs.put_blob(*SETTINGS, b"v1")
    assert new.etag != old.etag
    raises(ConditionNotMet, 412, lambda: blobs.delete_blob(*SETTINGS, if_match=old.etag))


def test_stage1_etags_are_unique_across_the_store():
    blobs, clock = service()
    seen = set()
    for turn in range(3):
        for name in ("a.txt", "b.txt"):
            seen.add(blobs.put_blob("logs", name, b"0123").etag)
            seen.add(blobs.set_metadata("logs", name, {"turn": str(turn)}).etag)
    clock.advance(1)
    seen.add(blobs.put_blob("logs", "a.txt", b"0123").etag)
    assert len(seen) == 13


def test_stage1_unquoted_if_match_is_the_same_etag():
    blobs, clock = service()
    read = blobs.put_blob(*SETTINGS, b"v1")
    clock.advance(1)
    blobs.put_blob(*SETTINGS, b"v2", if_match=read.etag.strip('"'))
    assert blobs.get_blob(*SETTINGS).content == b"v2"


def test_stage1_if_match_needs_an_existing_blob():
    blobs, _ = service()
    raises(ConditionNotMet, 412, lambda: blobs.put_blob(*SETTINGS, b"v1", if_match="*"))
    raises(ConditionNotMet, 412, lambda: blobs.put_blob(*SETTINGS, b"v1", if_match='"0x1"'))
    blobs.put_blob(*SETTINGS, b"v1")
    blobs.put_blob(*SETTINGS, b"v2", if_match="*")
    assert blobs.get_blob(*SETTINGS).content == b"v2"


def test_stage1_if_none_match_with_an_etag():
    blobs, _ = service()
    first = blobs.put_blob(*SETTINGS, b"v1")
    raises(ConditionNotMet, 412, lambda: blobs.put_blob(*SETTINGS, b"v2", if_none_match=first.etag))
    raises(BlobAlreadyExists, 409, lambda: blobs.put_blob(*SETTINGS, b"v2", if_none_match="*"))
    blobs.put_blob(*SETTINGS, b"v3")
    blobs.put_blob(*SETTINGS, b"v4", if_none_match=first.etag)
    assert blobs.get_blob(*SETTINGS).content == b"v4"


def test_stage1_a_refused_write_changes_nothing():
    blobs, clock = service()
    first = blobs.put_blob(*SETTINGS, b"v1", metadata={"env": "prod"})
    clock.advance(3)
    raises(ConditionNotMet, 412, lambda: blobs.put_blob(*SETTINGS, b"v2", if_match='"stale"'))
    raises(ConditionNotMet, 412, lambda: blobs.set_metadata(*SETTINGS, {}, if_match='"stale"'))
    raises(ConditionNotMet, 412, lambda: blobs.delete_blob(*SETTINGS, if_match='"stale"'))
    blob = blobs.get_blob(*SETTINGS)
    assert (blob.content, blob.properties) == (b"v1", first)


# Stage 2: the metadata cache


def test_stage2_a_read_does_not_extend_the_ttl():
    clock = ManualClock(0)
    cache = MetadataCache(4, 30, clock)
    cache.put("logs/a", props("a"))
    clock.advance(20)
    assert cache.get("logs/a") == props("a")
    clock.advance(10)
    assert cache.get("logs/a") is None
    stats = cache.stats()
    assert (stats.hits, stats.misses, stats.evictions) == (1, 1, 0)
    assert len(cache) == 0


def test_stage2_eviction_order_follows_reads():
    cache = MetadataCache(3, 30, ManualClock(0))
    for name in "abc":
        cache.put("logs/" + name, props(name))
    cache.get("logs/a")
    cache.get("logs/b")
    cache.put("logs/d", props("d"))
    assert cache.keys() == ["logs/a", "logs/b", "logs/d"]
    cache.put("logs/e", props("e"))
    assert cache.keys() == ["logs/b", "logs/d", "logs/e"]
    assert cache.get("logs/c") is None
    assert cache.stats().evictions == 2


def test_stage2_put_on_a_cached_path_refreshes_it_without_evicting():
    clock = ManualClock(0)
    cache = MetadataCache(2, 30, clock)
    cache.put("logs/a", props("a"))
    cache.put("logs/b", props("b"))
    clock.advance(20)
    newer = BlobProperties("logs", "a", '"0x2"', last_modified=20, size=2)
    cache.put("logs/a", newer)
    assert cache.keys() == ["logs/b", "logs/a"]
    assert cache.stats().evictions == 0
    clock.advance(15)
    assert cache.get("logs/a") == newer
    assert cache.get("logs/b") is None


def test_stage2_expired_entries_do_not_count_toward_capacity():
    clock = ManualClock(0)
    cache = MetadataCache(2, 30, clock)
    cache.put("logs/a", props("a"))
    clock.advance(10)
    cache.put("logs/b", props("b"))
    clock.advance(20)
    cache.put("logs/c", props("c"))
    assert cache.keys() == ["logs/b", "logs/c"]
    assert cache.stats().evictions == 0
    cache.put("logs/d", props("d"))
    assert cache.keys() == ["logs/c", "logs/d"]
    assert cache.stats().evictions == 1


def test_stage2_capacity_zero_stores_nothing():
    cache = MetadataCache(0, 30, ManualClock(0))
    cache.put("logs/a", props("a"))
    assert cache.get("logs/a") is None
    assert len(cache) == 0
    stats = cache.stats()
    assert (stats.hits, stats.misses, stats.evictions) == (0, 1, 0)


def test_stage2_invalidate_is_not_a_miss_or_an_eviction():
    cache = MetadataCache(2, 30, ManualClock(0))
    cache.put("logs/a", props("a"))
    cache.invalidate("logs/a")
    cache.invalidate("logs/never-cached")
    assert len(cache) == 0
    stats = cache.stats()
    assert (stats.hits, stats.misses, stats.evictions) == (0, 0, 0)


def test_stage2_invalidate_container_is_exact():
    cache = MetadataCache(8, 30, ManualClock(0))
    cache.put("logs/app.log", props("app.log"))
    cache.put("logs/2026/10/app.log", props("2026/10/app.log"))
    cache.put("logs-archive/app.log", props("app.log", "logs-archive"))
    cache.put("configs/logs/app.log", props("logs/app.log", "configs"))
    cache.invalidate_container("logs")
    assert cache.keys() == ["logs-archive/app.log", "configs/logs/app.log"]
    assert cache.stats().evictions == 0


def test_stage2_reads_go_through_the_cache():
    blobs, _ = small_service()
    blobs.create_container("configs")
    put = blobs.put_blob("configs", "app.json", b"{}")
    raises(BlobNotFound, 404, lambda: blobs.get_properties("configs", "missing.json"))
    assert blobs.get_properties("configs", "app.json") == put
    assert blobs.get_properties("configs", "app.json") == put
    stats = blobs.cache.stats()
    assert (stats.hits, stats.misses) == (1, 2)
    assert blobs.cache.keys() == ["configs/app.json"]


def test_stage2_metadata_and_delete_drop_the_cached_entry():
    blobs, clock = small_service()
    blobs.create_container("configs")
    blobs.put_blob("configs", "app.json", b"{}")
    blobs.get_properties("configs", "app.json")
    clock.advance(1)
    tagged = blobs.set_metadata("configs", "app.json", {"owner": "web"})
    assert blobs.get_properties("configs", "app.json") == tagged
    blobs.delete_blob("configs", "app.json")
    raises(BlobNotFound, 404, lambda: blobs.get_properties("configs", "app.json"))


def test_stage2_deleting_a_container_drops_its_entries():
    blobs, _ = small_service()
    for name in ("logs", "logs-archive"):
        blobs.create_container(name)
        blobs.put_blob(name, "app.log", b"line")
        blobs.get_properties(name, "app.log")
    blobs.delete_container("logs")
    blobs.create_container("logs")
    raises(BlobNotFound, 404, lambda: blobs.get_properties("logs", "app.log"))
    assert blobs.cache.keys() == ["logs-archive/app.log"]


# Stage 3: leases


def leased(duration=30, start=1000):
    blobs, clock = service(start)
    blobs.put_blob(*SETTINGS, b"v1")
    return blobs, clock, blobs.acquire_lease(*SETTINGS, duration)


def test_stage3_every_write_checks_the_lease():
    blobs, _ = service()
    blobs.put_blob("configs", "free.json", b"{}")
    raises(errors.LeaseNotHeld, 412, lambda: blobs.put_blob("configs", "free.json", b"x", lease_id="lease-1"))
    raises(errors.LeaseNotHeld, 412, lambda: blobs.set_metadata("configs", "free.json", {}, lease_id="lease-1"))

    blobs.put_blob(*SETTINGS, b"v1")
    lease_id = blobs.acquire_lease(*SETTINGS, 30)
    writes = (
        lambda **lease: blobs.put_blob(*SETTINGS, b"v2", **lease),
        lambda **lease: blobs.set_metadata(*SETTINGS, {"k": "v"}, **lease),
    )
    for write in writes:
        raises(errors.LeaseRequired, 412, lambda: write())
        raises(errors.LeaseNotHeld, 412, lambda: write(lease_id="not-a-lease"))
        write(lease_id=lease_id)
    raises(errors.LeaseRequired, 412, lambda: blobs.delete_blob(*SETTINGS))
    raises(errors.LeaseNotHeld, 412, lambda: blobs.delete_blob(*SETTINGS, lease_id="not-a-lease"))
    blobs.delete_blob(*SETTINGS, lease_id=lease_id)
    raises(BlobNotFound, 404, lambda: blobs.get_blob(*SETTINGS))


def test_stage3_a_lease_ends_exactly_at_its_duration():
    blobs, clock, lease_id = leased(duration=15)
    clock.advance(14)
    raises(errors.LeaseRequired, 412, lambda: blobs.put_blob(*SETTINGS, b"v2"))
    raises(errors.LeaseAlreadyPresent, 409, lambda: blobs.acquire_lease(*SETTINGS, 15))
    clock.advance(1)
    blobs.put_blob(*SETTINGS, b"v2")
    raises(errors.LeaseNotHeld, 412, lambda: blobs.put_blob(*SETTINGS, b"v3", lease_id=lease_id))
    assert blobs.acquire_lease(*SETTINGS, 15) != lease_id


def test_stage3_acquire_checks_the_duration_then_the_blob_then_the_lease():
    blobs, _, _ = leased()
    for bad in (0, 14, 61, -2):
        raises(errors.InvalidLeasePeriod, 400, lambda: blobs.acquire_lease(*SETTINGS, bad))
    raises(errors.InvalidLeasePeriod, 400, lambda: blobs.acquire_lease("configs", "missing.json", 5))
    raises(BlobNotFound, 404, lambda: blobs.acquire_lease("configs", "missing.json", 15))
    raises(ContainerNotFound, 404, lambda: blobs.acquire_lease("nope", "x.json", 15))
    raises(errors.LeaseAlreadyPresent, 409, lambda: blobs.acquire_lease(*SETTINGS, 15))
    blobs.put_blob("configs", "other.json", b"{}")
    for good in (15, 60, -1):
        blobs.release_lease("configs", "other.json", blobs.acquire_lease("configs", "other.json", good))


def test_stage3_renew_runs_a_full_duration_from_now():
    blobs, clock, lease_id = leased(duration=20)
    clock.advance(10)
    blobs.renew_lease(*SETTINGS, lease_id)
    clock.advance(19)
    raises(errors.LeaseRequired, 412, lambda: blobs.put_blob(*SETTINGS, b"v2"))
    clock.advance(1)
    blobs.put_blob(*SETTINGS, b"v2")


def test_stage3_an_expired_lease_renews_until_someone_else_leases():
    blobs, clock, lease_id = leased(duration=15)
    clock.advance(40)
    blobs.renew_lease(*SETTINGS, lease_id)
    raises(errors.LeaseRequired, 412, lambda: blobs.put_blob(*SETTINGS, b"v2"))
    clock.advance(15)
    other = blobs.acquire_lease(*SETTINGS, 15)
    raises(errors.LeaseIdMismatch, 409, lambda: blobs.renew_lease(*SETTINGS, lease_id))
    raises(errors.LeaseIdMismatch, 409, lambda: blobs.release_lease(*SETTINGS, lease_id))
    blobs.release_lease(*SETTINGS, other)


def test_stage3_release_ends_the_lease_for_good():
    blobs, clock, lease_id = leased()
    raises(errors.LeaseIdMismatch, 409, lambda: blobs.release_lease(*SETTINGS, "not-a-lease"))
    blobs.release_lease(*SETTINGS, lease_id)
    raises(errors.LeaseNotPresent, 409, lambda: blobs.release_lease(*SETTINGS, lease_id))
    raises(errors.LeaseNotPresent, 409, lambda: blobs.renew_lease(*SETTINGS, lease_id))
    raises(errors.LeaseNotPresent, 409, lambda: blobs.break_lease(*SETTINGS))
    blobs.put_blob(*SETTINGS, b"v2")

    expired = blobs.acquire_lease(*SETTINGS, 15)
    clock.advance(100)
    blobs.release_lease(*SETTINGS, expired)
    raises(errors.LeaseNotPresent, 409, lambda: blobs.renew_lease(*SETTINGS, expired))


def test_stage3_an_infinite_lease_lasts_until_it_is_broken():
    blobs, clock, lease_id = leased(duration=-1)
    clock.advance(10**6)
    raises(errors.LeaseRequired, 412, lambda: blobs.put_blob(*SETTINGS, b"v2"))
    blobs.renew_lease(*SETTINGS, lease_id)
    assert blobs.break_lease(*SETTINGS) == 0
    blobs.put_blob(*SETTINGS, b"v2")
    raises(errors.LeaseBroken, 409, lambda: blobs.renew_lease(*SETTINGS, lease_id))
    blobs.release_lease(*SETTINGS, lease_id)


def test_stage3_a_breaking_lease_still_holds_the_blob():
    blobs, clock, lease_id = leased(duration=60)
    clock.advance(10)
    assert blobs.break_lease(*SETTINGS, 20) == 20
    clock.advance(19)
    raises(errors.LeaseRequired, 412, lambda: blobs.put_blob(*SETTINGS, b"v2"))
    raises(errors.LeaseAlreadyPresent, 409, lambda: blobs.acquire_lease(*SETTINGS, 15))
    raises(errors.LeaseBroken, 409, lambda: blobs.renew_lease(*SETTINGS, lease_id))
    blobs.put_blob(*SETTINGS, b"v2", lease_id=lease_id)
    clock.advance(1)
    blobs.put_blob(*SETTINGS, b"v3")
    raises(errors.LeaseNotPresent, 409, lambda: blobs.break_lease(*SETTINGS))
    raises(errors.LeaseBroken, 409, lambda: blobs.renew_lease(*SETTINGS, lease_id))


def test_stage3_a_break_waits_for_the_shorter_of_period_and_time_left():
    blobs, clock, lease_id = leased(duration=30)
    clock.advance(10)
    assert blobs.break_lease(*SETTINGS, 45) == 20
    blobs.release_lease(*SETTINGS, lease_id)
    blobs.acquire_lease(*SETTINGS, 30)
    clock.advance(5)
    assert blobs.break_lease(*SETTINGS) == 25
    clock.advance(24)
    raises(errors.LeaseRequired, 412, lambda: blobs.put_blob(*SETTINGS, b"v2"))
    clock.advance(1)
    blobs.put_blob(*SETTINGS, b"v2")


def test_stage3_breaking_again_never_ends_later():
    blobs, clock, _ = leased(duration=-1)
    for bad in (-1, 61):
        raises(errors.InvalidLeasePeriod, 400, lambda: blobs.break_lease(*SETTINGS, bad))
    raises(BlobNotFound, 404, lambda: blobs.break_lease("configs", "missing.json"))
    assert blobs.break_lease(*SETTINGS, 30) == 30
    clock.advance(10)
    assert blobs.break_lease(*SETTINGS, 60) == 20
    assert blobs.break_lease(*SETTINGS, 5) == 5
    clock.advance(5)
    blobs.put_blob(*SETTINGS, b"v2")


def test_stage3_the_lease_is_checked_before_the_conditions():
    blobs, _, lease_id = leased()
    raises(errors.LeaseRequired, 412, lambda: blobs.put_blob(*SETTINGS, b"v2", if_match='"stale"'))
    raises(errors.LeaseRequired, 412, lambda: blobs.put_blob(*SETTINGS, b"v2", if_none_match="*"))
    raises(errors.LeaseRequired, 412, lambda: blobs.delete_blob(*SETTINGS, if_match='"stale"'))
    raises(ConditionNotMet, 412, lambda: blobs.put_blob(*SETTINGS, b"v2", if_match='"stale"', lease_id=lease_id))


def test_stage3_overwriting_keeps_the_lease_and_deleting_ends_it():
    blobs, _, lease_id = leased()
    blobs.put_blob(*SETTINGS, b"v2", lease_id=lease_id)
    raises(errors.LeaseRequired, 412, lambda: blobs.put_blob(*SETTINGS, b"v3"))
    blobs.delete_blob(*SETTINGS, lease_id=lease_id)
    blobs.put_blob(*SETTINGS, b"v4")
    raises(errors.LeaseNotPresent, 409, lambda: blobs.renew_lease(*SETTINGS, lease_id))
    assert blobs.acquire_lease(*SETTINGS, 15) != lease_id


def test_stage3_deleting_a_container_ends_only_its_leases():
    blobs, _, _ = leased()
    for name in ("logs", "logs-archive"):
        blobs.put_blob(name, "app.log", b"x")
        blobs.acquire_lease(name, "app.log", -1)
    blobs.delete_container("logs")
    blobs.create_container("logs")
    blobs.put_blob("logs", "app.log", b"y")
    raises(errors.LeaseRequired, 412, lambda: blobs.put_blob("logs-archive", "app.log", b"y"))
    raises(errors.LeaseRequired, 412, lambda: blobs.put_blob(*SETTINGS, b"y"))


def test_stage3_lease_calls_leave_the_blob_version_alone():
    blobs, clock = service()
    before = blobs.put_blob(*SETTINGS, b"v1")
    lease_id = blobs.acquire_lease(*SETTINGS, 15)
    clock.advance(5)
    blobs.renew_lease(*SETTINGS, lease_id)
    assert blobs.break_lease(*SETTINGS, 0) == 0
    blobs.release_lease(*SETTINGS, lease_id)
    assert blobs.get_blob(*SETTINGS).properties == before
    assert blobs.get_properties(*SETTINGS) == before
    blobs.put_blob(*SETTINGS, b"v2", if_match=before.etag)
