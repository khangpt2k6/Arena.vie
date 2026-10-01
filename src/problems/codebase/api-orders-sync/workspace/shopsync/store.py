class OrderStore:
    """Our local copy of the orders, keyed by order id.

    In production this is a database table. Here it is a dict, which is all
    the sync needs to show.
    """

    def __init__(self):
        self._orders = {}

    def upsert(self, order):
        """Save `order`. Returns "inserted", "updated" or "unchanged"."""
        current = self._orders.get(order["id"])
        if current == order:
            return "unchanged"
        self._orders[order["id"]] = dict(order)
        return "inserted" if current is None else "updated"

    def get(self, order_id):
        order = self._orders.get(order_id)
        return dict(order) if order is not None else None

    def ids(self):
        return sorted(self._orders)

    def __len__(self):
        return len(self._orders)
