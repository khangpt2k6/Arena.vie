from dataclasses import replace

from blobs.conditions import check_write
from blobs.errors import BlobNotFound, ContainerAlreadyExists, ContainerNotFound
from blobs.etag import EtagSource
from blobs.models import Blob, BlobProperties

DEFAULT_TYPE = "application/octet-stream"


class BlobStore:
    """Containers of blobs, in memory. The source of truth.

    The store knows nothing about the cache or about leases. A write checks
    its conditions against the stored blob, then stamps the new version with a
    fresh ETag and the clock's current second.
    """

    def __init__(self, clock):
        self.clock = clock
        self.etags = EtagSource()
        # container name -> blob name -> the blob's current version
        self._containers: dict[str, dict[str, Blob]] = {}

    # ---------------------------------------------------------- containers

    def create_container(self, name: str) -> None:
        if name in self._containers:
            raise ContainerAlreadyExists(name)
        self._containers[name] = {}

    def delete_container(self, name: str) -> None:
        """Delete a container and every blob in it."""
        self._blobs(name)
        del self._containers[name]

    def containers(self) -> list[str]:
        return sorted(self._containers)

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
        """Create a blob, or replace all of it."""
        blobs = self._blobs(container)
        current = blobs.get(name)
        check_write(current.properties if current else None, if_match, if_none_match)
        now = self.clock.now()
        props = BlobProperties(
            container=container,
            name=name,
            etag=self.etags.issue(now, len(content)),
            last_modified=now,
            size=len(content),
            content_type=content_type,
            metadata=dict(metadata or {}),
        )
        blobs[name] = Blob(props, bytes(content))
        return props

    def set_metadata(
        self,
        container: str,
        name: str,
        metadata: dict[str, str],
        *,
        if_match: str | None = None,
    ) -> BlobProperties:
        """Replace a blob's metadata. The bytes stay, but it is still a new version."""
        blob = self._blob(container, name)
        check_write(blob.properties, if_match, None)
        now = self.clock.now()
        props = replace(
            blob.properties,
            etag=self.etags.issue(now, blob.properties.size),
            last_modified=now,
            metadata=dict(metadata),
        )
        self._containers[container][name] = Blob(props, blob.content)
        return props

    def delete_blob(self, container: str, name: str, *, if_match: str | None = None) -> None:
        blob = self._blob(container, name)
        check_write(blob.properties, if_match, None)
        del self._containers[container][name]

    # ---------------------------------------------------------- reads

    def get_blob(self, container: str, name: str) -> Blob:
        return self._blob(container, name)

    def get_properties(self, container: str, name: str) -> BlobProperties:
        return self._blob(container, name).properties

    def list_blobs(self, container: str, prefix: str = "") -> list[BlobProperties]:
        """Properties of every blob whose name starts with `prefix`, sorted by name."""
        blobs = self._blobs(container)
        return [blobs[name].properties for name in sorted(blobs) if name.startswith(prefix)]

    def _blobs(self, container: str) -> dict[str, Blob]:
        blobs = self._containers.get(container)
        if blobs is None:
            raise ContainerNotFound(container)
        return blobs

    def _blob(self, container: str, name: str) -> Blob:
        blob = self._blobs(container).get(name)
        if blob is None:
            raise BlobNotFound(f"{container}/{name}")
        return blob
