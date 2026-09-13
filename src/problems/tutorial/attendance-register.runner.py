register = None

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]

    if _cmd == 'New':
        register = Register()
    elif _cmd == 'In':
        emit('in %s %s' % (
            _parts[1], 'yes' if register.check_in(_parts[1]) else 'no'))
    elif _cmd == 'Present':
        emit('present %s %s' % (
            _parts[1], 'yes' if register.is_present(_parts[1]) else 'no'))
    elif _cmd == 'Count':
        emit('count %d' % register.count())
    elif _cmd == 'Out':
        emit('out %s %s' % (
            _parts[1], 'yes' if register.check_out(_parts[1]) else 'no'))
    elif _cmd == 'Roll':
        emit('roll ' + ','.join(register.roll()))
    elif _cmd == 'Tamper':
        # Edit what roll handed back, then ask the register what it holds. A
        # register that handed over its own list will have changed.
        _stolen = register.roll()
        _stolen.append('ghost')
        del _stolen[:1]
        emit('tamper ' + ','.join(register.roll()))
    elif _cmd == 'Reset':
        emit('reset %d' % register.reset())
    elif _cmd == 'Absent':
        emit('absent ' + ','.join(register.absent(_parts[1:])))
    else:
        raise ValueError('Unknown command: ' + _cmd)
