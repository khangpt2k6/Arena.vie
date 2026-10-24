# One timestamp per event type: the last time an event of that type was
# accepted. A rejected event changes nothing, so a type that keeps firing
# during its cooldown still gets through once the cooldown runs out. The
# global limit is a sliding window over accepted times, kept in a deque.
from collections import deque
from typing import Deque, Dict, Optional


class EventCooldown:

    def __init__(self, defaultCooldown: int):
        self._default = defaultCooldown
        self._cooldowns: Dict[str, int] = {}
        self._last_accepted: Dict[str, int] = {}
        # Level 2. None means no global limit has been set.
        self._limit: Optional[int] = None
        self._window = 0
        self._accepted: Deque[int] = deque()  # accepted times inside the window

    # ---- level 1 ----------------------------------------------------------
    def setCooldown(self, type: str, cooldown: int) -> None:
        self._cooldowns[type] = cooldown

    def tryFire(self, type: str, time: int) -> bool:
        if self.nextAllowed(type, time) != time:
            return False
        self._last_accepted[type] = time
        if self._limit is not None:
            self._accepted.append(time)
        return True

    # ---- level 2 ----------------------------------------------------------
    def setGlobalLimit(self, limit: int, window: int) -> None:
        self._limit = limit
        self._window = window

    # ---- level 3 ----------------------------------------------------------
    def nextAllowed(self, type: str, time: int) -> int:
        earliest = time
        last = self._last_accepted.get(type)
        if last is not None:
            earliest = max(earliest, last + self._cooldowns.get(type, self._default))
        if self._limit is not None:
            # An accepted time t still counts at `time` while t > time - window.
            while self._accepted and self._accepted[0] <= time - self._window:
                self._accepted.popleft()
            if len(self._accepted) >= self._limit:
                # A slot frees up once the limit-th newest event leaves the window.
                earliest = max(earliest, self._accepted[-self._limit] + self._window)
        return earliest
