# Each key keeps its own history: the snap ids it was written in, and the
# value it held at the end of each. snap() only moves a counter, so it never
# copies the map, and getAt is a binary search in one key's history.
from bisect import bisect_right
from typing import Dict, List

# Values are never negative, so -1 can stand for "no value" in a history.
MISSING = -1


class KeyHistory:
    """Every value one key has had, at most one entry per snap id."""

    def __init__(self):
        self._snap_ids: List[int] = []  # increasing
        self._values: List[int] = []  # parallel to _snap_ids

    def write(self, snap_id: int, value: int) -> None:
        # A second write before the same snap replaces the first one, so the
        # ids stay strictly increasing and the search below stays right.
        if self._snap_ids and self._snap_ids[-1] == snap_id:
            self._values[-1] = value
        else:
            self._snap_ids.append(snap_id)
            self._values.append(value)

    def latest(self) -> int:
        return self._values[-1]

    def at(self, snap_id: int) -> int:
        """The value as of snap_id: the last write made at or before it."""
        index = bisect_right(self._snap_ids, snap_id) - 1
        return self._values[index] if index >= 0 else MISSING


class SnapshotMap:

    def __init__(self):
        self._histories: Dict[str, KeyHistory] = {}
        # The id the next snap() returns. Every write made now belongs to it.
        self._snap_id = 0

    # ---- level 1 ----------------------------------------------------------
    def put(self, key: str, value: int) -> None:
        if key not in self._histories:
            self._histories[key] = KeyHistory()
        self._histories[key].write(self._snap_id, value)

    def get(self, key: str) -> int:
        history = self._histories.get(key)
        return history.latest() if history else MISSING

    def snap(self) -> int:
        self._snap_id += 1
        return self._snap_id - 1

    def getAt(self, key: str, snapId: int) -> int:
        history = self._histories.get(key)
        return history.at(snapId) if history else MISSING

    # ---- level 2 ----------------------------------------------------------
    def remove(self, key: str) -> bool:
        # A tombstone, not a deletion: older snapshots still need the history.
        if self.get(key) == MISSING:
            return False
        self._histories[key].write(self._snap_id, MISSING)
        return True
