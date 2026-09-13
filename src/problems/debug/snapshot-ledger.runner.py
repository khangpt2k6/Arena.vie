ledger = None

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]

    if _cmd == 'New':
        ledger = Ledger()
    elif _cmd == 'Post':
        emit('post %s %d' % (_parts[1], ledger.post(_parts[1], int(_parts[2]))))
    elif _cmd == 'Bal':
        emit('bal %d' % ledger.balance())
    elif _cmd == 'Entries':
        emit('entries ' + ','.join(ledger.entries()))
    elif _cmd == 'Snap':
        emit('snap %s %d' % (_parts[1], ledger.snapshot(_parts[1])))
    elif _cmd == 'Restore':
        emit('restore %s %d' % (_parts[1], ledger.restore(_parts[1])))
    elif _cmd == 'Undo':
        emit('undo %s' % ('yes' if ledger.undo_last() else 'no'))
    elif _cmd == 'Names':
        emit('names ' + ','.join(ledger.names()))
    elif _cmd == 'Declare':
        # The names are judged. The reason is not, because free text cannot be
        # diffed, but it is recorded in the trace and it is what an interviewer
        # reads. Naming the bug is the part of a debugging round that a rewrite
        # cannot get you through.
        for _name, _why in sorted(BUGS):
            emit('bug %s' % _name)
    else:
        raise ValueError('Unknown command: ' + _cmd)
