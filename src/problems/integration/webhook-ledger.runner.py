import json as _json


class ApiClient:
    """Written by the judge. Scripted from the test input, and it counts calls.

    A failure is a status, not an exception. Asking for a path the script has
    no response left for raises, because that is a call the statement said not
    to make.
    """

    def __init__(self):
        self._script = {}
        self._calls = 0

    def script(self, path, status, body):
        self._script.setdefault(path, []).append((status, body))

    def get(self, path):
        queue = self._script.get(path)
        if not queue:
            raise RuntimeError('no scripted response left for ' + path)
        self._calls += 1
        return queue.pop(0)

    @property
    def calls(self):
        return self._calls


_client = ApiClient()
_ledger = None


def _ledger_for(client):
    global _ledger
    if _ledger is None:
        _ledger = Ledger(client)
    return _ledger


for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split(None, 3)
    if not _parts:
        continue
    _cmd = _parts[0]
    if _cmd == 'Resp':
        _rest = _parts[3] if len(_parts) > 3 else ''
        if _rest == '!malformed':
            _body = 'upstream error page'
        else:
            _body = _json.loads(_rest) if _rest else None
        _client.script(_parts[1], int(_parts[2]), _body)
    elif _cmd == 'Event':
        _event = {'id': _parts[1], 'order_id': _parts[2], 'version': int(_parts[3])}
        emit('handle %s %s' % (_parts[1], _ledger_for(_client).handle(_event)))
        emit('calls %d' % _client.calls)
    elif _cmd == 'Status':
        emit('status %s %s' % (_parts[1], _ledger_for(_client).status(_parts[1])))
    elif _cmd == 'Revenue':
        emit('revenue %d' % _ledger_for(_client).revenue())
    else:
        raise ValueError('Unknown command: ' + _cmd)
