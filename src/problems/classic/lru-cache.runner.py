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
    elif _cmd == 'Perf':
        # Perf <ops> <span>: rotate reads and writes over a key span far wider
        # than the cache, so eviction runs constantly. One summary line instead
        # of one per operation, so the case can run tens of thousands of calls.
        _ops = int(_parts[1])
        _span = int(_parts[2])
        _found = 0
        for _i in range(_ops):
            _key = 'k%d' % ((_i * 7919) % _span)
            if _i % 3 == 0:
                cache.put(_key, _i)
            elif cache.get(_key) != -1:
                _found += 1
        _s = cache.stats()
        emit('perf found=%d size=%d hits=%d misses=%d evictions=%d' % (
            _found, cache.size(), _s['hits'], _s['misses'], _s['evictions']))
    elif _cmd == 'Seed':
        # Seed <count>: put count keys without emitting anything.
        for _i in range(int(_parts[1])):
            cache.put('s%d' % _i, _i)
        emit('seed size=%d' % cache.size())
    else:
        raise ValueError('Unknown command: ' + _cmd)
