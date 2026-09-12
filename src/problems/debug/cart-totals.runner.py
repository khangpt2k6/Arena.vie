cart = None

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]

    if _cmd == 'New':
        cart = Cart()
    elif _cmd == 'Add':
        emit('add %s %d' % (
            _parts[1], cart.add(_parts[1], int(_parts[2]), int(_parts[3]))))
    elif _cmd == 'TryAdd':
        try:
            cart.add(_parts[1], int(_parts[2]), int(_parts[3]))
            emit('tryadd ok')
        except ValueError as _exc:
            emit('tryadd error %s' % _exc)
    elif _cmd == 'Rem':
        emit('rem %s %d' % (_parts[1], cart.remove(_parts[1], int(_parts[2]))))
    elif _cmd == 'TryRem':
        try:
            cart.remove(_parts[1], int(_parts[2]))
            emit('tryrem ok')
        except ValueError as _exc:
            emit('tryrem error %s' % _exc)
    elif _cmd == 'Qty':
        emit('qty %s %d' % (_parts[1], cart.quantity(_parts[1])))
    elif _cmd == 'Count':
        emit('count %d' % cart.count())
    elif _cmd == 'Sub':
        emit('sub %d' % cart.subtotal())
    elif _cmd == 'Lines':
        _lines = cart.lines()
        emit('lines %d' % len(_lines))
        for _line in _lines:
            emit('  ' + _line)
    elif _cmd == 'Clear':
        emit('clear %d' % cart.clear())
    elif _cmd == 'Bulk':
        # Bulk <count> <qty> <price>: many skus without a line of output each.
        for _i in range(int(_parts[1])):
            cart.add('s%d' % _i, int(_parts[2]), int(_parts[3]))
        emit('bulk count=%d sub=%d lines=%d' % (
            cart.count(), cart.subtotal(), len(cart.lines())))
    elif _cmd == 'Declare':
        # The names are judged. The reason is not, because free text cannot be
        # diffed, but it is recorded in the trace and it is what an interviewer
        # reads. Naming the bug is the part of a debugging round that a rewrite
        # cannot get you through.
        for _name, _why in sorted(BUGS):
            emit('bug %s' % _name)
    else:
        raise ValueError('Unknown command: ' + _cmd)
