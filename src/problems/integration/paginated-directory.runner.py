import json as _json


class ApiClient:
    """Written by the judge. Scripted from the test input, and it misbehaves.

    A failure is a status to read, not an exception. The one thing that raises
    is asking for a path the script has no response left for, because that is a
    call the problem told you not to make.

    Nothing here actually waits. sleep advances a clock the runner reads back,
    so honouring Retry-After is judged as a number.
    """

    def __init__(self, script):
        self._script = script
        self._clock = 0
        self._calls = 0

    def get(self, path):
        queue = self._script.get(path)
        if not queue:
            raise RuntimeError('no scripted response left for ' + path)
        self._calls += 1
        return queue.pop(0)

    def sleep(self, seconds):
        self._clock += int(seconds)

    @property
    def elapsed(self):
        return self._clock

    @property
    def calls(self):
        return self._calls


_script = {}
_client = None
_directory = None

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split(None, 3)
    if not _parts:
        continue
    _cmd = _parts[0]
    if _cmd == 'Resp':
        _path = _parts[1]
        _status = int(_parts[2])
        _rest = _parts[3] if len(_parts) > 3 else ''
        if _rest == '!malformed':
            _body = 'this is not a json object'
        elif _rest.startswith('retry_after='):
            _body = {'retry_after': int(_rest.split('=')[1])}
        elif _rest:
            _body = _json.loads(_rest)
        else:
            _body = None
        _script.setdefault(_path, []).append((_status, _body))
    elif _cmd == 'Run':
        _client = ApiClient(_script)
        _directory = Directory(_client)
        emit('users ' + ','.join(_directory.all_user_ids()))
        emit('calls %d' % _client.calls)
        emit('slept %d' % _client.elapsed)
    elif _cmd == 'Fetch':
        emit('user ' + _json.dumps(_directory.fetch_user(_parts[1]), sort_keys=True))
        emit('calls %d' % _client.calls)
    else:
        raise ValueError('Unknown command: ' + _cmd)
