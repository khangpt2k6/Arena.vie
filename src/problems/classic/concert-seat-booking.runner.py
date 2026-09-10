office = None

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]

    if _cmd == 'New':
        office = BoxOffice(
            int(_parts[1]), int(_parts[2]), int(_parts[3]), int(_parts[4]))
    elif _cmd == 'TryNew':
        try:
            BoxOffice(int(_parts[1]), int(_parts[2]), int(_parts[3]), int(_parts[4]))
            emit('trynew ok')
        except ValueError as _exc:
            emit('trynew error %s' % _exc)
    elif _cmd == 'Hold':
        emit('hold %s %s %d' % (
            _parts[1], _parts[2],
            office.hold(_parts[1], _parts[2], int(_parts[3]))))
    elif _cmd == 'TryHold':
        try:
            office.hold(_parts[1], _parts[2], int(_parts[3]))
            emit('tryhold ok')
        except ValueError as _exc:
            emit('tryhold error %s' % _exc)
    elif _cmd == 'Confirm':
        emit('confirm %s %s %d' % (
            _parts[1], _parts[2],
            office.confirm(_parts[1], _parts[2], int(_parts[3]))))
    elif _cmd == 'TryConfirm':
        try:
            office.confirm(_parts[1], _parts[2], int(_parts[3]))
            emit('tryconfirm ok')
        except ValueError as _exc:
            emit('tryconfirm error %s' % _exc)
    elif _cmd == 'Release':
        emit('release %s %s %s' % (
            _parts[1], _parts[2],
            'true' if office.release(_parts[1], _parts[2], int(_parts[3])) else 'false'))
    elif _cmd == 'Status':
        emit('status %s %s' % (
            _parts[1], office.status(_parts[1], int(_parts[2]))))
    elif _cmd == 'TryStatus':
        try:
            office.status(_parts[1], int(_parts[2]))
            emit('trystatus ok')
        except ValueError as _exc:
            emit('trystatus error %s' % _exc)
    elif _cmd == 'Seats':
        _mine = office.seats_of(_parts[1], int(_parts[2]))
        emit('seats %s %s' % (_parts[1], ','.join(_mine) if _mine else '-'))
    elif _cmd == 'Avail':
        emit('avail %d' % office.available(int(_parts[1])))
    elif _cmd == 'Revenue':
        emit('revenue %d' % office.revenue())
    elif _cmd == 'Rows':
        _plan = office.rows(int(_parts[1]))
        emit('rows %d' % len(_plan))
        for _line in _plan:
            emit('  ' + _line)
    else:
        raise ValueError('Unknown command: ' + _cmd)
