def show(value):
    if value is None:
        return 'none'
    if value is True:
        return 'true'
    if value is False:
        return 'false'
    if isinstance(value, list):
        return ' '.join(str(item) for item in value) or '-'
    return str(value)


db = None

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]
    if _cmd == 'New':
        db = Database()
    elif _cmd == 'Set':
        db.set(int(_parts[1]), _parts[2], _parts[3], _parts[4])
    elif _cmd == 'SetTtl':
        db.set_with_ttl(int(_parts[1]), _parts[2], _parts[3], _parts[4], int(_parts[5]))
    elif _cmd == 'Get':
        emit('get %s %s %s' % (
            _parts[2], _parts[3], show(db.get(int(_parts[1]), _parts[2], _parts[3]))
        ))
    elif _cmd == 'Del':
        emit('del %s %s %s' % (
            _parts[2], _parts[3], show(db.delete(int(_parts[1]), _parts[2], _parts[3]))
        ))
    elif _cmd == 'Scan':
        emit('scan %s %s' % (_parts[2], show(db.scan(int(_parts[1]), _parts[2]))))
    elif _cmd == 'ScanP':
        emit('scanp %s %s %s' % (
            _parts[2], _parts[3],
            show(db.scan_by_prefix(int(_parts[1]), _parts[2], _parts[3])),
        ))
    elif _cmd == 'Backup':
        emit('backup %s %s' % (_parts[1], show(db.backup(int(_parts[1])))))
    elif _cmd == 'Restore':
        emit('restore %s %s' % (
            _parts[2], show(db.restore(int(_parts[1]), int(_parts[2])))
        ))
    else:
        raise ValueError('Unknown command: ' + _cmd)
