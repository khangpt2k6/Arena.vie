"""Seeded failures for the sandbox.

Whether a refund request fails is a pure function of the seed, the request
body and how many times that same body has arrived. The Idempotency-Key is
not part of it, so the failures land in the same places whatever keys a
client sends, and a client that handles them correctly sees the same run
every time.

The dangerous ones are the last two kinds below: the refund is made, and the
answer is lost on the way back.
"""

import hashlib
import json

# (weight, kind) for a request that fails.
FAULTS = (
    (0.20, 429),                    # rate limited, nothing happened
    (0.15, 503),                    # unavailable, nothing happened
    (0.10, 500),                    # failed before doing anything
    (0.15, "timeout"),              # lost on the way in, nothing happened
    (0.20, "commit_then_502"),      # refund made, the answer is a 502
    (0.20, "commit_then_timeout"),  # refund made, the answer never arrives
)

KINDS = {kind for _weight, kind in FAULTS} | {502}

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

    def force(self, kind, times=1, charge=None, retry_after=1):
        """Make the next `times` refund requests (for `charge`, if given) fail as `kind`."""
        if kind not in KINDS:
            raise ValueError("unknown fault %r, expected one of %s" % (kind, sorted(map(str, KINDS))))
        self._forced.append({"kind": kind, "times": times, "charge": charge, "retry_after": retry_after})

    def draw(self, body):
        """None to let the request through, or (kind, retry_after)."""
        charge = body.get("charge") if isinstance(body, dict) else None
        for fault in self._forced:
            if fault["charge"] is None or fault["charge"] == charge:
                fault["times"] -= 1
                if fault["times"] <= 0:
                    self._forced.remove(fault)
                return fault["kind"], fault["retry_after"]

        identity = json.dumps(body, sort_keys=True)
        arrival = self._arrivals.get(identity, 0) + 1
        self._arrivals[identity] = arrival
        streak = self._streaks.get(identity, 0)
        if self.rate <= 0 or streak >= MAX_STREAK or unit(self.seed, identity, arrival, "fail") >= self.rate:
            self._streaks[identity] = 0
            return None

        self._streaks[identity] = streak + 1
        pick = unit(self.seed, identity, arrival, "kind")
        kind = FAULTS[-1][1]
        for weight, candidate in FAULTS:
            if pick < weight:
                kind = candidate
                break
            pick -= weight
        retry_after = 1 + int(unit(self.seed, identity, arrival, "wait") * 5)
        return kind, retry_after
