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
        print('add %s %s' % (_parts[1], service.add_file(_parts[1], int(_parts[2]))))
    elif _cmd == 'GetSize':
        print('size %s %s' % (_parts[1], _show(service.get_file_size(_parts[1]))))
    elif _cmd == 'Delete':
        print('delete %s %s' % (_parts[1], _show(service.delete_file(_parts[1]))))
    elif _cmd == 'Find':
        _prefix = '' if _parts[1] == '-' else _parts[1]
        _suffix = '' if _parts[2] == '-' else _parts[2]
        _hits = service.find_files(_prefix, _suffix)
        print('find %d' % len(_hits))
        for _hit in _hits:
            print('  ' + _hit)
    elif _cmd == 'AddUser':
        print('user %s %s' % (_parts[1], _show(service.add_user(_parts[1], int(_parts[2])))))
    elif _cmd == 'AddFileBy':
        print('addby %s %s %s' % (
            _parts[1], _parts[2],
            _show(service.add_file_by(_parts[1], _parts[2], int(_parts[3])))))
    elif _cmd == 'Merge':
        print('merge %s %s %s' % (
            _parts[1], _parts[2], _show(service.merge_users(_parts[1], _parts[2]))))
    elif _cmd == 'Backup':
        print('backup %s %s' % (_parts[1], _show(service.backup_user(_parts[1]))))
    elif _cmd == 'Restore':
        print('restore %s %s' % (_parts[1], _show(service.restore_user(_parts[1]))))
    else:
        raise ValueError('Lenh khong hop le: ' + _cmd)
