# One class across all three levels. The committed data is a plain dict, and
# every open transaction is a dict of only the keys it changed, kept on a
# stack with the innermost last. Nesting then costs nothing extra.
from typing import Dict, List, Optional

# Written into a transaction to say "this key is deleted here". A missing
# entry means "not touched here, ask the next one out", so a delete cannot
# just remove the entry.
_DELETED = object()


class KeyValueStore:
    """String keys to string values, with nested transactions."""

    def __init__(self) -> None:
        self._data: Dict[str, str] = {}
        self._open: List[Dict[str, object]] = []

    # ---- level 1 ----------------------------------------------------------
    def set(self, key: str, value: str) -> None:
        self._write(key, value)

    def get(self, key: str) -> Optional[str]:
        # The innermost transaction that touched the key has the last word.
        for changes in reversed(self._open):
            if key in changes:
                found = changes[key]
                return None if found is _DELETED else found
        return self._data.get(key)

    def delete(self, key: str) -> bool:
        if self.get(key) is None:
            return False
        self._write(key, _DELETED)
        return True

    # ---- level 2 ----------------------------------------------------------
    def begin(self) -> None:
        self._open.append({})

    def commit(self) -> bool:
        if not self._open:
            return False
        changes = self._open.pop()
        if self._open:
            # Into the parent, tombstones included, so a delete stays a delete.
            self._open[-1].update(changes)
        else:
            self._apply(changes)
        return True

    def rollback(self) -> bool:
        if not self._open:
            return False
        self._open.pop()
        return True

    def _write(self, key: str, value: object) -> None:
        if self._open:
            self._open[-1][key] = value
        else:
            self._apply({key: value})

    def _apply(self, changes: Dict[str, object]) -> None:
        """Make changes permanent: values are stored, tombstones remove."""
        for key, value in changes.items():
            if value is _DELETED:
                self._data.pop(key, None)
            else:
                self._data[key] = value
