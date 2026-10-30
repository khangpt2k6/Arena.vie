from blobs.cache import MetadataCache
from blobs.errors import (
    LeaseAlreadyPresent,
    LeaseBroken,
    LeaseIdMismatch,
    LeaseNotHeld,
    LeaseNotPresent,
    LeaseRequired,
)
from blobs.leases import Lease, LeaseTable, check_break_period, check_duration
from blobs.models import Blob, BlobProperties
from blobs.names import blob_path, check_blob_name, check_container_name
from blobs.store import DEFAULT_TYPE, BlobStore


class BlobService:
    """The front door: one method per REST call a client SDK makes.

    Names are checked here. The store holds the data, and the cache sits in
    front of it for get_properties, which clients call far more than anything
    else.
    """

    def __init__(self, store: BlobStore, cache: MetadataCache, clock):
        self.store = store
        self.cache = cache
        self.clock = clock
        self.leases = LeaseTable()

    # ---------------------------------------------------------- containers

    def create_container(self, name: str) -> None:
        check_container_name(name)
        self.store.create_container(name)

    def delete_container(self, name: str) -> None:
        self.store.delete_container(name)
        self.cache.invalidate_container(name)
        self.leases.drop_container(name)

    def list_blobs(self, container: str, prefix: str = "") -> list[BlobProperties]:
        return self.store.list_blobs(container, prefix)

    # ---------------------------------------------------------- writes

    def put_blob(
        self,
        container: str,
        name: str,
        content: bytes,
        *,
        content_type: str = DEFAULT_TYPE,
        metadata: dict[str, str] | None = None,
        if_match: str | None = None,
        if_none_match: str | None = None,
        lease_id: str | None = None,
    ) -> BlobProperties:
        check_blob_name(name)
        self._check_write_lease(container, name, lease_id)
        props = self.store.put_blob(
            container,
            name,
            content,
            content_type=content_type,
            metadata=metadata,
            if_match=if_match,
            if_none_match=if_none_match,
        )
        self.cache.invalidate(props.path)
        return props

    def set_metadata(
        self,
        container: str,
        name: str,
        metadata: dict[str, str],
        *,
        if_match: str | None = None,
        lease_id: str | None = None,
    ) -> BlobProperties:
        self._check_write_lease(container, name, lease_id)
        props = self.store.set_metadata(container, name, metadata, if_match=if_match)
        self.cache.invalidate(props.path)
        return props

    def delete_blob(
        self,
        container: str,
        name: str,
        *,
        if_match: str | None = None,
        lease_id: str | None = None,
    ) -> None:
        self._check_write_lease(container, name, lease_id)
        self.store.delete_blob(container, name, if_match=if_match)
        path = blob_path(container, name)
        self.cache.invalidate(path)
        self.leases.drop(path)

    # ---------------------------------------------------------- reads

    def get_blob(self, container: str, name: str) -> Blob:
        """Bytes always come from the store. Only properties are cached."""
        return self.store.get_blob(container, name)

    def get_properties(self, container: str, name: str) -> BlobProperties:
        """Read through the cache: serve a live entry, or read the store and remember it."""
        path = blob_path(container, name)
        cached = self.cache.get(path)
        if cached is not None:
            return cached
        props = self.store.get_properties(container, name)
        self.cache.put(path, props)
        return props

    # ---------------------------------------------------------- leases

    def acquire_lease(self, container: str, name: str, duration: int) -> str:
        check_duration(duration)
        self.store.get_properties(container, name)
        path = blob_path(container, name)
        now = self.clock.now()
        current = self.leases.get(path)
        if current is not None and current.holds(now):
            raise LeaseAlreadyPresent(path)
        return self.leases.start(path, duration, now).lease_id

    def renew_lease(self, container: str, name: str, lease_id: str) -> None:
        lease = self._lease_named(container, name, lease_id)
        if lease.breaks_at is not None:
            raise LeaseBroken(blob_path(container, name))
        lease.renew(self.clock.now())

    def release_lease(self, container: str, name: str, lease_id: str) -> None:
        self._lease_named(container, name, lease_id)
        self.leases.drop(blob_path(container, name))

    def break_lease(self, container: str, name: str, break_period: int | None = None) -> int:
        check_break_period(break_period)
        self.store.get_properties(container, name)
        path = blob_path(container, name)
        now = self.clock.now()
        lease = self.leases.get(path)
        if lease is None or not lease.holds(now):
            raise LeaseNotPresent(path)
        return lease.start_break(now, break_period)

    def _lease_named(self, container: str, name: str, lease_id: str) -> Lease:
        """The blob's lease, for renew and release, after the checks they share."""
        self.store.get_properties(container, name)
        path = blob_path(container, name)
        lease = self.leases.get(path)
        if lease is None:
            raise LeaseNotPresent(path)
        if lease.lease_id != lease_id:
            raise LeaseIdMismatch(path)
        return lease

    def _check_write_lease(self, container: str, name: str, lease_id: str | None) -> None:
        """Runs before the store, so the lease is checked before if_match and if_none_match."""
        path = blob_path(container, name)
        lease = self.leases.get(path)
        if lease is not None and lease.holds(self.clock.now()):
            if lease_id is None:
                raise LeaseRequired(path)
            if lease_id != lease.lease_id:
                raise LeaseNotHeld(path)
        elif lease_id is not None:
            raise LeaseNotHeld(path)
