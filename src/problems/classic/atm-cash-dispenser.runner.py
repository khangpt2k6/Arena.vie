atm = None

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]

    if _cmd == 'New':
        atm = ATM([int(_value) for _value in _parts[1:]])
    elif _cmd == 'TryNew':
        try:
            ATM([int(_value) for _value in _parts[1:]])
            emit('trynew ok')
        except ValueError as _exc:
            emit('trynew error %s' % _exc)
    elif _cmd == 'Load':
        emit('load %s %d' % (
            _parts[1], atm.load(int(_parts[1]), int(_parts[2]))))
    elif _cmd == 'TryLoad':
        try:
            atm.load(int(_parts[1]), int(_parts[2]))
            emit('tryload ok')
        except ValueError as _exc:
            emit('tryload error %s' % _exc)
    elif _cmd == 'Count':
        emit('count %s %d' % (_parts[1], atm.count(int(_parts[1]))))
    elif _cmd == 'TryCount':
        try:
            atm.count(int(_parts[1]))
            emit('trycount ok')
        except ValueError as _exc:
            emit('trycount error %s' % _exc)
    elif _cmd == 'Total':
        emit('total %d' % atm.total())
    elif _cmd == 'Notes':
        emit('notes %d' % atm.notes())
    elif _cmd == 'Inv':
        _held = atm.inventory()
        emit('inv %d' % len(_held))
        for _line in _held:
            emit('  ' + _line)
    elif _cmd == 'Can':
        emit('can %s %s' % (
            _parts[1], 'true' if atm.can_dispense(int(_parts[1])) else 'false'))
    elif _cmd == 'TryCan':
        try:
            atm.can_dispense(int(_parts[1]))
            emit('trycan ok')
        except ValueError as _exc:
            emit('trycan error %s' % _exc)
    elif _cmd == 'Draw':
        _handed = atm.withdraw(int(_parts[1]))
        emit('draw %s %d' % (_parts[1], len(_handed)))
        for _line in _handed:
            emit('  ' + _line)
    elif _cmd == 'TryDraw':
        try:
            atm.withdraw(int(_parts[1]))
            emit('trydraw ok')
        except ValueError as _exc:
            emit('trydraw error %s' % _exc)
    elif _cmd == 'Empty':
        emit('empty %d' % atm.empty())
    else:
        raise ValueError('Unknown command: ' + _cmd)
