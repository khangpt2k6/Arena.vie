class WeightedSplit:
    """A split rule written by the judge. It inherits from nothing you wrote."""

    def __init__(self, weights):
        self.weights = [int(weight) for weight in weights]

    def shares(self, amount, participants):
        total = sum(self.weights)
        raw = [amount * weight // total for weight in self.weights]
        leftover = amount - sum(raw)
        return [value + (1 if index < leftover else 0) for index, value in enumerate(raw)]


def build_strategy(kind, values):
    if kind == 'equal':
        return EqualSplit()
    if kind == 'exact':
        return ExactSplit(values)
    if kind == 'percent':
        return PercentSplit(values)
    if kind == 'weighted':
        return WeightedSplit(values)
    raise ValueError('Unknown strategy: ' + kind)


def parse_expense(parts):
    people = parts[3].split(',')
    values = [int(value) for value in parts[5].split(',')] if len(parts) > 5 else []
    return parts[1], int(parts[2]), people, parts[4], values


app = None

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]
    if _cmd == 'New':
        app = ExpenseSharing()
    elif _cmd == 'User':
        for _name in _parts[1].split(','):
            app.add_user(_name)
    elif _cmd == 'Expense':
        _payer, _amount, _people, _kind, _values = parse_expense(_parts)
        app.add_expense(_payer, _amount, _people, build_strategy(_kind, _values))
    elif _cmd == 'TryExpense':
        try:
            _payer, _amount, _people, _kind, _values = parse_expense(_parts)
            app.add_expense(_payer, _amount, _people, build_strategy(_kind, _values))
            emit('tryexpense ok')
        except ValueError as _exc:
            emit('tryexpense error %s' % _exc)
    elif _cmd == 'Settle':
        app.settle(_parts[1], _parts[2], int(_parts[3]))
        emit('settle %s -> %s %s' % (_parts[1], _parts[2], _parts[3]))
    elif _cmd == 'TrySettle':
        try:
            app.settle(_parts[1], _parts[2], int(_parts[3]))
            emit('trysettle ok')
        except ValueError as _exc:
            emit('trysettle error %s' % _exc)
    elif _cmd == 'TryUser':
        try:
            app.add_user(_parts[1])
            emit('tryuser ok')
        except ValueError as _exc:
            emit('tryuser error %s' % _exc)
    elif _cmd == 'Bal':
        emit('bal %s %s' % (_parts[1], app.balances(_parts[1])))
    elif _cmd == 'Net':
        emit('net %s %d' % (_parts[1], app.net(_parts[1])))
    elif _cmd == 'Simplify':
        _transfers = app.simplify()
        emit('simplify %d' % len(_transfers))
        for _transfer in _transfers:
            emit('  ' + _transfer)
    else:
        raise ValueError('Unknown command: ' + _cmd)
