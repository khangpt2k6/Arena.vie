class TraceMiddleware:
    """A middleware written by the judge.

    It inherits from nothing you wrote and has exactly a name and a handle
    taking two arguments. A Pipeline that knows any concrete middleware class,
    or that calls anything else on a layer, fails every case using this.
    """

    def __init__(self, mark, log):
        self.name = mark
        self._log = log

    def handle(self, request, nxt):
        self._log.append('in:' + self.name)
        response = nxt(request)
        self._log.append('out:' + self.name)
        return response


class HaltMiddleware:
    """Another judge middleware. It never calls next."""

    name = 'halt'

    def __init__(self, answer):
        self._answer = answer

    def handle(self, request, nxt):
        return self._answer


_pipes = {}
_layers = {}
_logs = {}

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]

    if _cmd == 'Pipe':
        _pipes[_parts[1]] = Pipeline(Terminal(_parts[2]))
    elif _cmd == 'Tag':
        _layers[_parts[1]] = TagMiddleware(_parts[2])
    elif _cmd == 'Auth':
        _layers[_parts[1]] = AuthMiddleware(_parts[2])
    elif _cmd == 'Rewrite':
        _layers[_parts[1]] = RewriteMiddleware(_parts[2], _parts[3])
    elif _cmd == 'Cache':
        _layers[_parts[1]] = CacheMiddleware()
    elif _cmd == 'Trace':
        _logs[_parts[1]] = []
        _layers[_parts[1]] = TraceMiddleware(_parts[2], _logs[_parts[1]])
    elif _cmd == 'Halt':
        _layers[_parts[1]] = HaltMiddleware(_parts[2])
    elif _cmd == 'Use':
        _pipes[_parts[1]].use(_layers[_parts[2]])
    elif _cmd == 'Chain':
        # Use returns the pipeline, so the calls chain.
        _pipe = _pipes[_parts[1]]
        for _name in _parts[2].split(','):
            _pipe = _pipe.use(_layers[_name])
        emit('chain %s %s' % (_parts[1], _pipes[_parts[1]].names()))
    elif _cmd == 'Names':
        emit('names %s %s' % (_parts[1], _pipes[_parts[1]].names()))
    elif _cmd == 'Run':
        emit('run %s %s' % (_parts[2], _pipes[_parts[1]].handle(_parts[2])))
    elif _cmd == 'Log':
        emit('log %s %s' % (_parts[1], ' '.join(_logs[_parts[1]]) or '-'))
    elif _cmd == 'Stats':
        _layer = _layers[_parts[1]]
        emit('stats %s hits=%d misses=%d' % (_parts[1], _layer.hits, _layer.misses))
    else:
        raise ValueError('Unknown command: ' + _cmd)
