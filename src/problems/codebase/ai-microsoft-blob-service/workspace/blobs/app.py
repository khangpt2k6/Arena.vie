import json

from blobs.cache import MetadataCache
from blobs.clock import SystemClock
from blobs.service import BlobService
from blobs.store import BlobStore


def build_service(config_path: str = "config/service.json", clock=None) -> BlobService:
    """The service wired from `config_path`, its containers created, the way main.py runs it."""
    with open(config_path, encoding="utf-8") as handle:
        config = json.load(handle)
    clock = clock or SystemClock()
    cache = MetadataCache(config["cache"]["capacity"], config["cache"]["ttl_seconds"], clock)
    service = BlobService(BlobStore(clock), cache, clock)
    for name in config["containers"]:
        service.create_container(name)
    return service
