service = None


def _show(value):
    return 'none' if value is None else str(value)


for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]
    if _cmd == 'New':
        service = FileHostingService()
    elif _cmd == 'AddFile':
        emit('add %s %s' % (_parts[1], service.add_file(_parts[1], int(_parts[2]))))
    elif _cmd == 'GetSize':
        emit('size %s %s' % (_parts[1], _show(service.get_file_size(_parts[1]))))
    elif _cmd == 'Delete':
        emit('delete %s %s' % (_parts[1], _show(service.delete_file(_parts[1]))))
    elif _cmd == 'Find':
        _prefix = '' if _parts[1] == '-' else _parts[1]
        _suffix = '' if _parts[2] == '-' else _parts[2]
        _hits = service.find_files(_prefix, _suffix)
        emit('find %d' % len(_hits))
        for _hit in _hits:
            emit('  ' + _hit)
    elif _cmd == 'AddUser':
        emit('user %s %s' % (_parts[1], _show(service.add_user(_parts[1], int(_parts[2])))))
    elif _cmd == 'AddFileBy':
        emit('addby %s %s %s' % (
            _parts[1], _parts[2],
            _show(service.add_file_by(_parts[1], _parts[2], int(_parts[3])))))
    elif _cmd == 'Merge':
        emit('merge %s %s %s' % (
            _parts[1], _parts[2], _show(service.merge_users(_parts[1], _parts[2]))))
    elif _cmd == 'Backup':
        emit('backup %s %s' % (_parts[1], _show(service.backup_user(_parts[1]))))
    elif _cmd == 'Restore':
        emit('restore %s %s' % (_parts[1], _show(service.restore_user(_parts[1]))))
    else:
        raise ValueError('Unknown command: ' + _cmd)
