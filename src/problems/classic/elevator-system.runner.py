system = None

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]
    if _cmd == 'New':
        system = ElevatorSystem(int(_parts[1]), int(_parts[2]))
    elif _cmd == 'Ext':
        emit('ext %s %s E%d' % (
            _parts[1], _parts[2],
            system.request_external(int(_parts[1]), _parts[2]),
        ))
    elif _cmd == 'Int':
        system.request_internal(int(_parts[1]), int(_parts[2]))
    elif _cmd == 'TryExt':
        try:
            system.request_external(int(_parts[1]), _parts[2])
            emit('tryext ok')
        except ValueError as _exc:
            emit('tryext error %s' % _exc)
    elif _cmd == 'TryInt':
        try:
            system.request_internal(int(_parts[1]), int(_parts[2]))
            emit('tryint ok')
        except ValueError as _exc:
            emit('tryint error %s' % _exc)
    elif _cmd == 'Oos':
        system.set_service(int(_parts[1]), False)
    elif _cmd == 'Ins':
        system.set_service(int(_parts[1]), True)
    elif _cmd == 'Step':
        for _ in range(int(_parts[1]) if len(_parts) > 1 else 1):
            _events = system.step()
            emit('step ' + (' '.join(_events) if _events else '-'))
    elif _cmd == 'Status':
        emit('status ' + system.status())
    else:
        raise ValueError('Unknown command: ' + _cmd)
