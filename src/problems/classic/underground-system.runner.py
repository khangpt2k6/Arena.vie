system = None


def _show(_avg):
    return 'None' if _avg is None else '%.2f' % _avg


for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]
    if _cmd == 'New':
        system = UndergroundSystem()
    elif _cmd == 'In':
        _ok = system.check_in(int(_parts[1]), _parts[2], int(_parts[3]))
        emit('in %s %s' % (_parts[1], _ok))
    elif _cmd == 'Out':
        _ok = system.check_out(int(_parts[1]), _parts[2], int(_parts[3]))
        emit('out %s %s' % (_parts[1], _ok))
    elif _cmd == 'Avg':
        _avg = system.average_time(_parts[1], _parts[2])
        emit('avg %s %s %s' % (_parts[1], _parts[2], _show(_avg)))
    elif _cmd == 'Recent':
        _avg = system.recent_average(_parts[1], _parts[2], int(_parts[3]))
        emit('recent %s %s %s %s' % (_parts[1], _parts[2], _parts[3], _show(_avg)))
    else:
        raise ValueError('Unknown command: ' + _cmd)
