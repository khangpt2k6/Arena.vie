class SpyObserver:
    """A listener written by the judge.

    It inherits from nothing you wrote. If Stock only accepts PriceLogger or
    ThresholdAlert, every case using SpyObserver will fail.
    """

    def __init__(self, name):
        self.name = name
        self.messages = []

    def on_price_change(self, symbol, old_price, new_price):
        self.messages.append("%s %.2f>%.2f" % (symbol, old_price, new_price))


_stocks = {}
_observers = {}

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]
    if _cmd == 'Stock':
        _stocks[_parts[1]] = Stock(_parts[1], float(_parts[2]))
    elif _cmd == 'Logger':
        _observers[_parts[1]] = PriceLogger()
    elif _cmd == 'Alert':
        _observers[_parts[1]] = ThresholdAlert(float(_parts[2]))
    elif _cmd == 'Spy':
        _observers[_parts[1]] = SpyObserver(_parts[1])
    elif _cmd == 'Sub':
        _stocks[_parts[1]].subscribe(_observers[_parts[2]])
    elif _cmd == 'Unsub':
        _stocks[_parts[1]].unsubscribe(_observers[_parts[2]])
    elif _cmd == 'SetPrice':
        _stocks[_parts[1]].set_price(float(_parts[2]))
    elif _cmd == 'Price':
        print('Price %s %.2f' % (_parts[1], _stocks[_parts[1]].price))
    elif _cmd == 'Dump':
        _messages = _observers[_parts[1]].messages
        print('Dump %s %d' % (_parts[1], len(_messages)))
        for _message in _messages:
            print('  ' + _message)
    else:
        raise ValueError('Unknown command: ' + _cmd)
