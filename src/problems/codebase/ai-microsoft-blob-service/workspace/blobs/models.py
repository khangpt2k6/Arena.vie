from dataclasses import dataclass, field

from blobs.names import blob_path


@dataclass(frozen=True)
class BlobProperties:
    """What a HEAD returns: everything about one version of a blob except its bytes."""

    container: str
    name: str
    etag: str               # quoted and opaque, like "0x6AB0FC80..."; compare with same_etag()
    last_modified: int      # clock second of the write that made this version
    size: int               # length of the content in bytes
    content_type: str = "application/octet-stream"
    metadata: dict[str, str] = field(default_factory=dict)

    @property
    def path(self) -> str:
        return blob_path(self.container, self.name)


@dataclass(frozen=True)
class Blob:
    """A GET: one version's properties and its bytes, read together."""

    properties: BlobProperties
    content: bytes
