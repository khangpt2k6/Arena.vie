class FlatRateShipping:
    """A scheme written by the judge. It inherits from nothing you wrote."""

    def __init__(self, amount):
        self.amount = float(amount)

    def quote(self, weight, distance):
        return self.amount


class PerKiloShipping:
    """A second foreign scheme, to check you did not hard code a class list."""

    def __init__(self, rate):
        self.rate = float(rate)

    def quote(self, weight, distance):
        return self.rate * weight


def _build(kind, args):
    if kind == 'standard':
        return StandardShipping()
    if kind == 'express':
        return ExpressShipping()
    if kind == 'freight':
        return FreightShipping()
    if kind == 'flat':
        return FlatRateShipping(float(args[0]))
    if kind == 'perkilo':
        return PerKiloShipping(float(args[0]))
    raise ValueError('Unknown strategy kind: ' + kind)


calculator = None

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]
    if _cmd == 'New':
        calculator = ShippingCalculator()
    elif _cmd == 'Reg':
        calculator.register(_parts[1], _build(_parts[2], _parts[3:]))
    elif _cmd == 'Unreg':
        calculator.unregister(_parts[1])
    elif _cmd == 'Names':
        print('Names ' + ','.join(calculator.names()))
    elif _cmd == 'Quote':
        try:
            print('Quote %s %.2f' % (
                _parts[1], calculator.quote(_parts[1], float(_parts[2]), float(_parts[3]))))
        except KeyError:
            print('Quote %s unknown' % _parts[1])
    elif _cmd == 'All':
        for _name, _price in calculator.quote_all(float(_parts[1]), float(_parts[2])):
            print('  %s %.2f' % (_name, _price))
    elif _cmd == 'Cheapest':
        _best = calculator.cheapest(float(_parts[1]), float(_parts[2]))
        if _best is None:
            print('Cheapest none')
        else:
            print('Cheapest %s %.2f' % (_best[0], _best[1]))
    else:
        raise ValueError('Unknown command: ' + _cmd)
