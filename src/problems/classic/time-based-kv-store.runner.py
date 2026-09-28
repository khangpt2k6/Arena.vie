store = None

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]
    if _cmd == 'New':
        store = TimeMap()
    elif _cmd == 'Set':
        store.set(_parts[1], _parts[2], int(_parts[3]))
    elif _cmd == 'Get':
        emit('get %s %s [%s]' % (_parts[1], _parts[2], store.get(_parts[1], int(_parts[2]))))
    elif _cmd == 'Latest':
        emit('latest %s [%s]' % (_parts[1], store.latest(_parts[1])))
    else:
        raise ValueError('Unknown command: ' + _cmd)
