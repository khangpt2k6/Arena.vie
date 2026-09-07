_slots = {}


def _show_bool(value):
    if value is True:
        return 'true'
    if value is False:
        return 'false'
    return 'NOT-A-BOOL:' + repr(value)


def _show(span):
    return span.format() if span is not None else 'none'


for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]

    if _cmd == 'New':
        _slots[_parts[1]] = DateRange(int(_parts[2]), int(_parts[3]))
    elif _cmd == 'TryNew':
        try:
            _slots[_parts[1]] = DateRange(int(_parts[2]), int(_parts[3]))
            emit('trynew ok %s' % _slots[_parts[1]].format())
        except ValueError as _exc:
            emit('trynew error %s' % _exc)
    elif _cmd == 'Fmt':
        emit('fmt %s %s' % (_parts[1], _slots[_parts[1]].format()))
    elif _cmd == 'Bounds':
        emit('bounds %s %d %d' % (
            _parts[1], _slots[_parts[1]].start, _slots[_parts[1]].end))
    elif _cmd == 'Days':
        emit('days %s %d' % (_parts[1], _slots[_parts[1]].days()))
    elif _cmd == 'Has':
        emit('has %s %s %s' % (
            _parts[1], _parts[2],
            _show_bool(_slots[_parts[1]].contains(int(_parts[2])))))
    elif _cmd == 'Covers':
        emit('covers %s %s %s' % (
            _parts[1], _parts[2],
            _show_bool(_slots[_parts[1]].covers(_slots[_parts[2]]))))
    elif _cmd == 'Over':
        emit('over %s %s %s' % (
            _parts[1], _parts[2],
            _show_bool(_slots[_parts[1]].overlaps(_slots[_parts[2]]))))
    elif _cmd == 'Touch':
        emit('touch %s %s %s' % (
            _parts[1], _parts[2],
            _show_bool(_slots[_parts[1]].touches(_slots[_parts[2]]))))
    elif _cmd == 'Cut':
        _result = _slots[_parts[2]].intersect(_slots[_parts[3]])
        if _result is not None:
            _slots[_parts[1]] = _result
        emit('cut %s %s' % (_parts[1], _show(_result)))
    elif _cmd == 'Join':
        _result = _slots[_parts[2]].union(_slots[_parts[3]])
        if _result is not None:
            _slots[_parts[1]] = _result
        emit('join %s %s' % (_parts[1], _show(_result)))
    elif _cmd == 'Minus':
        _pieces = _slots[_parts[1]].difference(_slots[_parts[2]])
        emit('minus %s %s %d' % (_parts[1], _parts[2], len(_pieces)))
        for _piece in _pieces:
            emit('  ' + _piece.format())
    elif _cmd == 'Shift':
        _slots[_parts[1]] = _slots[_parts[2]].shift(int(_parts[3]))
        emit('shift %s %s' % (_parts[1], _slots[_parts[1]].format()))
    elif _cmd == 'TryShift':
        try:
            emit('tryshift ok %s' % _slots[_parts[1]].shift(int(_parts[2])).format())
        except ValueError as _exc:
            emit('tryshift error %s' % _exc)
    elif _cmd == 'MergeAll':
        # MergeAll a,b,c: a classmethod, so it is called on the class itself.
        _spans = [_slots[_name] for _name in _parts[1].split(',')]
        _merged = DateRange.merge_all(_spans)
        emit('mergeall %d' % len(_merged))
        for _span in _merged:
            emit('  ' + _span.format())
        emit('  covered %d' % sum(_span.days() for _span in _merged))
    elif _cmd == 'Eq':
        emit('eq %s %s %s' % (
            _parts[1], _parts[2],
            _show_bool(_slots[_parts[1]] == _slots[_parts[2]])))
    elif _cmd == 'Ne':
        emit('ne %s %s %s' % (
            _parts[1], _parts[2],
            _show_bool(_slots[_parts[1]] != _slots[_parts[2]])))
    elif _cmd == 'EqOther':
        emit('eqother %s %s' % (_parts[1], _show_bool(_slots[_parts[1]] == 'nonsense')))
    elif _cmd == 'Keys':
        _bag = {}
        for _name in _parts[1].split(','):
            _bag[_slots[_name]] = _bag.get(_slots[_name], 0) + 1
        emit('keys %d' % len(_bag))
        for _key in sorted(_bag, key=lambda r: (r.start, r.end)):
            emit('  %s x%d' % (_key.format(), _bag[_key]))
    elif _cmd == 'Frozen':
        _before = _slots[_parts[1]].start
        try:
            setattr(_slots[_parts[1]], 'start', 999)
            emit('frozen %s' % ('held' if _slots[_parts[1]].start == _before else 'CHANGED'))
        except AttributeError:
            emit('frozen refused')
    elif _cmd == 'Same':
        emit('same %s %s' % (_parts[1], _slots[_parts[1]].format()))
    else:
        raise ValueError('Unknown command: ' + _cmd)
