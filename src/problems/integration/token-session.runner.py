import json as _json


class ApiClient:
    """Written by the judge. Scripted from the test input.

    Every request is written to the judged output as it is sent, with the
    token it carried, so the order of requests is part of the answer. Asking
    for a response the script does not have raises, because that is a request
    the statement said not to make.
    """

    def __init__(self):
        self._script = {}
        self._clock = 0

    def script(self, method, path, status, body):
        self._script.setdefault((method, path), []).append((status, body))

    def _answer(self, method, path):
        queue = self._script.get((method, path))
        if not queue:
            raise RuntimeError('no scripted response left for %s %s' % (method, path))
        return queue.pop(0)

    def post(self, path):
        status, body = self._answer('POST', path)
        emit('POST %s -> %d' % (path, status))
        return status, body

    def get(self, path, token):
        status, body = self._answer('GET', path)
        emit('GET %s [%s] -> %d' % (path, token, status))
        return status, body

    def now(self):
        return self._clock

    def advance(self, seconds):
        self._clock += seconds


def _show(value):
    return 'None' if value is None else _json.dumps(value, sort_keys=True)


_client = ApiClient()
_session = None

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split(None, 4)
    if not _parts:
        continue
    _cmd = _parts[0]
    if _cmd == 'Resp':
        _body = _json.loads(_parts[4]) if len(_parts) > 4 else None
        _client.script(_parts[1], _parts[2], int(_parts[3]), _body)
    elif _cmd == 'Tick':
        _client.advance(int(_parts[1]))
        emit('now %d' % _client.now())
    elif _cmd == 'Get':
        if _session is None:
            _session = Session(_client)
        emit('result ' + _show(_session.get(_parts[1])))
    else:
        raise ValueError('Unknown command: ' + _cmd)
