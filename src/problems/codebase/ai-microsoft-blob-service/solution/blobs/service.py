from blobs.cache import MetadataCache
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

    # ---------------------------------------------------------- containers

    def create_container(self, name: str) -> None:
        check_container_name(name)
        self.store.create_container(name)

    def delete_container(self, name: str) -> None:
        self.store.delete_container(name)
        self.cache.invalidate_container(name)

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
    ) -> BlobProperties:
        check_blob_name(name)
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
    ) -> BlobProperties:
        props = self.store.set_metadata(container, name, metadata, if_match=if_match)
        self.cache.invalidate(props.path)
        return props

    def delete_blob(self, container: str, name: str, *, if_match: str | None = None) -> None:
        self.store.delete_blob(container, name, if_match=if_match)
        path = blob_path(container, name)
        self.cache.invalidate(path)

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
