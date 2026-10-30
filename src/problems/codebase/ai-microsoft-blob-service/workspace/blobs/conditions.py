"""if_match and if_none_match, checked against the blob as it is right now.

`current` is None when the blob does not exist. A write checks its conditions
before it changes anything, so a refused write leaves the blob as it was.
"""

from blobs.errors import BlobAlreadyExists, ConditionNotMet
from blobs.etag import same_etag
from blobs.models import BlobProperties

ANY = "*"


def check_write(
    current: BlobProperties | None,
    if_match: str | None,
    if_none_match: str | None,
) -> None:
    """Raise if the write must not go ahead. "Conditional writes" in README.md is the spec."""
    if if_match is not None:
        if current is None:
            raise ConditionNotMet("if_match: the blob does not exist")
        if if_match != ANY and not same_etag(if_match, current.etag):
            raise ConditionNotMet(f"if_match {if_match}: the blob is at {current.etag}")

    if if_none_match is not None:
        if if_none_match == ANY:
            if current is not None:
                raise BlobAlreadyExists(current.path)
        elif current is not None and same_etag(if_none_match, current.etag):
            raise ConditionNotMet(f"if_none_match {if_none_match}: the blob is still at it")
