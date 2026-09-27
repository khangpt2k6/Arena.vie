class CircuitBreaker:
    """Stops calls to a failing service, then lets one trial call through.

    The state is never stored as a string. It is derived from two facts, the
    consecutive failure count and the time the breaker opened, so there is no
    timer to fire: half open simply means the cooldown has passed.
    """

    def __init__(self, failure_threshold, cooldown):
        self._threshold = failure_threshold
        self._cooldown = cooldown
        self._failures = 0
        self._opened_at = None

    def state(self, now) -> str:
        if self._opened_at is None:
            return 'closed'
        if now >= self._opened_at + self._cooldown:
            return 'half_open'
        return 'open'

    def allow(self, now) -> bool:
        return self.state(now) != 'open'

    def record_success(self) -> None:
        self._failures = 0
        self._opened_at = None

    def record_failure(self, now) -> None:
        if self._opened_at is not None:
            # Only a half open trial can fail while opened_at is set, because
            # an open breaker lets nothing through. It reopens from now.
            self._opened_at = now
            return
        self._failures += 1
        if self._failures >= self._threshold:
            self._opened_at = now


class PriceService:
    """Reads prices through the breaker and falls back to the last good value."""

    def __init__(self, client, breaker):
        self._client = client
        self._breaker = breaker
        self._last_good = {}

    def price(self, sku) -> int | None:
        now = self._client.now()
        if not self._breaker.allow(now):
            return self._last_good.get(sku)
        status, body = self._client.get('/prices/%s' % sku)
        if status == 200:
            self._breaker.record_success()
            self._last_good[sku] = body['price']
            return body['price']
        if status >= 500:
            self._breaker.record_failure(now)
            return self._last_good.get(sku)
        return None
