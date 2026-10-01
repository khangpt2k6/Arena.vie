"""Run data/refunds.csv against a flaky sandbox and print the reconciliation.

    python main.py            seed 7
    python main.py 21         another seed, so other requests fail
"""

import sys

from refunds.client import PaymentsClient
from refunds.csvfile import read_requests
from refunds.job import run_refunds
from vendor import Sandbox

DATA_FILE = "data/refunds.csv"


def main(argv):
    seed = int(argv[1]) if len(argv) > 1 else 7
    sandbox = Sandbox(seed=seed, chaos=0.4)
    client = PaymentsClient(sandbox.transport, sandbox.api_key)
    with open(DATA_FILE, encoding="utf-8") as handle:
        requests = read_requests(handle.read())

    try:
        report = run_refunds(client, requests)
        print(report.to_csv())
        print()
        print(report.render())
    finally:
        # What the server did, whatever the job thinks it did.
        print()
        print(sandbox.audit())
        print(sandbox.traffic())


if __name__ == "__main__":
    main(sys.argv)
