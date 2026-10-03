import hashlib as _hashlib
from decimal import ROUND_DOWN as _ROUND_DOWN
from decimal import Decimal as _Decimal


class _Stream:
    """Deterministic command flow for the scale cases. A plain LCG, so the same
    seed gives the same commands in the browser and in the generator. It tracks
    holdings so sells stay legal unless an oversell is wanted."""

    USERS = ['desk0', 'desk1', 'desk2', 'desk3', 'desk4']
    ASSETS = ['BTC', 'ETH', 'LTC', 'XLM']
    BASE = {'BTC': 65000, 'ETH': 3200, 'LTC': 80, 'XLM': 1}

    def __init__(self, seed, level):
        self._state = seed
        self._level = level
        self._held = {}

    def below(self, bound):
        self._state = (self._state * 6364136223846793005 + 1442695040888963407) % (1 << 64)
        return (self._state >> 33) % bound

    def pick(self, items):
        return items[self.below(len(items))]

    def _quantity(self):
        return _Decimal(1 + self.below(10000)).scaleb(-self.pick([2, 4, 8, 8]))

    def _price(self, asset):
        return _Decimal(self.BASE[asset] * (500 + self.below(1000))).scaleb(-3).quantize(_Decimal('0.01'))

    def _query(self, user, asset):
        names = ['AVGBUY', 'POSITION', 'PNL', 'AVGCOST'][: [1, 3, 4][self._level - 1]]
        name = self.pick(names)
        return 'PNL %s' % user if name == 'PNL' else '%s %s %s' % (name, user, asset)

    def _trade(self, user, asset):
        held = self._held.get((user, asset), _Decimal(0))
        price = self._price(asset)
        if held == 0 or self.below(100) < 55:
            quantity = self._quantity()
            self._held[(user, asset)] = held + quantity
            return 'BUY %s %s %s %s' % (user, asset, format(quantity, 'f'), price)
        if self._level >= 2 and self.below(100) < 3:
            too_many = held + _Decimal('0.00000001')
            return 'SELL %s %s %s %s' % (user, asset, format(too_many, 'f'), price)
        quantity = held
        if self.below(100) >= 15:
            quantity = (held * (1 + self.below(999)) / 1000).quantize(_Decimal('0.00000001'), _ROUND_DOWN)
        quantity = quantity or held
        self._held[(user, asset)] = held - quantity
        return 'SELL %s %s %s %s' % (user, asset, format(quantity, 'f'), price)

    def commands(self, count):
        for _ in range(count):
            roll = self.below(100)
            if self._level == 3 and roll == 0:
                yield 'FEE %d' % self.pick([0, 1, 10, 25, 100])
                continue
            user, asset = self.pick(self.USERS), self.pick(self.ASSETS)
            yield self._query(user, asset) if roll < 25 else self._trade(user, asset)


def _run(portfolio, line):
    _parts = line.split()
    _cmd = _parts[0]
    if _cmd == 'BUY':
        return portfolio.buy(_parts[1], _parts[2], _parts[3], _parts[4])
    if _cmd == 'SELL':
        return portfolio.sell(_parts[1], _parts[2], _parts[3], _parts[4])
    if _cmd == 'AVGBUY':
        return portfolio.avg_buy_price(_parts[1], _parts[2])
    if _cmd == 'POSITION':
        return portfolio.position(_parts[1], _parts[2])
    if _cmd == 'PNL':
        return portfolio.realized_pnl(_parts[1])
    if _cmd == 'AVGCOST':
        return portfolio.avg_cost(_parts[1], _parts[2])
    if _cmd == 'FEE':
        return portfolio.set_fee(int(_parts[1]))
    raise ValueError('Unknown command: ' + _cmd)


portfolio = Portfolio()

for _raw in TEST_INPUT.strip().splitlines():
    if not _raw.strip():
        continue
    if _raw.split()[0] != 'Perf':
        emit(_run(portfolio, _raw))
        continue
    # Perf <level> <count> <seed>: a long command stream, judged on how many
    # lines failed and a digest of every line, then the final state per desk.
    _level, _count, _seed = (int(_value) for _value in _raw.split()[1:])
    _digest = _hashlib.sha256()
    _errors = 0
    for _line in _Stream(_seed, _level).commands(_count):
        _out = str(_run(portfolio, _line))
        _errors += _out.startswith('ERROR')
        _digest.update(_out.encode())
    emit('perf commands=%d errors=%d digest=%s' % (_count, _errors, _digest.hexdigest()[:16]))
    for _user in _Stream.USERS:
        _final = [_user] + [portfolio.avg_buy_price(_user, _asset) for _asset in _Stream.ASSETS]
        if _level >= 2:
            _final += [portfolio.position(_user, _asset) for _asset in _Stream.ASSETS]
            _final.append(portfolio.realized_pnl(_user))
        if _level >= 3:
            _final += [portfolio.avg_cost(_user, _asset) for _asset in _Stream.ASSETS]
        emit(' '.join(str(_part) for _part in _final))
