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
        print('get %s %d' % (_parts[1], cache.get(_parts[1])))
    elif _cmd == 'Keys':
        print('keys ' + ','.join(cache.keys()))
    elif _cmd == 'Size':
        print('size %d' % cache.size())
    elif _cmd == 'Stats':
        _stats = cache.stats()
        print('stats hits=%d misses=%d evictions=%d' % (
            _stats['hits'], _stats['misses'], _stats['evictions']))
    else:
        raise ValueError('Lenh khong hop le: ' + _cmd)
