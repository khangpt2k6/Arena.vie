def show(value):
    if value is None:
        return 'none'
    if value is True:
        return 'true'
    if value is False:
        return 'false'
    if isinstance(value, list):
        return ' | '.join(str(item) for item in value) or '-'
    return str(value)


app = None

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]
    if _cmd == 'New':
        app = Scheduler()
    elif _cmd == 'Room':
        emit('room %s %s' % (
            _parts[1], show(app.add_room(_parts[1], int(_parts[2])))
        ))
    elif _cmd == 'Book':
        emit('book %s %s' % (
            _parts[1],
            show(app.book(_parts[1], int(_parts[2]), int(_parts[3]), int(_parts[4]))),
        ))
    elif _cmd == 'Cancel':
        emit('cancel %s %s' % (_parts[1], show(app.cancel(_parts[1]))))
    elif _cmd == 'Move':
        emit('move %s %s' % (
            _parts[1], show(app.move(_parts[1], int(_parts[2]), int(_parts[3])))
        ))
    elif _cmd == 'Avail':
        emit('avail %s' % show(
            app.availability(int(_parts[1]), int(_parts[2]), int(_parts[3]))
        ))
    elif _cmd == 'Sched':
        emit('sched %s %s' % (_parts[1], show(app.schedule(_parts[1]))))
    else:
        raise ValueError('Unknown command: ' + _cmd)
