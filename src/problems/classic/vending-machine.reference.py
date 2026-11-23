COINS = (100, 25, 10, 5)


class VendingMachine:
    def __init__(self, coins: dict[int, int] | None = None) -> None:
        self._slots: dict[str, list[int]] = {}  # item -> [count, price]
        self._balance = 0
        self._inserted: list[int] = []
        # Part 2: the coins the machine can give change from. None means
        # unlimited change, which is Part 1.
        self._box = dict(coins) if coins is not None else None

    def restock(self, item: str, count: int, price: int) -> None:
        slot = self._slots.setdefault(item, [0, price])
        slot[0] += count
        slot[1] = price

    def insert(self, coin: int) -> int:
        if coin not in COINS:
            raise ValueError('invalid coin')
        self._balance += coin
        self._inserted.append(coin)
        if self._box is not None:
            self._box[coin] = self._box.get(coin, 0) + 1
        return self._balance

    def buy(self, item: str) -> int:
        count, price = self._slots.get(item, (0, 0))
        if count == 0:
            raise ValueError('sold out')
        if self._balance < price:
            raise ValueError('need %d more' % (price - self._balance))
        change = self._balance - price
        self._pay_out(change)
        self._slots[item][0] -= 1
        self._balance = 0
        self._inserted = []
        return change

    def refund(self) -> int:
        if self._box is not None:
            for coin in self._inserted:
                self._box[coin] -= 1
        amount = self._balance
        self._balance = 0
        self._inserted = []
        return amount

    # ---- level 2 ----------------------------------------------------------

    def _pay_out(self, amount: int) -> None:
        if self._box is None:
            return
        # Largest coin first, only coins the box has. Check before taking
        # anything, so a failed sale changes nothing.
        plan = {}
        for coin in COINS:
            plan[coin] = min(amount // coin, self._box.get(coin, 0))
            amount -= plan[coin] * coin
        if amount:
            raise ValueError('exact change only')
        for coin, used in plan.items():
            self._box[coin] -= used
