"""Blob leases: a lock on one blob that runs out by itself.

"Stage 3" in README.md is the spec. Lease state lives here, keyed by blob
path, so the store and the cached properties never see it.
"""

from dataclasses import dataclass

from blobs.errors import InvalidLeasePeriod
from blobs.names import split_path

INFINITE = -1
MIN_DURATION = 15
MAX_DURATION = 60
MAX_BREAK = 60


def check_duration(duration: int) -> None:
    if duration != INFINITE and not MIN_DURATION <= duration <= MAX_DURATION:
        raise InvalidLeasePeriod(f"lease duration {duration}")


def check_break_period(period: int | None) -> None:
    if period is not None and not 0 <= period <= MAX_BREAK:
        raise InvalidLeasePeriod(f"break period {period}")


@dataclass
class Lease:
    lease_id: str
    duration: int               # seconds, or INFINITE
    expires_at: int | None      # first second it no longer holds the blob; None if it never expires
    breaks_at: int | None = None  # set once break_lease is called on it

    def holds(self, now: int) -> bool:
        """Active or breaking: either way, writes need this lease's id."""
        if self.expires_at is not None and now >= self.expires_at:
            return False
        return self.breaks_at is None or now < self.breaks_at

    def renew(self, now: int) -> None:
        if self.duration != INFINITE:
            self.expires_at = now + self.duration

    def start_break(self, now: int, period: int | None) -> int:
        """Begin (or shorten) the break. Returns the seconds until the blob is free."""
        left = None if self.expires_at is None else self.expires_at - now
        if period is None:
            wait = 0 if left is None else left
        else:
            wait = period if left is None else min(period, left)
        if self.breaks_at is not None:
            wait = min(wait, self.breaks_at - now)
        self.breaks_at = now + wait
        return wait


class LeaseTable:
    """The most recent lease of every blob that has one."""

    def __init__(self):
        self._leases: dict[str, Lease] = {}
        self._issued = 0

    def get(self, path: str) -> Lease | None:
        return self._leases.get(path)

    def start(self, path: str, duration: int, now: int) -> Lease:
        """A new lease on `path`, with an id no lease here has had. Replaces any earlier one."""
        self._issued += 1
        expires_at = None if duration == INFINITE else now + duration
        lease = Lease(f"lease-{self._issued}", duration, expires_at)
        self._leases[path] = lease
        return lease

    def drop(self, path: str) -> None:
        self._leases.pop(path, None)

    def drop_container(self, container: str) -> None:
        for path in [path for path in self._leases if split_path(path)[0] == container]:
            del self._leases[path]
