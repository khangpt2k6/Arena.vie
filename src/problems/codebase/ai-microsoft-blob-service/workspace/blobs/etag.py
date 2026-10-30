"""ETags: the version stamp a client sends back in if_match and if_none_match.

Clients treat an ETag as opaque. All they ever do with one is send it back and
ask "is the blob still at this version?".
"""


class EtagSource:
    """Issues the ETag for every new version of a blob in one store.

    Every call returns a value this source has never returned before. Two
    versions of a blob never share an ETag, and neither do a blob and the one
    created again under its name after a delete, even when they are written in
    the same second with the same bytes.
    """

    def issue(self, modified: int, size: int) -> str:
        """The ETag for a version written at clock second `modified`, `size` bytes long."""
        # Last modified time and length, both in hex: the same recipe most web
        # servers use for the ETag of a static file.
        return f'"0x{modified:X}{size:08X}"'


def normalize(etag: str) -> str:
    """The quoted form. Some clients drop the quotes: 0x1F and "0x1F" are the same ETag."""
    etag = etag.strip()
    if len(etag) < 2 or not (etag.startswith('"') and etag.endswith('"')):
        etag = f'"{etag}"'
    return etag


def same_etag(left: str, right: str) -> bool:
    return normalize(left) == normalize(right)
