class Partner:
    """A delivery partner: where they are, and the one order they carry."""

    def __init__(self, name, x, y):
        self.name = name
        self.x = x
        self.y = y
        self.order = None

    def distance(self, x, y):
        return abs(self.x - x) + abs(self.y - y)


class Order:
    """One order. Its status only ever moves forward."""

    def __init__(self, order_id, x, y, seq):
        self.id = order_id
        self.x = x
        self.y = y
        self.seq = seq          # placing order, so the oldest waiting is the smallest
        self.status = 'waiting'
        self.partner = None


class Dispatcher:
    """Matches orders to the nearest free partner, and queues the rest.

    Every time a partner becomes free (they join, deliver, or their order is
    cancelled) the same helper runs: take the oldest waiting order they can
    reach. That single path is what keeps waiting orders from being forgotten.
    """

    def __init__(self, reach):
        self._reach = reach
        self._partners = {}   # name -> Partner
        self._orders = {}     # id -> Order
        self._placed = 0

    def _assign(self, order, partner):
        order.status = 'assigned'
        order.partner = partner
        partner.order = order

    def _take_next(self, partner):
        """A free partner takes the oldest waiting order in reach, if any."""
        waiting = [order for order in self._orders.values()
                   if order.status == 'waiting'
                   and partner.distance(order.x, order.y) <= self._reach]
        if not waiting:
            return None
        order = min(waiting, key=lambda order: order.seq)
        self._assign(order, partner)
        return order.id

    def add_partner(self, name, x, y):
        if name in self._partners:
            return False
        partner = Partner(name, x, y)
        self._partners[name] = partner
        self._take_next(partner)
        return True

    def place(self, order_id, x, y):
        if order_id in self._orders:
            raise ValueError('order already exists')
        order = Order(order_id, x, y, self._placed)
        self._placed += 1
        self._orders[order_id] = order
        free = [partner for partner in self._partners.values()
                if partner.order is None and partner.distance(x, y) <= self._reach]
        if not free:
            return None
        best = min(free, key=lambda partner: (partner.distance(x, y), partner.name))
        self._assign(order, best)
        return best.name

    def _get(self, order_id):
        order = self._orders.get(order_id)
        if order is None:
            raise ValueError('unknown order')
        return order

    def deliver(self, order_id, x, y):
        order = self._get(order_id)
        if order.status != 'assigned':
            raise ValueError('order is not out for delivery')
        order.status = 'delivered'
        partner = order.partner
        partner.order = None
        partner.x, partner.y = x, y
        return self._take_next(partner)

    def cancel(self, order_id):
        order = self._get(order_id)
        if order.status == 'waiting':
            order.status = 'cancelled'
            return True
        if order.status != 'assigned':
            return False
        order.status = 'cancelled'
        partner = order.partner
        order.partner = None
        partner.order = None
        self._take_next(partner)
        return True

    def status(self, order_id):
        return self._get(order_id).status

    def partner_of(self, order_id):
        partner = self._get(order_id).partner
        return None if partner is None else partner.name

    def free(self):
        return sorted(name for name, partner in self._partners.items() if partner.order is None)
