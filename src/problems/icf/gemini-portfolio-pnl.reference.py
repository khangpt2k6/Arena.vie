from collections import deque
from decimal import ROUND_DOWN, ROUND_HALF_UP, Decimal, getcontext, localcontext

# The default 28 significant digits is not enough: an 8 decimal price times an
# 8 decimal quantity times a fee factor can need more, and Decimal would round
# without saying so.
getcontext().prec = 100

SUPPORTED = {'BTC', 'ETH', 'LTC', 'XLM'}
CENT = Decimal('0.01')
BPS = Decimal(10000)


def money(value: Decimal) -> str:
    """Two decimals, half away from zero, and never '-0.00'."""
    rounded = value.quantize(CENT, rounding=ROUND_HALF_UP)
    if rounded == 0:
        rounded = abs(rounded)
    return format(rounded, 'f')


def average(total: Decimal, quantity: Decimal) -> str:
    """total / quantity rounded half up to cents, with no double rounding.

    Truncating far past two decimals never crosses an x.xx5 boundary, so
    rounding the truncated quotient gives the same answer as rounding the
    exact one.
    """
    with localcontext() as context:
        context.prec = 80
        context.rounding = ROUND_DOWN
        quotient = total / quantity
    return money(quotient)


class Lot:
    """What one buy left open: a unit cost, fee included, and a quantity."""

    def __init__(self, unit_cost: Decimal, quantity: Decimal) -> None:
        self.unit_cost = unit_cost
        self.quantity = quantity


class Holding:
    """One user's position in one asset."""

    def __init__(self) -> None:
        self._lots = deque()           # open lots, oldest first
        self._quantity = Decimal(0)    # sum of open lot quantities
        self._open_cost = Decimal(0)   # sum of unit cost * quantity over open lots
        self._bought_cost = Decimal(0)  # raw price * quantity over every buy ever
        self._bought_quantity = Decimal(0)

    def buy(self, quantity: Decimal, price: Decimal, unit_cost: Decimal) -> None:
        self._lots.append(Lot(unit_cost, quantity))
        self._quantity += quantity
        self._open_cost += unit_cost * quantity
        self._bought_cost += price * quantity
        self._bought_quantity += quantity

    def can_sell(self, quantity: Decimal) -> bool:
        return quantity <= self._quantity

    def sell(self, quantity: Decimal, net_price: Decimal) -> Decimal:
        """Consume open lots oldest first and return the realized P&L."""
        realized = Decimal(0)
        left = quantity
        while left > 0:
            lot = self._lots[0]
            taken = min(lot.quantity, left)
            realized += (net_price - lot.unit_cost) * taken
            self._open_cost -= lot.unit_cost * taken
            lot.quantity -= taken
            left -= taken
            if lot.quantity == 0:
                self._lots.popleft()
        self._quantity -= quantity
        return realized

    def average_buy_price(self) -> str:
        if self._bought_quantity == 0:
            return 'NONE'
        return average(self._bought_cost, self._bought_quantity)

    def position(self) -> str:
        if self._quantity == 0:
            return '0'
        return format(self._quantity.normalize(), 'f')

    def average_cost(self) -> str:
        if self._quantity == 0:
            return 'NONE'
        return average(self._open_cost, self._quantity)


class Portfolio:
    def __init__(self) -> None:
        self._holdings = {}  # (user, asset) -> Holding
        self._realized = {}  # user -> realized P&L, exact
        self._fee_bps = 0

    def _holding(self, user: str, asset: str) -> Holding:
        key = (user, asset)
        if key not in self._holdings:
            self._holdings[key] = Holding()
        return self._holdings[key]

    # ---- level 1 ----------------------------------------------------------
    def buy(self, user: str, asset: str, qty: str, price: str) -> str:
        if asset not in SUPPORTED:
            return 'ERROR unsupported asset %s' % asset
        raw = Decimal(price)
        unit_cost = raw * (BPS + self._fee_bps) / BPS  # exact, dividing by 10000 only shifts digits
        self._holding(user, asset).buy(Decimal(qty), raw, unit_cost)
        return 'OK'

    def sell(self, user: str, asset: str, qty: str, price: str) -> str:
        if asset not in SUPPORTED:
            return 'ERROR unsupported asset %s' % asset
        quantity = Decimal(qty)
        holding = self._holding(user, asset)
        if not holding.can_sell(quantity):
            return 'ERROR insufficient %s' % asset
        net_price = Decimal(price) * (BPS - self._fee_bps) / BPS
        realized = holding.sell(quantity, net_price)
        self._realized[user] = self._realized.get(user, Decimal(0)) + realized
        return 'OK'

    def avg_buy_price(self, user: str, asset: str) -> str:
        if asset not in SUPPORTED:
            return 'ERROR unsupported asset %s' % asset
        return self._holding(user, asset).average_buy_price()

    # ---- level 2 ----------------------------------------------------------
    def position(self, user: str, asset: str) -> str:
        if asset not in SUPPORTED:
            return 'ERROR unsupported asset %s' % asset
        return self._holding(user, asset).position()

    def realized_pnl(self, user: str) -> str:
        return money(self._realized.get(user, Decimal(0)))

    # ---- level 3 ----------------------------------------------------------
    def avg_cost(self, user: str, asset: str) -> str:
        if asset not in SUPPORTED:
            return 'ERROR unsupported asset %s' % asset
        return self._holding(user, asset).average_cost()

    def set_fee(self, bps: int) -> str:
        self._fee_bps = bps
        return 'OK'
