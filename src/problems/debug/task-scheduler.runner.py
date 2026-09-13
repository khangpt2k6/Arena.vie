scheduler = None

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]

    if _cmd == 'New':
        scheduler = Scheduler()
    elif _cmd == 'Add':
        # Add <name> <priority> [blocker ...]
        emit('add %s %d' % (
            _parts[1], scheduler.add(_parts[1], int(_parts[2]), _parts[3:])))
    elif _cmd == 'Pop':
        _name = scheduler.pop()
        emit('pop %s' % ('-' if _name is None else _name))
    elif _cmd == 'TryPop':
        try:
            _name = scheduler.pop()
            emit('trypop %s' % ('-' if _name is None else _name))
        except Exception as _exc:
            emit('trypop raised %s' % type(_exc).__name__)
    elif _cmd == 'Complete':
        emit('complete %s %d' % (_parts[1], scheduler.complete(_parts[1])))
    elif _cmd == 'Cancel':
        emit('cancel %s %s' % (
            _parts[1], 'yes' if scheduler.cancel(_parts[1]) else 'no'))
    elif _cmd == 'Pending':
        emit('pending %d' % scheduler.pending())
    elif _cmd == 'Order':
        emit('order ' + ','.join(scheduler.order()))
    elif _cmd == 'Drain':
        # Pop until it is empty, without a line of output per task.
        while True:
            _name = scheduler.pop()
            if _name is None:
                break
        emit('drain ' + ','.join(scheduler.order()))
    elif _cmd == 'Declare':
        # The names are judged. The reason is not, because free text cannot be
        # diffed, but it is recorded in the trace and it is what an interviewer
        # reads. Naming the bug is the part of a debugging round that a rewrite
        # cannot get you through.
        for _name, _why in sorted(BUGS):
            emit('bug %s' % _name)
    else:
        raise ValueError('Unknown command: ' + _cmd)
