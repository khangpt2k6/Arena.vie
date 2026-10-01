feed = None

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]
    if _cmd == 'New':
        feed = TransactionFeed()
    elif _cmd == 'Load':
        # The JSON payload is everything after "Load ", on one line.
        _payload = _raw.lstrip()[len('Load') + 1:]
        emit('load %d' % feed.load(_payload))
    elif _cmd == 'Balance':
        _cents = feed.balance(_parts[1])
        emit('balance %s %s' % (_parts[1], 'none' if _cents is None else _cents))
    elif _cmd == 'Available':
        _cents = feed.available(_parts[1])
        emit('available %s %s' % (_parts[1], 'none' if _cents is None else _cents))
    elif _cmd == 'Spending':
        _totals = feed.spending(_parts[1])
        emit('spending %s %s' % (
            _parts[1],
            ' '.join('%s=%d' % (_name, _totals[_name]) for _name in sorted(_totals)) or '-',
        ))
    else:
        raise ValueError('Unknown command: ' + _cmd)
