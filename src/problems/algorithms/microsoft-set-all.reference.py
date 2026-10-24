# setAll never touches the keys. It records one value and the moment it was
# written, and every key remembers the moment of its own last set. A get
# compares the two moments: the newer write wins.
#
# addAll works the same way with a running total. A set stores its value
# minus the total so far, and a get adds the total back, so every add made
# after the set lands on the key without visiting it.
from typing import Dict, Tuple

MISSING = -1


class SetAllMap:

    def __init__(self):
        # key -> (value minus the add total at the time, version of the set)
        self._entries: Dict[str, Tuple[int, int]] = {}
        self._version = 0  # goes up on every set and setAll
        self._all_value = 0  # the last setAll value, minus the add total then
        self._all_version = -1  # -1: no setAll yet
        self._added = 0  # every addAll delta so far

    def _tick(self) -> int:
        self._version += 1
        return self._version

    # ---- level 1 ----------------------------------------------------------
    def set(self, key: str, value: int) -> None:
        self._entries[key] = (value - self._added, self._tick())

    def get(self, key: str) -> int:
        entry = self._entries.get(key)
        if entry is None:
            return MISSING
        stored, version = entry
        if version < self._all_version:
            stored = self._all_value  # a setAll came after this key's set
        return stored + self._added

    def setAll(self, value: int) -> None:
        self._all_value = value - self._added
        self._all_version = self._tick()

    # ---- level 2 ----------------------------------------------------------
    def addAll(self, delta: int) -> None:
        self._added += delta

    def remove(self, key: str) -> bool:
        return self._entries.pop(key, None) is not None
