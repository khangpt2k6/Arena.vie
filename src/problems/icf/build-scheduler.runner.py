class Clock:
    """The judge's clock. It holds a number and has no opinion about time.

    `moves` is how many times the scheduler asked it to go forward. A design
    that walks to a distant retry a unit at a time gets there, and the count
    is what says so.
    """

    def __init__(self):
        self._now = 0
        self.moves = 0

    def now(self):
        return self._now

    def advance(self, units):
        if units < 0:
            raise ValueError('time does not run backwards')
        self._now += units
        self.moves += 1
        return self._now


class ConstantBackoff:
    """Waits the same span every time, and stops after a fixed number of goes."""

    def __init__(self, delay, limit):
        self._delay = delay
        self._limit = limit

    def next_delay(self, attempt):
        return None if attempt >= self._limit else self._delay


class NoRetry:
    """One go and no more."""

    def next_delay(self, attempt):
        return None


class ScriptedBackoff:
    """The delays spelled out one by one, then it stops."""

    def __init__(self, delays):
        self._delays = list(delays)

    def next_delay(self, attempt):
        if attempt > len(self._delays):
            return None
        return self._delays[attempt - 1]


def _rule_from(_parts):
    """Build the caller's backoff rule out of a Policy line."""
    _kind = _parts[2]
    if _kind == 'const':
        return ConstantBackoff(int(_parts[3]), int(_parts[4]))
    if _kind == 'never':
        return NoRetry()
    if _kind == 'scripted':
        return ScriptedBackoff([int(_delay) for _delay in _parts[3:]])
    raise ValueError('Unknown rule: ' + _kind)


clock = Clock()
builds = None

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]

    if _cmd == 'New':
        clock = Clock()
        builds = BuildScheduler(clock)
    elif _cmd == 'Submit':
        emit('submit %s %d' % (
            _parts[1], builds.submit(_parts[1], int(_parts[2]), int(_parts[3]))))
    elif _cmd == 'TrySubmit':
        try:
            builds.submit(_parts[1], int(_parts[2]), int(_parts[3]))
            emit('trysubmit ok')
        except ValueError as _exc:
            emit('trysubmit error %s' % _exc)
    elif _cmd == 'Step':
        # Step <n>: n defaults to one, and every step reports what it did.
        for _ in range(int(_parts[1]) if len(_parts) > 1 else 1):
            emit('step %s' % builds.step())
    elif _cmd == 'Status':
        emit('status %s %s' % (_parts[1], builds.status(_parts[1])))
    elif _cmd == 'TryStatus':
        try:
            builds.status(_parts[1])
            emit('trystatus ok')
        except ValueError as _exc:
            emit('trystatus error %s' % _exc)
    elif _cmd == 'Report':
        _rows = builds.report()
        emit('report %d' % len(_rows))
        for _row in _rows:
            emit('  ' + _row)
    elif _cmd == 'Now':
        emit('now %d' % clock.now())
    elif _cmd == 'Moves':
        # Moves <budget>: a band rather than the number, because how many times
        # a correct design touches the clock is its own business. Walking to a
        # retry one unit at a time is not a matter of taste, and lands outside.
        emit('moves %s' % ('lean' if clock.moves <= int(_parts[1]) else 'heavy'))
    elif _cmd == 'Require':
        emit('require %s %d' % (_parts[1], builds.require(_parts[1], _parts[2])))
    elif _cmd == 'TryRequire':
        try:
            builds.require(_parts[1], _parts[2])
            emit('tryrequire ok')
        except ValueError as _exc:
            emit('tryrequire error %s' % _exc)
    elif _cmd == 'Ready':
        _names = builds.ready()
        emit('ready %s' % (','.join(_names) if _names else '-'))
    elif _cmd == 'Flaky':
        emit('flaky %s %d' % (_parts[1], builds.flaky(_parts[1], int(_parts[2]))))
    elif _cmd == 'Attempts':
        emit('attempts %s %d' % (_parts[1], builds.attempts(_parts[1])))
    elif _cmd == 'Policy':
        emit('policy %s %d' % (_parts[1], builds.policy(_parts[1], _rule_from(_parts))))
    elif _cmd == 'Plan':
        _delays = builds.plan(_parts[1])
        emit('plan %s %s' % (
            _parts[1], ','.join(str(_delay) for _delay in _delays) if _delays else '-'))
    elif _cmd == 'Perf':
        # Perf <failures> <delay>: one job that keeps breaking, with a long wait
        # between goes. The size of the queue is not the point. The size of the
        # jump is: a scheduler that walks the clock forward a unit at a time
        # takes millions of moves to reach the next go, and one that jumps to it
        # takes a handful.
        _failures = int(_parts[1])
        _wait = int(_parts[2])
        builds.submit('slow', 1, 0)
        builds.flaky('slow', _failures)
        builds.policy('slow', ConstantBackoff(_wait, _failures + 1))
        _last = ''
        while _last != 'idle':
            _last = builds.step()
        emit('perf %s now=%d goes=%d moves=%s' % (
            builds.status('slow'),
            clock.now(),
            builds.attempts('slow'),
            'lean' if clock.moves <= 40 else 'heavy',
        ))
    else:
        raise ValueError('Unknown command: ' + _cmd)
