_slots = {}


def _show_bool(value):
    # A real bool, not something truthy. 1 and True must not read the same.
    if value is True:
        return 'true'
    if value is False:
        return 'false'
    return 'NOT-A-BOOL:' + repr(value)


for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]

    if _cmd == 'New':
        _slots[_parts[1]] = Money(int(_parts[2]), _parts[3])
    elif _cmd == 'TryNew':
        try:
            _slots[_parts[1]] = Money(int(_parts[2]), _parts[3])
            emit('trynew ok')
        except ValueError as _exc:
            emit('trynew error %s' % _exc)
    elif _cmd == 'Amount':
        emit('amount %s %d' % (_parts[1], _slots[_parts[1]].amount))
    elif _cmd == 'Currency':
        emit('currency %s %s' % (_parts[1], _slots[_parts[1]].currency))
    elif _cmd == 'Fmt':
        emit('fmt %s %s' % (_parts[1], _slots[_parts[1]].format()))
    elif _cmd == 'Plus':
        _slots[_parts[1]] = _slots[_parts[2]].plus(_slots[_parts[3]])
        emit('plus %s %s' % (_parts[1], _slots[_parts[1]].format()))
    elif _cmd == 'Minus':
        _slots[_parts[1]] = _slots[_parts[2]].minus(_slots[_parts[3]])
        emit('minus %s %s' % (_parts[1], _slots[_parts[1]].format()))
    elif _cmd == 'Times':
        _slots[_parts[1]] = _slots[_parts[2]].times(int(_parts[3]))
        emit('times %s %s' % (_parts[1], _slots[_parts[1]].format()))
    elif _cmd == 'Neg':
        _slots[_parts[1]] = _slots[_parts[2]].negate()
        emit('neg %s %s' % (_parts[1], _slots[_parts[1]].format()))
    elif _cmd == 'Split':
        _parts_out = _slots[_parts[1]].split(int(_parts[2]))
        emit('split %s %d' % (_parts[1], len(_parts_out)))
        for _piece in _parts_out:
            emit('  ' + _piece.format())
        emit('  sum %d' % sum(_piece.amount for _piece in _parts_out))
    elif _cmd == 'TrySplit':
        try:
            _pieces = _slots[_parts[1]].split(int(_parts[2]))
            emit('trysplit ok %d' % len(_pieces))
        except ValueError as _exc:
            emit('trysplit error %s' % _exc)
    elif _cmd == 'Zero':
        emit('zero %s %s' % (_parts[1], _show_bool(_slots[_parts[1]].is_zero())))
    elif _cmd == 'Cmp':
        emit('cmp %s %s %d' % (
            _parts[1], _parts[2], _slots[_parts[1]].compare(_slots[_parts[2]])
        ))
    elif _cmd == 'TryOp':
        # TryOp <op> <a> <b>: the currency guard, on whichever operation.
        try:
            _a, _b = _slots[_parts[2]], _slots[_parts[3]]
            _result = {
                'plus': lambda: _a.plus(_b).format(),
                'minus': lambda: _a.minus(_b).format(),
                'cmp': lambda: str(_a.compare(_b)),
            }[_parts[1]]()
            emit('tryop %s ok %s' % (_parts[1], _result))
        except ValueError as _exc:
            emit('tryop %s error %s' % (_parts[1], _exc))
    elif _cmd == 'Eq':
        emit('eq %s %s %s' % (
            _parts[1], _parts[2], _show_bool(_slots[_parts[1]] == _slots[_parts[2]])
        ))
    elif _cmd == 'Ne':
        emit('ne %s %s %s' % (
            _parts[1], _parts[2], _show_bool(_slots[_parts[1]] != _slots[_parts[2]])
        ))
    elif _cmd == 'EqOther':
        # Equal to something that is not Money at all. This must be False and
        # must not raise, which is what returning NotImplemented buys you.
        emit('eqother %s %s' % (_parts[1], _show_bool(_slots[_parts[1]] == 'nonsense')))
    elif _cmd == 'Keys':
        # Same value, same key. A missing or wrong __hash__ shows up here.
        _bag = {}
        for _name in _parts[1].split(','):
            _bag[_slots[_name]] = _bag.get(_slots[_name], 0) + 1
        emit('keys %d' % len(_bag))
        for _key in sorted(_bag, key=lambda m: (m.currency, m.amount)):
            emit('  %s x%d' % (_key.format(), _bag[_key]))
    elif _cmd == 'Frozen':
        # Writing to an instance must not quietly succeed.
        _before = _slots[_parts[1]].amount
        try:
            setattr(_slots[_parts[1]], 'amount', 999999)
            _after = _slots[_parts[1]].amount
            emit('frozen %s' % ('held' if _after == _before else 'CHANGED'))
        except AttributeError:
            emit('frozen refused')
    elif _cmd == 'Same':
        # The operand must come back untouched: an operation builds a new value.
        emit('same %s %s' % (_parts[1], _slots[_parts[1]].format()))
    else:
        raise ValueError('Unknown command: ' + _cmd)
