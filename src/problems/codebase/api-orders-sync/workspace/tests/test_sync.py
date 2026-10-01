from shopsync.client import OrdersClient
from shopsync.store import OrderStore
from shopsync.sync import sync_orders
from vendor import Sandbox


def test_first_sync_inserts_every_new_order():
    sandbox = Sandbox(seed=4, orders=30)
    client = OrdersClient(sandbox.transport, sandbox.client_id, sandbox.client_secret)
    store = OrderStore()
    orders = sandbox.server.orders
    since = orders[10]["created"]

    result = sync_orders(client, store, since)

    assert (result.inserted, result.updated, result.unchanged) == (20, 0, 0)
    assert result.next_since == orders[-1]["created"]
    assert store.ids() == [order["id"] for order in orders[10:]]
