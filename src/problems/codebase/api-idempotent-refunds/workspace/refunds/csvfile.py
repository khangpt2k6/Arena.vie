import csv
import io
from dataclasses import dataclass


@dataclass(frozen=True)
class RefundRequest:
    """One row of the support tool's export."""

    request_id: str  # the support ticket's id, unique per refund the customer asked for
    charge: str
    amount: int  # cents
    reason: str


def read_requests(text):
    """Every row of the CSV, in file order. Rows are not checked or deduplicated."""
    requests = []
    for row in csv.DictReader(io.StringIO(text)):
        requests.append(
            RefundRequest(
                request_id=row["request_id"].strip(),
                charge=row["charge"].strip(),
                amount=int(row["amount"]),
                reason=(row.get("reason") or "").strip() or "requested_by_customer",
            )
        )
    return requests
