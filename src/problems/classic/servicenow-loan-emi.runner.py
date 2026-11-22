desk = None


def _ids(values):
    return ','.join(values) if values else '-'


def _attempt(label, action):
    try:
        action()
        emit('%s ok' % label)
    except ValueError as _exc:
        emit('%s error %s' % (label, _exc))


for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]

    if _cmd == 'New':
        desk = LoanDesk()
    elif _cmd == 'Quote':
        emit('quote %s' % desk.quote(int(_parts[1]), int(_parts[2]), int(_parts[3])))
    elif _cmd == 'Open':
        _terms = [int(_p) for _p in _parts[3:6]]
        emit('open %s %s' % (_parts[1], desk.open_loan(_parts[1], _parts[2], *_terms)))
    elif _cmd == 'TryOpen':
        _terms = [int(_p) for _p in _parts[3:6]]
        _attempt('tryopen', lambda: desk.open_loan(_parts[1], _parts[2], *_terms))
    elif _cmd == 'Pay':
        _paid = desk.pay(_parts[1])
        emit('pay %s %s left %s' % (_parts[1], _paid, desk.installments_left(_parts[1])))
    elif _cmd == 'TryPay':
        _attempt('trypay', lambda: desk.pay(_parts[1]))
    elif _cmd == 'Balance':
        emit('balance %s %s' % (_parts[1], desk.balance(_parts[1])))
    elif _cmd == 'Interest':
        emit('interest %s %s' % (_parts[1], desk.interest_paid(_parts[1])))
    elif _cmd == 'Loans':
        emit('loans %s %s' % (_parts[1], _ids(desk.loans_of(_parts[1]))))
    elif _cmd == 'Prepay':
        _applied = desk.prepay(_parts[1], int(_parts[2]), _parts[3])
        emit('prepay %s %s emi %s left %s' % (
            _parts[1], _applied, desk.emi(_parts[1]), desk.installments_left(_parts[1])))
    elif _cmd == 'TryPrepay':
        _attempt('tryprepay', lambda: desk.prepay(_parts[1], int(_parts[2]), _parts[3]))
    else:
        raise ValueError('Unknown command: ' + _cmd)
