import pytest

from blobs import errors
from blobs.app import build_service
from blobs.clock import ManualClock

SETTINGS = ("configs", "deploy/settings.json")


def leased(duration=30):
    clock = ManualClock(1000)
    service = build_service(clock=clock)
    service.put_blob(*SETTINGS, b"v1")
    lease_id = service.acquire_lease(*SETTINGS, duration)
    return service, clock, lease_id


def test_stage3_a_leased_blob_needs_its_lease_id():
    service, _, lease_id = leased()
    with pytest.raises(errors.LeaseRequired) as info:
        service.put_blob(*SETTINGS, b"v2")
    assert info.value.status == 412
    with pytest.raises(errors.LeaseNotHeld):
        service.put_blob(*SETTINGS, b"v2", lease_id="not-" + lease_id)
    service.put_blob(*SETTINGS, b"v2", lease_id=lease_id)
    assert service.get_blob(*SETTINGS).content == b"v2"


def test_stage3_a_lease_runs_out_after_its_duration():
    service, clock, _ = leased(duration=15)
    clock.advance(14)
    with pytest.raises(errors.LeaseRequired):
        service.delete_blob(*SETTINGS)
    clock.advance(1)
    service.delete_blob(*SETTINGS)


def test_stage3_release_frees_the_blob_at_once():
    service, _, lease_id = leased()
    service.release_lease(*SETTINGS, lease_id)
    service.set_metadata(*SETTINGS, {"owner": "deploy-bot"})
    second = service.acquire_lease(*SETTINGS, 15)
    assert second != lease_id
    with pytest.raises(errors.LeaseAlreadyPresent) as info:
        service.acquire_lease(*SETTINGS, 15)
    assert info.value.status == 409
