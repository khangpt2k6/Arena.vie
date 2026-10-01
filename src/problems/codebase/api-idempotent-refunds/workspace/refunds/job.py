from refunds.errors import ApiError
from refunds.report import Report, RowResult


def idempotency_key_for(request):
    """The Idempotency-Key for one row of the CSV.

    TODO: see task 2 in README.md.
    """
    raise NotImplementedError


def run_refunds(client, requests):
    """Send every refund request, in file order, and return the Report.

    TODO: see task 3 in README.md. This sends every row once and calls any
    error a rejection.
    """
    report = Report()
    for request in requests:
        try:
            refund = client.create_refund(request.charge, request.amount, reason=request.reason)
        except ApiError as error:
            report.add(RowResult.of(request, "rejected", error.code or str(error.status)))
            continue
        report.add(RowResult.of(request, "refunded", refund["id"]))
    return report
