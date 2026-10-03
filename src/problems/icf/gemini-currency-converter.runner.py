converter = None

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]
    if _cmd == 'New':
        converter = CurrencyConverter()
    elif _cmd == 'Rate':
        # Rate FROM TO rate
        emit('rate %s %s %s' % (
            _parts[1], _parts[2], converter.rate(_parts[1], _parts[2], _parts[3])
        ))
    elif _cmd == 'ToUsd':
        # ToUsd amount FROM
        emit('to_usd %s %s %s' % (
            _parts[1], _parts[2], converter.to_usd(_parts[1], _parts[2])
        ))
    elif _cmd == 'Convert':
        # Convert amount FROM TO
        emit('convert %s %s %s %s' % (
            _parts[1], _parts[2], _parts[3],
            converter.convert(_parts[1], _parts[2], _parts[3]),
        ))
    elif _cmd == 'Best':
        # Best amount FROM TO
        emit('best %s %s %s %s' % (
            _parts[1], _parts[2], _parts[3],
            converter.best(_parts[1], _parts[2], _parts[3]),
        ))
    else:
        raise ValueError('Unknown command: ' + _cmd)
