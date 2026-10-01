from collections import Counter

from .clock import VirtualClock
from .server import PaymentsServer
from .transport import Transport

# The charges on the sandbox account, in cents. data/refunds.csv refunds them.
DEFAULT_CHARGES = {
    "ch_1001": 5000,
    "ch_1002": 12000,
    "ch_1003": 2500,
    "ch_1004": 8000,
    "ch_1005": 4000,
    "ch_1006": 15000,
    "ch_1007": 3000,
    "ch_1008": 6000,
}


class Sandbox:
    """A fake Payments API, a virtual clock and a transport, wired together.

        sandbox = Sandbox(seed=7, chaos=0.3)
        client = PaymentsClient(sandbox.transport, sandbox.api_key)

    seed     which requests fail. The same seed always fails the same ones.
    chaos    share of refund requests that fail, 0 to 1 (see chaos.py)
    charges  charge id to amount in cents. Defaults to DEFAULT_CHARGES.
    timeout  seconds the transport waits for an answer before giving up
    """

    api_key = "sk_test_sbx_9f3b2c71"

    def __init__(self, seed=0, chaos=0.0, charges=None, timeout=10):
        self.clock = VirtualClock()
        self.server = PaymentsServer(
            self.clock,
            seed=seed,
            chaos=chaos,
            charges=dict(DEFAULT_CHARGES if charges is None else charges),
            api_key=self.api_key,
        )
        self.transport = Transport(self.server, self.clock, timeout=timeout)

    def calls(self, method=None, path=None):
        """Requests sent so far, oldest first, optionally only one method and path."""
        return [
            call
            for call in self.transport.calls
            if (method is None or call.method == method) and (path is None or call.path == path)
        ]

    def traffic(self):
        """One line about what the client sent and how long it waited."""
        statuses = Counter("timeout" if call.status is None else str(call.status) for call in self.transport.calls)
        parts = ", ".join("%d x %s" % (count, status) for status, count in sorted(statuses.items()))
        return "%d requests (%s), slept %ss" % (len(self.transport.calls), parts or "none", self.clock.slept)

    def audit(self):
        """What the server actually did, charge by charge. The ground truth."""
        made = Counter(refund["charge"] for refund in self.server.refunds)
        lines = ["%-8s %8s %9s  %s" % ("charge", "amount", "refunded", "refunds")]
        for charge_id, charge in sorted(self.server.charges.items()):
            lines.append(
                "%-8s %8d %9d  %d" % (charge_id, charge["amount"], charge["amount_refunded"], made[charge_id])
            )
        return "\n".join(lines)
