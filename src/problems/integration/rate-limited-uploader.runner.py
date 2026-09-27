class ApiClient:
    """Written by the judge. Enforces its own rate limit on a virtual clock.

    The server keeps a token bucket with the same rule the statement gives, so
    a request sent without a token is rejected with 429. Every request is
    written to the judged output with the time it was sent. Statuses for an
    item can be scripted; an unscripted item returns 200.
    """

    def __init__(self, capacity, refill_seconds):
        self._capacity = capacity
        self._refill = refill_seconds
        self._tokens = capacity
        self._tick = 0
        self._clock = 0
        self._script = {}

    def script(self, path, statuses):
        self._script.setdefault(path, []).extend(statuses)

    def _refresh(self):
        tick = self._clock // self._refill
        if tick > self._tick:
            self._tokens = min(self._capacity, self._tokens + tick - self._tick)
            self._tick = tick

    def put(self, path):
        self._refresh()
        if self._tokens == 0:
            wait = (self._tick + 1) * self._refill - self._clock
            emit('t=%d PUT %s -> 429' % (self._clock, path))
            return 429, {'retry_after': wait}
        self._tokens -= 1
        queue = self._script.get(path)
        status = queue.pop(0) if queue else 200
        emit('t=%d PUT %s -> %d' % (self._clock, path, status))
        return status, None

    def now(self):
        return self._clock

    def sleep(self, seconds):
        self._clock += int(seconds)


_client = None
_uploader = None

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]
    if _cmd == 'New':
        _capacity, _refill = int(_parts[1]), int(_parts[2])
        _client = ApiClient(_capacity, _refill)
        _uploader = Uploader(_client, TokenBucket(_capacity, _refill))
    elif _cmd == 'Fail':
        _client.script('/items/' + _parts[1], [int(_code) for _code in _parts[2:]])
    elif _cmd == 'Idle':
        _client.sleep(int(_parts[1]))
        emit('now %d' % _client.now())
    elif _cmd == 'Upload':
        _ids = [] if _parts[2] == '-' else _parts[2].split(',')
        _done = _uploader.upload(_ids, int(_parts[1]))
        emit('uploaded ' + (','.join(_done) or '-'))
        emit('now %d' % _client.now())
    else:
        raise ValueError('Unknown command: ' + _cmd)
