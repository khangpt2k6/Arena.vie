import pytest

from blobs.app import build_service
from blobs.clock import ManualClock
from blobs.errors import BlobAlreadyExists, ConditionNotMet

SETTINGS = ("configs", "deploy/settings.json")


def service(start=1000):
    clock = ManualClock(start)
    return build_service(clock=clock), clock


def test_stage1_a_write_stamps_an_etag_and_the_time():
    blobs, clock = service()
    first = blobs.put_blob(*SETTINGS, b'{"replicas": 3}')
    assert first.etag.startswith('"') and first.etag.endswith('"')
    assert (first.size, first.last_modified) == (15, 1000)
    clock.advance(5)
    second = blobs.put_blob(*SETTINGS, b'{"replicas": 30}')
    assert second.etag != first.etag
    assert second.last_modified == 1005


def test_stage1_if_none_match_star_creates_only_once():
    blobs, _ = service()
    blobs.put_blob(*SETTINGS, b"v1", if_none_match="*")
    with pytest.raises(BlobAlreadyExists) as info:
        blobs.put_blob(*SETTINGS, b"v2", if_none_match="*")
    assert info.value.status == 409
    assert blobs.get_blob(*SETTINGS).content == b"v1"


def test_stage1_if_match_with_the_current_etag_goes_ahead():
    blobs, clock = service()
    read = blobs.put_blob(*SETTINGS, b'{"replicas": 3}')
    clock.advance(1)
    blobs.put_blob(*SETTINGS, b'{"replicas": 5}', if_match=read.etag)
    assert blobs.get_blob(*SETTINGS).content == b'{"replicas": 5}'


def test_stage1_racing_deploys_lose_no_update():
    blobs, _ = service()
    read = blobs.put_blob(*SETTINGS, b'{"replicas": 3}')
    # Two deploys read that version. The faster one writes first, then the slower one.
    blobs.put_blob(*SETTINGS, b'{"replicas": 5}', if_match=read.etag)
    with pytest.raises(ConditionNotMet) as info:
        blobs.put_blob(*SETTINGS, b'{"replicas": 4}', if_match=read.etag)
    assert info.value.status == 412
    assert blobs.get_blob(*SETTINGS).content == b'{"replicas": 5}'
