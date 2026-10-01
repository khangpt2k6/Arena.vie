from dataclasses import dataclass

# Every status a row can end up with, in the order the summary lists them.
STATUSES = ("refunded", "rejected", "conflict", "duplicate", "failed")


@dataclass(frozen=True)
class RowResult:
    """What happened to one row of the CSV.

    `detail` depends on the status: the refund id for "refunded", the error
    code for "rejected" and "conflict", the last status or "timeout" for
    "failed", and "" for "duplicate". README.md has the full rules.
    """

    request_id: str
    charge: str
    amount: int
    status: str
    detail: str = ""

    @classmethod
    def of(cls, request, status, detail=""):
        return cls(request.request_id, request.charge, request.amount, status, detail)


class Report:
    """The reconciliation report: one RowResult per CSV row, in file order."""

    def __init__(self):
        self.rows = []

    def add(self, row):
        if row.status not in STATUSES:
            raise ValueError("unknown status %r" % (row.status,))
        self.rows.append(row)

    def summary(self):
        """Counts per status, plus the total refunded.

        Every status is a key, even at 0, so a reader never has to guess
        whether a missing key means none or a bug.
        """
        summary = {status: 0 for status in STATUSES}
        summary["refunded_cents"] = 0
        for row in self.rows:
            summary[row.status] += 1
            if row.status == "refunded":
                summary["refunded_cents"] += row.amount
        return summary

    def to_csv(self):
        """The rows as CSV text, header first, no trailing newline."""
        lines = ["request_id,charge,amount,status,detail"]
        for row in self.rows:
            lines.append("%s,%s,%d,%s,%s" % (row.request_id, row.charge, row.amount, row.status, row.detail))
        return "\n".join(lines)

    def render(self):
        """The summary as text, for people."""
        summary = self.summary()
        lines = ["%d rows" % len(self.rows)]
        for status in STATUSES:
            lines.append("  %-10s %d" % (status, summary[status]))
        lines.append("refunded in total: $%d.%02d" % divmod(summary["refunded_cents"], 100))
        return "\n".join(lines)
