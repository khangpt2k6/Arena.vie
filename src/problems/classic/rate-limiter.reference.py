from collections import deque


class Limiter:
    """The contract the gateway knows. Nothing else about a limiter is visible."""

    def allow(self, key: str, timestamp: float) -> bool:
        raise NotImplementedError

    def remaining(self, key: str, timestamp: float) -> int:
        raise NotImplementedError


class FixedWindow(Limiter):
    """One counter per key per window index. Cheap, and bursty at the seam."""

    def __init__(self, limit: int, window: float) -> None:
        self.limit = int(limit)
        self.window = float(window)
        self._counts = {}

    def _index(self, timestamp: float) -> int:
        return int(timestamp // self.window)

    def _count(self, key: str, timestamp: float) -> int:
        index, count = self._counts.get(key, (None, 0))
        if index != self._index(timestamp):
            return 0
        return count

    def allow(self, key: str, timestamp: float) -> bool:
        count = self._count(key, timestamp)
        if count >= self.limit:
            return False
        self._counts[key] = (self._index(timestamp), count + 1)
        return True

    def remaining(self, key: str, timestamp: float) -> int:
        return max(0, self.limit - self._count(key, timestamp))


class SlidingWindowLog(Limiter):
    """Keeps the allowed timestamps and drops the ones that aged out."""

    def __init__(self, limit: int, window: float) -> None:
        self.limit = int(limit)
        self.window = float(window)
        self._log = {}

    def _trim(self, key: str, timestamp: float):
        entries = self._log.setdefault(key, deque())
        cutoff = timestamp - self.window
        while entries and entries[0] <= cutoff:
            entries.popleft()
        return entries

    def allow(self, key: str, timestamp: float) -> bool:
        entries = self._trim(key, timestamp)
        if len(entries) >= self.limit:
            return False
        entries.append(timestamp)
        return True

    def remaining(self, key: str, timestamp: float) -> int:
        return max(0, self.limit - len(self._trim(key, timestamp)))


class TokenBucket(Limiter):
    """Refills continuously, so it absorbs a burst and then paces the caller."""

    def __init__(self, capacity: int, refill_per_second: float) -> None:
        self.capacity = float(capacity)
        self.rate = float(refill_per_second)
        self._state = {}

    def _refill(self, key: str, timestamp: float) -> float:
        tokens, last = self._state.get(key, (self.capacity, timestamp))
        tokens = min(self.capacity, tokens + max(0.0, timestamp - last) * self.rate)
        self._state[key] = (tokens, timestamp)
        return tokens

    def allow(self, key: str, timestamp: float) -> bool:
        tokens = self._refill(key, timestamp)
        if tokens < 1.0:
            return False
        self._state[key] = (tokens - 1.0, timestamp)
        return True

    def remaining(self, key: str, timestamp: float) -> int:
        return int(self._refill(key, timestamp))


class Gateway:
    """Owns routing and counting. It has never heard of a window or a token."""

    def __init__(self) -> None:
        self._rules = {}
        self._allowed = 0
        self._rejected = 0

    def add_rule(self, route: str, limiter) -> None:
        self._rules[route] = limiter

    def request(self, timestamp: float, client: str, route: str) -> str:
        limiter = self._rules.get(route)
        if limiter is None or limiter.allow(client + '|' + route, timestamp):
            self._allowed += 1
            return 'allow'
        self._rejected += 1
        return 'reject'

    def stats(self) -> str:
        return 'allowed=%d rejected=%d' % (self._allowed, self._rejected)
