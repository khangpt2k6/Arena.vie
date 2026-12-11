# The ledger never applies a call when it arrives. It records the call, and a
# balance query replays every recorded call up to that time, in time order.
# That one decision makes late arrivals (level 2) cost nothing extra.
import heapq


def _drop_expired(credits, balance, now):
    """Remove credits whose window has closed, and return the new balance.

    A credit is usable while now < expires_at, and the heap is ordered by
    expires_at, so the expired ones are all at the top.
    """
    while credits and credits[0][0] <= now:
        balance -= heapq.heappop(credits)[2]
    return balance


def _spend(credits, amount):
    """Take amount from the credits that expire soonest."""
    while amount > 0:
        soonest = credits[0]
        used = min(amount, soonest[2])
        soonest[2] -= used
        amount -= used
        if soonest[2] == 0:
            heapq.heappop(credits)


class GPUCredits:

    def __init__(self):
        # (timestamp, arrival, amount, expires_at). expires_at is None for a
        # charge. Arrival is unique, so sorting gives time order with calls at
        # the same timestamp kept in the order they arrived.
        self._calls = []

    # ---- level 1 ----------------------------------------------------------
    def addCredit(self, creditId: str, amount: int, timestamp: int, expiration: int) -> None:
        self._calls.append((timestamp, len(self._calls), amount, timestamp + expiration))

    def charge(self, amount: int, timestamp: int) -> None:
        self._calls.append((timestamp, len(self._calls), amount, None))

    def getBalance(self, timestamp: int) -> int:
        credits = []  # min-heap of [expires_at, arrival, remaining]
        balance = 0   # total remaining over the heap

        for when, arrival, amount, expires_at in sorted(self._calls):
            if when > timestamp:
                break
            balance = _drop_expired(credits, balance, when)
            if expires_at is not None:
                heapq.heappush(credits, [expires_at, arrival, amount])
                balance += amount
            elif amount <= balance:
                balance -= amount
                _spend(credits, amount)
            # A charge larger than the balance is declined: nothing changes.

        return _drop_expired(credits, balance, timestamp)

    # ---- level 2 ----------------------------------------------------------
    # Calls now arrive in any timestamp order. Replaying from the recorded
    # calls already handles that, so nothing is added here.
