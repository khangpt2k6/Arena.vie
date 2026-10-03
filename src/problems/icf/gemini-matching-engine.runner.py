import hashlib as _hashlib


class _Stream:
    """Deterministic order flow for the scale cases. A plain LCG, so the same
    seed gives the same orders in the browser and in the generator."""

    def __init__(self, seed):
        self._state = seed

    def below(self, bound):
        self._state = (self._state * 6364136223846793005 + 1442695040888963407) % (1 << 64)
        return (self._state >> 33) % bound

    def orders(self, count, options):
        instruments = ['BTCUSD', 'ETHUSD', 'SOLUSD', 'LTCUSD']
        mids = {name: 1000 + 500 * index for index, name in enumerate(instruments)}
        recent = []
        for index in range(count):
            if options and recent and self.below(100) < 15:
                yield 'CANCEL %s' % recent[-1 - self.below(min(30, len(recent)))]
                continue
            name = instruments[self.below(len(instruments))]
            side = 'BUY' if self.below(2) else 'SELL'
            toward = 1 if side == 'BUY' else -1
            quantity = 1 + self.below(1000)
            if self.below(100) < 80:
                # Passive: rests away from the middle, so the book grows deep.
                price = mids[name] - toward * (1 + self.below(400))
            else:
                # Aggressive: crosses into the other side.
                quantity *= 3
                price = mids[name] + toward * self.below(40)
            order_id = 'o%d' % index
            recent.append(order_id)
            line = '%s %s %s %d %d' % (order_id, side, name, quantity, price)
            roll = self.below(100) if options else 99
            if roll < 10:
                line += ' IOC'
            elif roll < 20:
                line += ' FOK'
            elif roll < 30:
                line += ' MOC'
            yield line


engine = MatchingEngine()

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]
    if _cmd == 'BOOK' and len(_parts) == 1:
        emit('BOOK')
        for _line in engine.remaining():
            emit(_line)
    elif _cmd == 'Perf':
        # Perf <count> <seed> <options 0|1>: a long order stream fed through
        # process, judged on a digest of every line it produced.
        _digest = _hashlib.sha256()
        _trades = 0
        _volume = 0
        for _order in _Stream(int(_parts[2])).orders(int(_parts[1]), _parts[3] == '1'):
            for _trade in engine.process(_order):
                _trades += 1
                _volume += int(_trade.split()[4])
                _digest.update(_trade.encode())
        _book = engine.remaining()
        for _line in _book:
            _digest.update(_line.encode())
        emit('perf trades=%d volume=%d resting=%d digest=%s' % (
            _trades, _volume, len(_book), _digest.hexdigest()[:16]))
    else:
        for _trade in engine.process(_raw):
            emit(_trade)
