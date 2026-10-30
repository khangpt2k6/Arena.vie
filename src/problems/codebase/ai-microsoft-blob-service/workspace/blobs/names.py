"""Container and blob names, and the path that joins them.

A path is "container/name". Container names never contain "/" and blob names
may ("deploy/settings.json"), so the first "/" in a path is always the split.
The cache is keyed by path.
"""

import re

from blobs.errors import InvalidName

# 3 to 63 characters: lowercase letters, digits and single hyphens, starting
# and ending with a letter or a digit.
_CONTAINER = re.compile(r"[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){2,62}")
MAX_BLOB_NAME = 1024


def check_container_name(name: str) -> None:
    if not _CONTAINER.fullmatch(name):
        raise InvalidName(f"container name {name!r}")


def check_blob_name(name: str) -> None:
    """1 to 1024 characters, and not ending in "/", which would name a folder."""
    if not name or len(name) > MAX_BLOB_NAME or name.endswith("/"):
        raise InvalidName(f"blob name {name!r}")


def blob_path(container: str, name: str) -> str:
    """blob_path("logs", "2026/10/app.log") == "logs/2026/10/app.log"."""
    return f"{container}/{name}"


def split_path(path: str) -> tuple[str, str]:
    """blob_path() undone: split_path("logs/2026/10/app.log") == ("logs", "2026/10/app.log")."""
    container, _, name = path.partition("/")
    return container, name
