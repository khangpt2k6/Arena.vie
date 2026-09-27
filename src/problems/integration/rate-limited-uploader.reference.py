UPLOADED = 'uploaded'
SKIPPED = 'skipped'
STOPPED = 'stopped'


class TokenBucket:
    """The client side copy of the server's rate limit.

    Tokens arrive at fixed multiples of refill_seconds rather than a fixed
    interval after the last request, so the bucket only has to remember which
    of those moments it has already counted.
    """

    def __init__(self, capacity, refill_seconds):
        self._capacity = capacity
        self._refill = refill_seconds
        self._tokens = capacity
        self._tick = 0

    def _refresh(self, now):
        tick = now // self._refill
        if tick > self._tick:
            self._tokens = min(self._capacity, self._tokens + tick - self._tick)
            self._tick = tick

    def wait_time(self, now) -> int:
        self._refresh(now)
        if self._tokens > 0:
            return 0
        return (self._tick + 1) * self._refill - now

    def take(self, now) -> None:
        self._refresh(now)
        self._tokens -= 1


class Uploader:
    """Uploads items in order without ever being rate limited."""

    MAX_ATTEMPTS = 3

    def __init__(self, client, bucket):
        self._client = client
        self._bucket = bucket

    def upload(self, item_ids, deadline) -> list[str]:
        uploaded = []
        for item_id in item_ids:
            outcome = self._send(item_id, deadline)
            if outcome == STOPPED:
                break
            if outcome == UPLOADED:
                uploaded.append(item_id)
        return uploaded

    def _send(self, item_id, deadline):
        for _ in range(self.MAX_ATTEMPTS):
            if not self._acquire(deadline):
                return STOPPED
            status, _body = self._client.put('/items/%s' % item_id)
            if status == 200:
                return UPLOADED
            if status != 503:
                return SKIPPED
        return SKIPPED

    def _acquire(self, deadline):
        """Wait for a token. False, without waiting, if that passes the deadline."""
        now = self._client.now()
        wait = self._bucket.wait_time(now)
        if now + wait > deadline:
            return False
        if wait:
            self._client.sleep(wait)
        self._bucket.take(self._client.now())
        return True
