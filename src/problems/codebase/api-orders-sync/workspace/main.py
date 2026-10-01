"""Sync a sandbox account's orders and show what it cost.

    python main.py            seed 7
    python main.py 21         another seed, so other requests fail
"""

import sys

from shopsync.client import OrdersClient
from shopsync.store import OrderStore
from shopsync.sync import sync_orders
from vendor import Sandbox

# 2026-01-02 00:00:00 UTC. The sandbox's orders start on 2026-01-01.
SINCE = 1767312000


def main(argv):
    seed = int(argv[1]) if len(argv) > 1 else 7
    sandbox = Sandbox(seed=seed, orders=2500, chaos=0.4, token_ttl=20)
    client = OrdersClient(sandbox.transport, sandbox.client_id, sandbox.client_secret)
    store = OrderStore()

    result = sync_orders(client, store, since=SINCE)
    print("inserted %d, updated %d, unchanged %d" % (result.inserted, result.updated, result.unchanged))
    print("next run: since=%d" % result.next_since)
    print("expected %d orders, store has %d" % (len(sandbox.server.orders_since(SINCE)), len(store)))
    print(sandbox.traffic())


if __name__ == "__main__":
    main(sys.argv)
