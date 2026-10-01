from collections import Counter

from .clock import VirtualClock
from .server import OrdersServer
from .transport import Transport


class Sandbox:
    """A fake Orders API, a virtual clock and a transport, wired together.

        sandbox = Sandbox(seed=7, orders=120, chaos=0.3, token_ttl=60)
        client = OrdersClient(sandbox.transport, sandbox.client_id, sandbox.client_secret)

    seed       which orders exist and which requests fail. The same seed
               always gives the same orders and the same failures.
    orders     how many orders the account has
    chaos      share of API requests that fail with a 429 or a 5xx, 0 to 1
    token_ttl  seconds an access token lives
    """

    client_id = "ck_test_51Hx8a"
    client_secret = "cs_test_9d2f6c"

    def __init__(self, seed=0, orders=40, chaos=0.0, token_ttl=300):
        self.clock = VirtualClock()
        self.server = OrdersServer(
            self.clock,
            seed=seed,
            orders=orders,
            chaos=chaos,
            token_ttl=token_ttl,
            client_id=self.client_id,
            client_secret=self.client_secret,
        )
        self.transport = Transport(self.server, self.clock)

    def calls(self, method=None, path=None):
        """Requests sent so far, oldest first, optionally only one method and path."""
        return [
            call
            for call in self.transport.calls
            if (method is None or call.method == method) and (path is None or call.path == path)
        ]

    def traffic(self):
        """One line about what the client sent and how long it waited."""
        statuses = Counter(call.status for call in self.transport.calls)
        parts = ", ".join("%d x %d" % (count, status) for status, count in sorted(statuses.items()))
        return "%d requests (%s), slept %ss" % (len(self.transport.calls), parts or "none", self.clock.slept)
