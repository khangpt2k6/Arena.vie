counter = None

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]

    if _cmd == 'New':
        counter = WordCount()
    elif _cmd == 'Line':
        # Everything after the command is the line, spaces and all.
        emit('line %d' % counter.add_line(_raw[len('Line '):]))
    elif _cmd == 'Count':
        emit('count %s %d' % (_parts[1], counter.count(_parts[1])))
    elif _cmd == 'Lines':
        emit('lines %d' % counter.lines())
    elif _cmd == 'Total':
        emit('total %d' % counter.total())
    elif _cmd == 'Distinct':
        emit('distinct %d' % counter.distinct())
    elif _cmd == 'Top':
        emit('top ' + ','.join(counter.top(int(_parts[1]))))
    elif _cmd == 'Declare':
        # The names are judged. The reason is not, because free text cannot be
        # diffed, but it is recorded in the trace and it is what an interviewer
        # reads. Naming the bug is the part of a debugging round that a rewrite
        # cannot get you through.
        for _name, _why in sorted(BUGS):
            emit('bug %s' % _name)
    else:
        raise ValueError('Unknown command: ' + _cmd)
