import heapq
from collections import deque


class Order:
    """One order line. `quantity` is what is still open and shrinks as it fills."""

    def __init__(self, order_id: str, side: str, instrument: str, quantity: int, price: int) -> None:
        self.order_id = order_id
        self.side = side
        self.instrument = instrument
        self.quantity = quantity
        self.price = price


class BookSide:
    """One side of one instrument's book.

    A FIFO queue per price level, a running total per level, and a heap of the
    level prices so the best one is cheap to find. `sign` is +1 for asks, where
    the lowest price is best, and -1 for bids, where the highest is. The heap
    stores sign * price, and entries for emptied levels are dropped lazily.
    """

    def __init__(self, sign: int) -> None:
        self._sign = sign
        self._queues = {}  # price -> deque of orders, oldest first
        self._totals = {}  # price -> open quantity at that price, always > 0
        self._heap = []

    def best_price(self):
        while self._heap and self._sign * self._heap[0] not in self._queues:
            heapq.heappop(self._heap)
        return self._sign * self._heap[0] if self._heap else None

    def _within(self, price: int, limit: int) -> bool:
        return self._sign * price <= self._sign * limit

    def crosses(self, limit: int) -> bool:
        """Whether an incoming order with this limit would trade right now."""
        best = self.best_price()
        return best is not None and self._within(best, limit)

    def add(self, order: Order) -> None:
        queue = self._queues.get(order.price)
        if queue is None:
            queue = self._queues[order.price] = deque()
            self._totals[order.price] = 0
            heapq.heappush(self._heap, self._sign * order.price)
        queue.append(order)
        self._totals[order.price] += order.quantity

    def remove(self, order: Order) -> None:
        """Cancel a resting order. It stays in its queue as a zero tombstone."""
        self._totals[order.price] -= order.quantity
        order.quantity = 0
        if self._totals[order.price] == 0:
            self._drop(order.price)

    def _drop(self, price: int) -> None:
        del self._queues[price]
        del self._totals[price]

    def fillable(self, limit: int, wanted: int) -> int:
        """Open quantity at prices within limit, counted until wanted is reached."""
        found, popped, seen = 0, [], set()
        while found < wanted and self._heap:
            key = heapq.heappop(self._heap)
            popped.append(key)
            price = self._sign * key
            if price not in self._totals or price in seen:
                continue  # an emptied level, or a duplicate entry for one that came back
            if not self._within(price, limit):
                break
            seen.add(price)
            found += self._totals[price]
        for key in popped:
            heapq.heappush(self._heap, key)
        return found

    def match(self, incoming: Order) -> list:
        """Fill incoming against this side while prices cross.

        Returns (resting order, quantity, price) per fill, best price first and
        oldest first within a price. The trade price is the resting price.
        """
        fills = []
        while incoming.quantity and self.crosses(incoming.price):
            price = self.best_price()
            queue = self._queues[price]
            while incoming.quantity and queue:
                resting = queue[0]
                size = min(incoming.quantity, resting.quantity)
                if size:
                    resting.quantity -= size
                    incoming.quantity -= size
                    self._totals[price] -= size
                    fills.append((resting, size, price))
                if resting.quantity == 0:
                    queue.popleft()
            if self._totals[price] == 0:
                self._drop(price)
        return fills


class Book:
    """Both sides of one instrument."""

    def __init__(self) -> None:
        self._bids = BookSide(-1)
        self._asks = BookSide(1)

    def own_side(self, order: Order) -> BookSide:
        return self._bids if order.side == 'BUY' else self._asks

    def other_side(self, order: Order) -> BookSide:
        return self._asks if order.side == 'BUY' else self._bids


class Execution:
    """A plain limit order: trade what crosses, rest the remainder."""

    rests = True

    def may_start(self, order: Order, opposite: BookSide) -> bool:
        return True


class ImmediateOrCancel(Execution):
    rests = False


class FillOrKill(Execution):
    rests = False

    def may_start(self, order: Order, opposite: BookSide) -> bool:
        return opposite.fillable(order.price, order.quantity) >= order.quantity


class MakerOrCancel(Execution):
    def may_start(self, order: Order, opposite: BookSide) -> bool:
        return not opposite.crosses(order.price)


EXECUTIONS = {
    None: Execution(),
    'IOC': ImmediateOrCancel(),
    'FOK': FillOrKill(),
    'MOC': MakerOrCancel(),
}


class MatchingEngine:
    def __init__(self) -> None:
        self._books = {}    # instrument -> Book, in order of first appearance
        self._resting = {}  # order id -> resting Order, in arrival order

    def process(self, line: str) -> list[str]:
        fields = line.split()
        if len(fields) == 2 and fields[0] == 'CANCEL':
            self._cancel(fields[1])
            return []
        order_id, side, instrument = fields[0], fields[1], fields[2]
        order = Order(order_id, side, instrument, int(fields[3]), int(fields[4]))
        execution = EXECUTIONS[fields[5] if len(fields) > 5 else None]
        return self._submit(order, execution)

    def _book(self, instrument: str) -> Book:
        if instrument not in self._books:
            self._books[instrument] = Book()
        return self._books[instrument]

    def _submit(self, order: Order, execution: Execution) -> list[str]:
        book = self._book(order.instrument)
        opposite = book.other_side(order)
        if not execution.may_start(order, opposite):
            return []
        trades = []
        for resting, size, price in opposite.match(order):
            trades.append('TRADE %s %s %s %d %d' % (
                order.instrument, order.order_id, resting.order_id, size, price))
            if resting.quantity == 0:
                del self._resting[resting.order_id]
        if order.quantity and execution.rests:
            book.own_side(order).add(order)
            self._resting[order.order_id] = order
        return trades

    def _cancel(self, order_id: str) -> None:
        order = self._resting.pop(order_id, None)
        if order is not None:
            self._books[order.instrument].own_side(order).remove(order)

    def remaining(self) -> list[str]:
        sells = {instrument: [] for instrument in self._books}
        buys = {instrument: [] for instrument in self._books}
        for order in self._resting.values():
            target = sells if order.side == 'SELL' else buys
            target[order.instrument].append('%s %s %s %d %d' % (
                order.order_id, order.side, order.instrument, order.quantity, order.price))
        lines = []
        for instrument in self._books:
            lines.extend(sells[instrument])
            lines.extend(buys[instrument])
        return lines
