class Ledger:
    """Keeps the latest known state of every order from webhook events.

    Two pieces of state do all the work. `_orders` holds the newest order
    object seen, keyed by id, and its version is what makes an out of order
    event harmless. `_done` holds the ids of events that reached a final
    answer, which is what makes a redelivery harmless. A transient failure is
    kept out of `_done` on purpose, so the redelivery gets another chance.
    """

    def __init__(self, client):
        self._client = client
        self._orders = {}
        self._done = set()

    def handle(self, event) -> str:
        if event['id'] in self._done:
            return 'duplicate'
        order_id = event['order_id']
        stored = self._orders.get(order_id)
        if stored is not None and stored['version'] >= event['version']:
            self._done.add(event['id'])
            return 'stale'

        status, body = self._client.get('/orders/%s' % order_id)
        if status == 404:
            self._done.add(event['id'])
            return 'ignored'
        if status != 200 or not isinstance(body, dict):
            return 'failed'
        # The API can lag behind an event it already sent. Never let an older
        # read overwrite a newer one.
        if stored is None or body['version'] > stored['version']:
            self._orders[order_id] = body
        self._done.add(event['id'])
        return 'applied'

    def status(self, order_id) -> str | None:
        order = self._orders.get(order_id)
        return order['status'] if order is not None else None

    def revenue(self) -> int:
        return sum(order['amount'] for order in self._orders.values() if order['status'] == 'paid')
