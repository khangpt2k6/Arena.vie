"""Seeded failures for the sandbox.

Whether a request fails is a pure function of the seed, the request itself
(method, path and query) and how many times that same request has arrived.
It does not depend on what else the client sent in between, so a client that
handles every failure correctly sees exactly the same failures on every run,
and a token refresh or an extra call elsewhere does not move them around.
"""

import hashlib

# (weight, status) for a request that fails. 429 is the most common.
FAULTS = ((0.40, 429), (0.30, 503), (0.15, 500), (0.15, 502))

# The same request never fails more than this many times in a row by chance,
# so a client that retries a few times always gets through eventually.
MAX_STREAK = 3


def unit(*parts):
    """A number in [0, 1) that depends only on `parts`."""
    text = "|".join(str(part) for part in parts)
    digest = hashlib.sha256(text.encode("utf-8")).digest()
    return int.from_bytes(digest[:8], "big") / 2.0**64


class Chaos:
    def __init__(self, seed, rate):
        self.seed = seed
        self.rate = rate
        self._arrivals = {}
        self._streaks = {}
        self._forced = []

    def force(self, status, times=1, path=None, retry_after=1):
        """Make the next `times` matching requests fail with `status`."""
        self._forced.append({"status": status, "times": times, "path": path, "retry_after": retry_after})

    def draw(self, method, path, params):
        """None to let the request through, or (status, retry_after)."""
        for fault in self._forced:
            if fault["path"] is None or fault["path"] == path:
                fault["times"] -= 1
                if fault["times"] <= 0:
                    self._forced.remove(fault)
                return fault["status"], fault["retry_after"]

        identity = "%s %s?%s" % (method, path, "&".join("%s=%s" % pair for pair in sorted(params.items())))
        arrival = self._arrivals.get(identity, 0) + 1
        self._arrivals[identity] = arrival
        streak = self._streaks.get(identity, 0)
        if self.rate <= 0 or streak >= MAX_STREAK or unit(self.seed, identity, arrival, "fail") >= self.rate:
            self._streaks[identity] = 0
            return None

        self._streaks[identity] = streak + 1
        pick = unit(self.seed, identity, arrival, "kind")
        status = FAULTS[-1][1]
        for weight, candidate in FAULTS:
            if pick < weight:
                status = candidate
                break
            pick -= weight
        retry_after = 1 + int(unit(self.seed, identity, arrival, "wait") * 5)
        return status, retry_after
