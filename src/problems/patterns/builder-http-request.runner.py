_builders = {}
_requests = {}

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]
    if _cmd == 'New':
        _builders[_parts[1]] = RequestBuilder(_parts[2])
    elif _cmd == 'Method':
        _builders[_parts[1]].method(_parts[2])
    elif _cmd == 'Path':
        _builders[_parts[1]].path(_parts[2])
    elif _cmd == 'Query':
        _builders[_parts[1]].query(_parts[2], _parts[3])
    elif _cmd == 'Header':
        _builders[_parts[1]].header(_parts[2], _parts[3])
    elif _cmd == 'Body':
        _builders[_parts[1]].body(_raw.split(None, 2)[2])
    elif _cmd == 'Chain':
        # One expression. Any setter that forgets to return self breaks here.
        _builders[_parts[1]].method(_parts[2]).path(_parts[3]).query(
            _parts[4], _parts[5]
        ).header('x-chained', 'yes')
    elif _cmd == 'Build':
        _requests[_parts[1]] = _builders[_parts[2]].build()
    elif _cmd == 'TryBuild':
        try:
            _builders[_parts[1]].build()
            emit('trybuild %s ok' % _parts[1])
        except ValueError as _exc:
            emit('trybuild %s error %s' % (_parts[1], _exc))
    elif _cmd == 'Url':
        emit('url %s %s' % (_parts[1], _requests[_parts[1]].url))
    elif _cmd == 'Meth':
        emit('meth %s %s' % (_parts[1], _requests[_parts[1]].method))
    elif _cmd == 'Bodyof':
        _value = _requests[_parts[1]].body
        emit('body %s %s' % (_parts[1], '-' if _value is None else _value))
    elif _cmd == 'Headers':
        _headers = _requests[_parts[1]].headers
        emit('headers %s %s' % (
            _parts[1],
            ' '.join('%s=%s' % (_k, _headers[_k]) for _k in sorted(_headers)) or '-',
        ))
    elif _cmd == 'Poke':
        # The caller vandalises what headers gave back. A snapshot survives it.
        _requests[_parts[1]].headers['X-Injected'] = 'yes'
    elif _cmd == 'Render':
        emit('render %s' % _parts[1])
        for _line in _requests[_parts[1]].render().split('\n'):
            emit('  ' + _line)
    else:
        raise ValueError('Unknown command: ' + _cmd)
