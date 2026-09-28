counter = None

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]
    if _cmd == 'New':
        # New [window]: with no argument the default window is used.
        if len(_parts) > 1:
            counter = HitCounter(int(_parts[1]))
        else:
            counter = HitCounter()
    elif _cmd == 'Hit':
        counter.hit(int(_parts[1]))
    elif _cmd == 'Get':
        emit('get %s %d' % (_parts[1], counter.get_hits(int(_parts[1]))))
    else:
        raise ValueError('Unknown command: ' + _cmd)
