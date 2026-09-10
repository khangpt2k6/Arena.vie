junction = None

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]

    if _cmd == 'New':
        junction = Intersection(int(_parts[1]), int(_parts[2]), _parts[3:])
    elif _cmd == 'TryNew':
        try:
            Intersection(int(_parts[1]), int(_parts[2]), _parts[3:])
            emit('trynew ok')
        except ValueError as _exc:
            emit('trynew error %s' % _exc)
    elif _cmd == 'Tick':
        # Tick <n>: n defaults to one, and every tick reports its own phase.
        for _ in range(int(_parts[1]) if len(_parts) > 1 else 1):
            emit('tick %s' % junction.tick())
    elif _cmd == 'Light':
        emit('light %s %s' % (_parts[1], junction.light(_parts[1])))
    elif _cmd == 'TryLight':
        try:
            junction.light(_parts[1])
            emit('trylight ok')
        except ValueError as _exc:
            emit('trylight error %s' % _exc)
    elif _cmd == 'Green':
        emit('green %s' % junction.green())
    elif _cmd == 'Lights':
        _shown = junction.lights()
        emit('lights %d' % len(_shown))
        for _line in _shown:
            emit('  ' + _line)
    elif _cmd == 'Elapsed':
        emit('elapsed %d' % junction.elapsed())
    elif _cmd == 'Request':
        emit('request %s %d' % (_parts[1], junction.request(_parts[1])))
    elif _cmd == 'Pending':
        emit('pending %s' % junction.pending())
    elif _cmd == 'Arrive':
        emit('arrive %s %d' % (_parts[1], junction.arrive(_parts[1])))
    elif _cmd == 'Waiting':
        emit('waiting %s %d' % (_parts[1], junction.waiting(_parts[1])))
    elif _cmd == 'Press':
        emit('press %d' % junction.press())
    elif _cmd == 'Walk':
        emit('walk %s' % ('true' if junction.walk() else 'false'))
    else:
        raise ValueError('Unknown command: ' + _cmd)
