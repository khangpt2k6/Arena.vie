from refunds.client import PaymentsClient
from refunds.csvfile import RefundRequest, read_requests
from refunds.job import run_refunds
from vendor import Sandbox


def run(sandbox, requests):
    return run_refunds(PaymentsClient(sandbox.transport, sandbox.api_key), requests)


def rows(report):
    return [(row.request_id, row.status, row.detail) for row in report.rows]


def test_csv_rows_are_read_in_file_order():
    requests = read_requests("request_id,charge,amount,reason\nrr_1,ch_1001,500,\nrr_2,ch_1002,700,fraudulent\n")
    assert requests == [
        RefundRequest("rr_1", "ch_1001", 500, "requested_by_customer"),
        RefundRequest("rr_2", "ch_1002", 700, "fraudulent"),
    ]


def test_refunds_and_rejections_are_reported():
    sandbox = Sandbox()
    requests = [
        RefundRequest("rr_1", "ch_1001", 2000, "requested_by_customer"),
        RefundRequest("rr_2", "ch_1003", 9000, "requested_by_customer"),
        RefundRequest("rr_3", "ch_4040", 100, "requested_by_customer"),
    ]
    report = run(sandbox, requests)
    assert rows(report) == [
        ("rr_1", "refunded", "re_0001"),
        ("rr_2", "rejected", "amount_too_large"),
        ("rr_3", "rejected", "resource_missing"),
    ]


def test_a_lost_answer_does_not_refund_twice():
    sandbox = Sandbox()
    # The refund is made, then the answer comes back as a 502.
    sandbox.server.fail_next("commit_then_502")
    report = run(sandbox, [RefundRequest("rr_1", "ch_1001", 2000, "requested_by_customer")])
    assert rows(report) == [("rr_1", "refunded", "re_0001")]
    assert len(sandbox.server.refunds) == 1
    assert sandbox.server.charges["ch_1001"]["amount_refunded"] == 2000


def test_summary_counts_every_status():
    sandbox = Sandbox()
    requests = [
        RefundRequest("rr_1", "ch_1001", 2000, "requested_by_customer"),
        RefundRequest("rr_2", "ch_1003", 9000, "requested_by_customer"),
        RefundRequest("rr_3", "ch_1002", 500, "requested_by_customer"),
    ]
    summary = run(sandbox, requests).summary()
    assert summary == {
        "refunded": 2,
        "rejected": 1,
        "conflict": 0,
        "duplicate": 0,
        "failed": 0,
        "refunded_cents": 2500,
    }
