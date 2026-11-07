cache = None

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]
    if _cmd == 'New':
        cache = LRUCache(int(_parts[1]))
    elif _cmd == 'Put':
        # Put <key> <value> [ttl]: with no ttl the entry never expires.
        if len(_parts) > 3:
            cache.put(_parts[1], int(_parts[2]), int(_parts[3]))
        else:
            cache.put(_parts[1], int(_parts[2]))
    elif _cmd == 'Tick':
        cache.tick(int(_parts[1]))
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
        # Perf <ops> <span> [ttl]: rotate reads and writes over a key span far
        # wider than the cache, so eviction runs constantly. With a ttl, every
        # write lives ttl seconds and the clock moves one second per operation.
        # One summary line instead of one per operation, so the case can run
        # tens of thousands of calls.
        _ops = int(_parts[1])
        _span = int(_parts[2])
        _ttl = int(_parts[3]) if len(_parts) > 3 else None
        _found = 0
        for _i in range(_ops):
            _key = 'k%d' % ((_i * 7919) % _span)
            if _i % 3 == 0:
                if _ttl is None:
                    cache.put(_key, _i)
                else:
                    cache.put(_key, _i, _ttl)
            elif cache.get(_key) != -1:
                _found += 1
            if _ttl is not None:
                cache.tick(1)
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
