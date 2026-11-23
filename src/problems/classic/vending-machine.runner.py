machine = None


def _attempt(label, action):
    try:
        emit('%s %s' % (label, action()))
    except ValueError as _exc:
        emit('%s error %s' % (label, _exc))


for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]

    if _cmd == 'New':
        if len(_parts) == 1:
            machine = VendingMachine()
        else:
            # New 100:1 25:2 10:0 5:3 gives the coins the machine starts with.
            machine = VendingMachine({int(_c): int(_n) for _c, _n in (_p.split(':') for _p in _parts[1:])})
        emit('new')
    elif _cmd == 'Restock':
        machine.restock(_parts[1], int(_parts[2]), int(_parts[3]))
        emit('restock %s' % _parts[1])
    elif _cmd == 'Insert':
        _attempt('insert', lambda: machine.insert(int(_parts[1])))
    elif _cmd == 'Buy':
        _attempt('buy %s' % _parts[1], lambda: machine.buy(_parts[1]))
    elif _cmd == 'Refund':
        emit('refund %s' % machine.refund())
    else:
        raise ValueError('Unknown command: ' + _cmd)
