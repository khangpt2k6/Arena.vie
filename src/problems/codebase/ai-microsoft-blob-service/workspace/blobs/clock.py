import time


class SystemClock:
    """Real time, in whole seconds. Only a deployed service would use this."""

    def now(self) -> int:
        return int(time.time())


class ManualClock:
    """A clock that stands still until it is told to move. Tests and main.py use it."""

    def __init__(self, start: int = 0):
        self._now = start

    def now(self) -> int:
        return self._now

    def advance(self, seconds: int) -> None:
        self._now += seconds
