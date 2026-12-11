import json as _json


class MazeClient:
    """Written by the judge. Every room answers from a script in the test input.

    A failed request is a status to read, not an exception. The one thing that
    raises is asking for a URL the script has no response left for, because
    that is a request the problem told you not to make: a room you already
    read, or one more retry than the rules allow.
    """

    def __init__(self, script):
        self._script = script
        self._calls = 0
        self._errors = 0

    def get(self, url):
        queue = self._script.get(url)
        if not queue:
            raise RuntimeError('no scripted response left for ' + str(url))
        self._calls += 1
        status, body = queue.pop(0)
        if status != 200:
            self._errors += 1
        return status, body

    @property
    def calls(self):
        return self._calls

    @property
    def errors(self):
        return self._errors


_script = {}

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split(None, 3)
    if not _parts:
        continue
    _cmd = _parts[0]
    if _cmd == 'Room':
        _url = _parts[1]
        _status = int(_parts[2])
        _rest = _parts[3] if len(_parts) > 3 else ''
        if _rest == '!garbled':
            _body = 'upstream connect error'
        elif _rest:
            _body = _json.loads(_rest)
        else:
            _body = None
        _script.setdefault(_url, []).append((_status, _body))
    elif _cmd == 'Run':
        _client = MazeClient(_script)
        _found = MazeRunner(_client).find_exit(_parts[1])
        emit('exit %s' % (_found if _found is not None else 'none'))
        emit('calls %d' % _client.calls)
        # Only a maze that misbehaved reports how often it did.
        if _client.errors:
            emit('errors %d' % _client.errors)
    else:
        raise ValueError('Unknown command: ' + _cmd)
