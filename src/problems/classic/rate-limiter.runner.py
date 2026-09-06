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
    elif _cmd == 'Perf':
        # Perf <limiter> <calls> <keys> <step>: hammer a limiter with many
        # calls across a key span, reporting one summary line. A log based
        # limiter that never drops the timestamps it has aged out will crawl.
        _lim = _limiters[_parts[1]]
        _calls = int(_parts[2])
        _keys = int(_parts[3])
        _step = float(_parts[4])
        _yes = 0
        _left = 0
        for _i in range(_calls):
            _key = 'c%d' % (_i % _keys)
            _ts = _i * _step
            if _lim.allow(_key, _ts):
                _yes += 1
            if _i % 500 == 0:
                _left += _lim.remaining(_key, _ts)
        emit('perf %s allowed=%d remsum=%d' % (_parts[1], _yes, _left))
    elif _cmd == 'PerfGw':
        # PerfGw <gateway> <calls> <clients> <step>: the same, through a gateway.
        _gw = _gateways[_parts[1]]
        _calls = int(_parts[2])
        _clients = int(_parts[3])
        _step = float(_parts[4])
        _yes = 0
        for _i in range(_calls):
            if _gw.request(_i * _step, 'u%d' % (_i % _clients), 'api') == 'allow':
                _yes += 1
        emit('perfgw allowed=%d %s' % (_yes, _gw.stats()))
    else:
        raise ValueError('Unknown command: ' + _cmd)
