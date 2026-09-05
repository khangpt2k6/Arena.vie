class BrownOut:
    """A limiter written by the judge. It rejects everything, always.

    It inherits from nothing you wrote. A gateway that knows any concrete
    limiter class fails every case that installs this one.
    """

    def allow(self, key, timestamp):
        return False

    def remaining(self, key, timestamp):
        return 0


_limiters = {}
_gateways = {}

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]
    if _cmd == 'Fixed':
        _limiters[_parts[1]] = FixedWindow(int(_parts[2]), float(_parts[3]))
    elif _cmd == 'Sliding':
        _limiters[_parts[1]] = SlidingWindowLog(int(_parts[2]), float(_parts[3]))
    elif _cmd == 'Bucket':
        _limiters[_parts[1]] = TokenBucket(int(_parts[2]), float(_parts[3]))
    elif _cmd == 'Brownout':
        _limiters[_parts[1]] = BrownOut()
    elif _cmd == 'Allow':
        _ok = _limiters[_parts[1]].allow(_parts[2], float(_parts[3]))
        emit('allow %s %s %s' % (_parts[1], _parts[2], 'yes' if _ok else 'no'))
    elif _cmd == 'Rem':
        emit('rem %s %s %d' % (
            _parts[1], _parts[2], _limiters[_parts[1]].remaining(_parts[2], float(_parts[3]))
        ))
    elif _cmd == 'Gateway':
        _gateways[_parts[1]] = Gateway()
    elif _cmd == 'Rule':
        _gateways[_parts[1]].add_rule(_parts[2], _limiters[_parts[3]])
    elif _cmd == 'Req':
        emit('req %s %s %s' % (
            _parts[3], _parts[4],
            _gateways[_parts[1]].request(float(_parts[2]), _parts[3], _parts[4]),
        ))
    elif _cmd == 'Stats':
        emit('stats %s' % _gateways[_parts[1]].stats())
    else:
        raise ValueError('Unknown command: ' + _cmd)
