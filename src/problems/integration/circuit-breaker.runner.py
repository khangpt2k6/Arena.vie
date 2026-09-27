import json as _json


class ApiClient:
    """Written by the judge. Scripted from the test input, with a virtual clock.

    Every request is written to the judged output with the time it was sent,
    so a request the breaker should have blocked shows up as an extra line.
    Asking for a path the script has no response left for raises.
    """

    def __init__(self):
        self._script = {}
        self._clock = 0

    def script(self, path, status, body):
        self._script.setdefault(path, []).append((status, body))

    def get(self, path):
        queue = self._script.get(path)
        if not queue:
            raise RuntimeError('no scripted response left for ' + path)
        status, body = queue.pop(0)
        emit('t=%d GET %s -> %d' % (self._clock, path, status))
        return status, body

    def now(self):
        return self._clock

    def advance(self, seconds):
        self._clock += seconds


_client = ApiClient()
_breaker = None
_service = None

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split(None, 3)
    if not _parts:
        continue
    _cmd = _parts[0]
    if _cmd == 'Resp':
        _body = _json.loads(_parts[3]) if len(_parts) > 3 else None
        _client.script(_parts[1], int(_parts[2]), _body)
    elif _cmd == 'New':
        _breaker = CircuitBreaker(int(_parts[1]), int(_parts[2]))
        _service = PriceService(_client, _breaker)
    elif _cmd == 'Price':
        emit('price %s %s' % (_parts[1], _service.price(_parts[1])))
    elif _cmd == 'State':
        emit('state ' + _breaker.state(_client.now()))
    elif _cmd == 'Tick':
        _client.advance(int(_parts[1]))
        emit('now %d' % _client.now())
    else:
        raise ValueError('Unknown command: ' + _cmd)
