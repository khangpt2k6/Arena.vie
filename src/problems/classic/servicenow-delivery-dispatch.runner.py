hub = None


def _name(value):
    return 'none' if value is None else value


for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]

    if _cmd == 'New':
        hub = Dispatcher(int(_parts[1]))
    elif _cmd == 'Partner':
        emit('partner %s %s' % (
            _parts[1],
            'true' if hub.add_partner(_parts[1], int(_parts[2]), int(_parts[3])) else 'false'))
    elif _cmd == 'Place':
        emit('place %s %s' % (
            _parts[1], _name(hub.place(_parts[1], int(_parts[2]), int(_parts[3])))))
    elif _cmd == 'TryPlace':
        try:
            hub.place(_parts[1], int(_parts[2]), int(_parts[3]))
            emit('tryplace ok')
        except ValueError as _exc:
            emit('tryplace error %s' % _exc)
    elif _cmd == 'Deliver':
        emit('deliver %s %s' % (
            _parts[1], _name(hub.deliver(_parts[1], int(_parts[2]), int(_parts[3])))))
    elif _cmd == 'TryDeliver':
        try:
            hub.deliver(_parts[1], int(_parts[2]), int(_parts[3]))
            emit('trydeliver ok')
        except ValueError as _exc:
            emit('trydeliver error %s' % _exc)
    elif _cmd == 'Cancel':
        emit('cancel %s %s' % (_parts[1], 'true' if hub.cancel(_parts[1]) else 'false'))
    elif _cmd == 'TryCancel':
        try:
            hub.cancel(_parts[1])
            emit('trycancel ok')
        except ValueError as _exc:
            emit('trycancel error %s' % _exc)
    elif _cmd == 'Status':
        emit('status %s %s' % (_parts[1], hub.status(_parts[1])))
    elif _cmd == 'TryStatus':
        try:
            hub.status(_parts[1])
            emit('trystatus ok')
        except ValueError as _exc:
            emit('trystatus error %s' % _exc)
    elif _cmd == 'Who':
        emit('who %s %s' % (_parts[1], _name(hub.partner_of(_parts[1]))))
    elif _cmd == 'Free':
        _names = hub.free()
        emit('free %s' % (','.join(_names) if _names else '-'))
    else:
        raise ValueError('Unknown command: ' + _cmd)
