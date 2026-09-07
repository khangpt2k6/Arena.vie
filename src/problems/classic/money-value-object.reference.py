class Money:
    """An amount of one currency, in whole cents, that never changes.

    Every operation returns a new Money. Two Money objects holding the same
    cents and the same currency are the same value, which is what lets them be
    dictionary keys and what makes == mean something useful.
    """

    __slots__ = ('_amount', '_currency')

    def __init__(self, amount, currency):
        if not isinstance(amount, int) or isinstance(amount, bool):
            raise ValueError('amount must be whole cents')
        code = str(currency).upper()
        if len(code) != 3 or not code.isalpha():
            raise ValueError('bad currency: ' + str(currency))
        # Written through object.__setattr__ so the guard below can refuse
        # every later write without also blocking construction.
        object.__setattr__(self, '_amount', amount)
        object.__setattr__(self, '_currency', code)

    def __setattr__(self, name, value):
        raise AttributeError('Money is immutable')

    @property
    def amount(self):
        return self._amount

    @property
    def currency(self):
        return self._currency

    def _same(self, other):
        if self._currency != other.currency:
            raise ValueError(
                'currency mismatch: %s and %s' % (self._currency, other.currency)
            )

    def plus(self, other):
        self._same(other)
        return Money(self._amount + other.amount, self._currency)

    def minus(self, other):
        self._same(other)
        return Money(self._amount - other.amount, self._currency)

    def times(self, factor):
        if not isinstance(factor, int) or isinstance(factor, bool):
            raise ValueError('factor must be a whole number')
        return Money(self._amount * factor, self._currency)

    def negate(self):
        return Money(-self._amount, self._currency)

    def split(self, ways):
        if not isinstance(ways, int) or isinstance(ways, bool) or ways <= 0:
            raise ValueError('ways must be positive')
        # Floor division leaves a non negative leftover for negative amounts
        # too, so one formula covers both signs.
        base = self._amount // ways
        leftover = self._amount - base * ways
        return [
            Money(base + (1 if index < leftover else 0), self._currency)
            for index in range(ways)
        ]

    def is_zero(self):
        return self._amount == 0

    def compare(self, other):
        self._same(other)
        if self._amount < other.amount:
            return -1
        return 1 if self._amount > other.amount else 0

    def format(self):
        sign = '-' if self._amount < 0 else ''
        whole = abs(self._amount) // 100
        cents = abs(self._amount) % 100
        return '%s %s%d.%02d' % (self._currency, sign, whole, cents)

    def __eq__(self, other):
        if not isinstance(other, Money):
            return NotImplemented
        return self._amount == other.amount and self._currency == other.currency

    def __ne__(self, other):
        result = self.__eq__(other)
        return result if result is NotImplemented else not result

    def __hash__(self):
        return hash((self._amount, self._currency))

    def __repr__(self):
        return 'Money(%d, %r)' % (self._amount, self._currency)
