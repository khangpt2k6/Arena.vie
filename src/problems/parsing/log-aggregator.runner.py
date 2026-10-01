logs = None

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]
    if _cmd == 'New':
        logs = LogAggregator()
    elif _cmd == 'Ingest':
        # Everything after "Ingest " is the log line, spacing and all. A bare
        # Ingest passes the empty string.
        _line = _raw.lstrip()[len('Ingest') + 1:]
        emit('ingest %s' % logs.ingest(_line))
    elif _cmd == 'Rate':
        _rate = logs.error_rate(_parts[1])
        emit('rate %s %s' % (_parts[1], 'none' if _rate is None else '%.4f' % _rate))
    elif _cmd == 'Slow':
        _paths = logs.slowest_paths(int(_parts[1]))
        emit('slow %s %s' % (_parts[1], ' '.join(_paths) or '-'))
    elif _cmd == 'Classes':
        _counts = logs.status_counts()
        emit('classes %s' % (' '.join('%s=%d' % (_k, _counts[_k]) for _k in sorted(_counts)) or '-'))
    elif _cmd == 'Rejected':
        emit('rejected %d' % logs.rejected())
    else:
        raise ValueError('Unknown command: ' + _cmd)
