cache = None

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]
    if _cmd == 'New':
        cache = LRUCache(int(_parts[1]))
    elif _cmd == 'Put':
        cache.put(_parts[1], int(_parts[2]))
    elif _cmd == 'Get':
        emit('get %s %d' % (_parts[1], cache.get(_parts[1])))
    elif _cmd == 'Keys':
        emit('keys ' + ','.join(cache.keys()))
    elif _cmd == 'Size':
        emit('size %d' % cache.size())
    elif _cmd == 'Stats':
        _stats = cache.stats()
        emit('stats hits=%d misses=%d evictions=%d' % (
            _stats['hits'], _stats['misses'], _stats['evictions']))
    elif _cmd == 'Declare':
        # The names are judged. The reason is not, because free text cannot be
        # diffed, but it is recorded in the trace and it is what an interviewer
        # reads. Naming the bug is the part of a debugging round that a rewrite
        # cannot get you through.
        for _name, _why in sorted(BUGS):
            emit('bug %s' % _name)
    else:
        raise ValueError('Unknown command: ' + _cmd)
