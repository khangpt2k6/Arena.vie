desk = None


def _ids(values):
    return ','.join(values) if values else '-'


def _who(agent):
    return 'none' if agent is None else agent


for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]

    if _cmd == 'New':
        desk = IncidentDesk()
    elif _cmd == 'Route':
        desk.add_route(_parts[1], _parts[2])
    elif _cmd == 'Agent':
        emit('agent %s %s' % (
            _parts[1], 'true' if desk.add_agent(_parts[1], _parts[2]) else 'false'))
    elif _cmd == 'Open':
        emit('open %s %s' % (
            _parts[1],
            _who(desk.open(_parts[1], _parts[2], int(_parts[3]), int(_parts[4])))))
    elif _cmd == 'TryOpen':
        try:
            desk.open(_parts[1], _parts[2], int(_parts[3]), int(_parts[4]))
            emit('tryopen ok')
        except ValueError as _exc:
            emit('tryopen error %s' % _exc)
    elif _cmd == 'Resolve':
        emit('resolve %s %s' % (
            _parts[1], 'true' if desk.resolve(_parts[1]) else 'false'))
    elif _cmd == 'TryResolve':
        try:
            desk.resolve(_parts[1])
            emit('tryresolve ok')
        except ValueError as _exc:
            emit('tryresolve error %s' % _exc)
    elif _cmd == 'Who':
        emit('who %s %s' % (_parts[1], _who(desk.assignee(_parts[1]))))
    elif _cmd == 'TryWho':
        try:
            desk.assignee(_parts[1])
            emit('trywho ok')
        except ValueError as _exc:
            emit('trywho error %s' % _exc)
    elif _cmd == 'Queue':
        emit('queue %s %s' % (_parts[1], _ids(desk.queue(_parts[1]))))
    elif _cmd == 'TryQueue':
        try:
            desk.queue(_parts[1])
            emit('tryqueue ok')
        except ValueError as _exc:
            emit('tryqueue error %s' % _exc)
    elif _cmd == 'Waiting':
        emit('waiting %s' % _ids(desk.unassigned()))
    elif _cmd == 'Overdue':
        emit('overdue %s %s' % (_parts[1], _ids(desk.overdue(int(_parts[1])))))
    else:
        raise ValueError('Unknown command: ' + _cmd)
