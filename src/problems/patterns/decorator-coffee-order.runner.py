class JudgeCaramel:
    """An add on written by the judge.

    It inherits from nothing you wrote. If your decorators check the type of
    what they wrap, every case that stacks this one will fail.
    """

    def __init__(self, beverage):
        self._beverage = beverage

    def cost(self):
        return self._beverage.cost() + 0.25

    def description(self):
        return self._beverage.description() + ', Caramel'


class JudgeBrew:
    """A base drink written by the judge, for the same reason."""

    def cost(self):
        return 2.0

    def description(self):
        return 'Judge Brew'


_bases = {'Espresso': Espresso, 'HouseBlend': HouseBlend, 'DarkRoast': DarkRoast}
_wraps = {'Milk': Milk, 'Mocha': Mocha, 'Whip': Whip, 'Caramel': JudgeCaramel}
_drinks = {}

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]
    if _cmd == 'Base':
        _drinks[_parts[1]] = _bases[_parts[2]]()
    elif _cmd == 'Foreign':
        _drinks[_parts[1]] = JudgeBrew()
    elif _cmd == 'Wrap':
        _drinks[_parts[1]] = _wraps[_parts[2]](_drinks[_parts[3]])
    elif _cmd == 'Discount':
        _drinks[_parts[1]] = Discount(_drinks[_parts[3]], int(_parts[2]))
    elif _cmd == 'Cost':
        emit('cost %s %.2f' % (_parts[1], _drinks[_parts[1]].cost()))
    elif _cmd == 'Desc':
        emit('desc %s %s' % (_parts[1], _drinks[_parts[1]].description()))
    else:
        raise ValueError('Unknown command: ' + _cmd)
