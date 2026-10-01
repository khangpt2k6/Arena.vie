from refunds.errors import ApiError
from refunds.report import Report, RowResult


def idempotency_key_for(request):
    """The Idempotency-Key for one row of the CSV.

    Built from the request id and nothing else. The same refund request gets
    the same key on every attempt, every rerun and in every process, so the
    API makes its refund at most once. Leaving the amount out is deliberate:
    a row whose amount changed after it was refunded comes back as a 409
    conflict for a person to look at, instead of quietly refunding again.
    """
    return "refund-" + request.request_id


def run_refunds(client, requests):
    """Send every refund request, in file order, and return the Report.

    One row's failure never stops the job. Rerunning the whole job is always
    safe: rows that already went through are answered from the API's
    idempotency records and come back with the same refund ids.
    """
    report = Report()
    seen = set()
    for request in requests:
        if request.request_id in seen:
            report.add(RowResult.of(request, "duplicate"))
            continue
        seen.add(request.request_id)

        try:
            refund = client.create_refund(
                request.charge,
                request.amount,
                idempotency_key=idempotency_key_for(request),
                reason=request.reason,
            )
        except ApiError as error:
            report.add(RowResult.of(request, *_outcome(error)))
            continue
        report.add(RowResult.of(request, "refunded", refund["id"]))
    return report


def _outcome(error):
    """(status, detail) for a row whose refund raised."""
    if error.status is None:
        return "failed", "timeout"
    if error.status == 429 or error.status >= 500:
        return "failed", str(error.status)
    if error.status == 409:
        return "conflict", error.code or "409"
    return "rejected", error.code or str(error.status)
