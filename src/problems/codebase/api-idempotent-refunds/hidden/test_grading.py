import contextlib
import os
import sys
import time

# The judge ships its own untouched copy of vendor/ next to this file. Put it
# first on the path and forget any copy already imported, along with any of
# the solver's modules that may have bound names from it, so an edited
# vendor/ in the workspace cannot change what these tests see.
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
for _name in [name for name in sys.modules if name.split(".")[0] in ("vendor", "refunds")]:
    del sys.modules[_name]

from vendor import DEFAULT_CHARGES, Sandbox, SimulatedCrash  # noqa: E402

import pytest  # noqa: E402

from refunds.client import PaymentsClient  # noqa: E402
from refunds.csvfile import RefundRequest, read_requests  # noqa: E402
from refunds.errors import ApiError  # noqa: E402
from refunds.job import idempotency_key_for, run_refunds  # noqa: E402
from refunds.report import Report, RowResult  # noqa: E402
from refunds.retry import RetryPolicy  # noqa: E402

# The README's default policy, written out here so a changed default in
# refunds/retry.py does not move what is expected.
MAX_ATTEMPTS = 5
BASE_DELAY = 1
MAX_DELAY = 8

# data/refunds.csv as it ships. The grader keeps its own copy.
CSV = """request_id,charge,amount,reason
rr_5001,ch_1001,5000,requested_by_customer
rr_5002,ch_1002,4000,duplicate
rr_5003,ch_1002,4000,requested_by_customer
rr_5004,ch_1003,3000,requested_by_customer
rr_5005,ch_9999,1000,fraudulent
rr_5006,ch_1004,8000,requested_by_customer
rr_5002,ch_1002,4000,duplicate
rr_5007,ch_1005,1500,requested_by_customer
rr_5008,ch_1001,100,requested_by_customer
rr_5009,ch_1006,0,requested_by_customer
rr_5010,ch_1006,7500,requested_by_customer
rr_5011,ch_1007,3000,fraudulent
rr_5012,ch_1008,2000,requested_by_customer
rr_5013,ch_1002,4000,requested_by_customer
rr_5014,ch_1002,1,requested_by_customer
"""

EXPECTED = [
    ("rr_5001", "refunded", "re_0001"),
    ("rr_5002", "refunded", "re_0002"),
    ("rr_5003", "refunded", "re_0003"),
    ("rr_5004", "rejected", "amount_too_large"),
    ("rr_5005", "rejected", "resource_missing"),
    ("rr_5006", "refunded", "re_0004"),
    ("rr_5002", "duplicate", ""),
    ("rr_5007", "refunded", "re_0005"),
    ("rr_5008", "rejected", "amount_too_large"),
    ("rr_5009", "rejected", "parameter_invalid"),
    ("rr_5010", "refunded", "re_0006"),
    ("rr_5011", "refunded", "re_0007"),
    ("rr_5012", "refunded", "re_0008"),
    ("rr_5013", "refunded", "re_0009"),
    ("rr_5014", "rejected", "amount_too_large"),
]

REFUNDED_BY_CHARGE = {
    "ch_1001": 5000,
    "ch_1002": 12000,
    "ch_1003": 0,
    "ch_1004": 8000,
    "ch_1005": 1500,
    "ch_1006": 7500,
    "ch_1007": 3000,
    "ch_1008": 2000,
}


@contextlib.contextmanager
def no_real_sleep():
    """Waiting has to happen on the sandbox clock. A real sleep fails the test."""

    def refuse(seconds):
        raise AssertionError("time.sleep(%r) called. Wait with transport.sleep instead." % (seconds,))

    saved = time.sleep
    time.sleep = refuse
    try:
        yield
    finally:
        time.sleep = saved


def connect(sandbox, policy=None):
    return PaymentsClient(sandbox.transport, sandbox.api_key, policy=policy)


def run(sandbox, requests, policy=None):
    with no_real_sleep():
        return run_refunds(connect(sandbox, policy), requests)


def rows(report):
    return [(row.request_id, row.status, row.detail) for row in report.rows]


def request(request_id, charge, amount, reason="requested_by_customer"):
    return RefundRequest(request_id, charge, amount, reason)


def posts(sandbox):
    return sandbox.calls("POST", "/v1/refunds")


def key_of(call):
    for name, value in call.headers.items():
        if name.lower() == "idempotency-key":
            return value
    return None


def check_made_exactly_the_expected_refunds(sandbox):
    """The ground truth: what the server did, refund by refund."""
    requests = {row.request_id: row for row in read_requests(CSV)}
    wanted = [
        (requests[request_id].charge, requests[request_id].amount, idempotency_key_for(requests[request_id]))
        for request_id, status, _detail in EXPECTED
        if status == "refunded"
    ]
    made = [(refund["charge"], refund["amount"], refund["idempotency_key"]) for refund in sandbox.server.refunds]
    assert made == wanted, "the server made different refunds than the CSV asks for"
    refunded = {charge_id: charge["amount_refunded"] for charge_id, charge in sandbox.server.charges.items()}
    assert refunded == REFUNDED_BY_CHARGE


def check_no_4xx_was_sent_again(sandbox):
    answered = set()
    for call in posts(sandbox):
        key = key_of(call)
        assert key not in answered, "a request the API had already refused was sent again"
        if call.status is not None and 400 <= call.status < 500 and call.status != 429:
            answered.add(key)


def owed_sleep(calls):
    """What a correct client sleeps for exactly this traffic.

    A 429 costs its Retry-After. A 5xx or a timeout costs the backoff for the
    number of failed sends of that request so far, 429s included. Any other
    answer starts the next request.
    """
    total = 0
    failures = 0
    for call in calls:
        if call.status is None or call.status == 429 or call.status >= 500:
            failures += 1
            if call.status == 429:
                total += int(call.response_headers["Retry-After"])
            else:
                total += min(MAX_DELAY, BASE_DELAY * 2 ** (failures - 1))
        else:
            failures = 0
    return total


# ------------------------------------------------------------ the happy path


def test_the_whole_file_without_chaos():
    sandbox = Sandbox()
    report = run(sandbox, read_requests(CSV))
    assert rows(report) == EXPECTED
    check_made_exactly_the_expected_refunds(sandbox)


def test_summary_of_the_whole_file():
    report = run(Sandbox(), read_requests(CSV))
    assert report.summary() == {
        "refunded": 9,
        "rejected": 5,
        "conflict": 0,
        "duplicate": 1,
        "failed": 0,
        "refunded_cents": 39000,
    }


def test_summary_of_an_empty_report():
    assert Report().summary() == {
        "refunded": 0,
        "rejected": 0,
        "conflict": 0,
        "duplicate": 0,
        "failed": 0,
        "refunded_cents": 0,
    }


def test_summary_counts_failed_and_conflict_rows():
    report = Report()
    report.add(RowResult("a", "ch_1", 100, "refunded", "re_1"))
    report.add(RowResult("b", "ch_1", 200, "failed", "503"))
    report.add(RowResult("c", "ch_2", 300, "conflict", "idempotency_conflict"))
    report.add(RowResult("d", "ch_2", 400, "refunded", "re_2"))
    summary = report.summary()
    assert (summary["refunded"], summary["failed"], summary["conflict"], summary["refunded_cents"]) == (2, 1, 1, 500)


# ------------------------------------------------------------ lost answers


def test_a_502_after_the_refund_is_made_refunds_once():
    sandbox = Sandbox()
    sandbox.server.fail_next("commit_then_502")
    report = run(sandbox, [request("rr_1", "ch_1006", 5000)])
    assert rows(report) == [("rr_1", "refunded", "re_0001")]
    assert [refund["amount"] for refund in sandbox.server.refunds] == [5000]


def test_a_timeout_after_the_refund_is_made_refunds_once():
    sandbox = Sandbox()
    sandbox.server.fail_next("commit_then_timeout", times=2)
    report = run(sandbox, [request("rr_1", "ch_1006", 5000)])
    assert rows(report) == [("rr_1", "refunded", "re_0001")]
    assert len(sandbox.server.refunds) == 1
    assert [call.status for call in posts(sandbox)] == [None, None, 200]


def test_a_request_lost_on_the_way_in_is_sent_again():
    sandbox = Sandbox()
    sandbox.server.fail_next("timeout")
    report = run(sandbox, [request("rr_1", "ch_1006", 5000)])
    assert rows(report) == [("rr_1", "refunded", "re_0001")]
    assert len(posts(sandbox)) == 2


def test_every_send_of_a_row_carries_its_key():
    sandbox = Sandbox()
    row = request("rr_1", "ch_1006", 5000)
    sandbox.server.fail_next(503)
    sandbox.server.fail_next("timeout")
    sandbox.server.fail_next("commit_then_502")
    run(sandbox, [row])
    assert [key_of(call) for call in posts(sandbox)] == [idempotency_key_for(row)] * 4
    assert len(sandbox.server.refunds) == 1


def test_a_client_call_without_a_key_still_uses_one_key_for_every_send():
    sandbox = Sandbox()
    sandbox.server.fail_next("commit_then_timeout")
    with no_real_sleep():
        refund = connect(sandbox).create_refund("ch_1006", 5000)
    keys = [key_of(call) for call in posts(sandbox)]
    assert len(keys) == 2 and keys[0] and keys[0] == keys[1]
    assert refund["id"] == "re_0001"
    assert len(sandbox.server.refunds) == 1


# ------------------------------------------------------------ waiting


def test_429_waits_exactly_retry_after():
    sandbox = Sandbox()
    sandbox.server.fail_next(429, retry_after=6)
    run(sandbox, [request("rr_1", "ch_1006", 5000)])
    assert sandbox.clock.naps == [6]
    assert sandbox.server.early_retries == 0


def test_every_failed_send_counts_towards_the_backoff():
    sandbox = Sandbox()
    sandbox.server.fail_next(429, retry_after=2)
    sandbox.server.fail_next("commit_then_timeout")
    sandbox.server.fail_next(503)
    run(sandbox, [request("rr_1", "ch_1006", 5000)])
    assert sandbox.clock.naps == [2, 2, 4]
    # 8 seconds asleep and 10 waiting out the timeout.
    assert sandbox.clock.now() == 18


def test_backoff_follows_the_policy_it_was_given():
    sandbox = Sandbox()
    sandbox.server.fail_next(500, times=4)
    run(sandbox, [request("rr_1", "ch_1006", 5000)], policy=RetryPolicy(max_attempts=6, max_delay=2))
    assert sandbox.clock.naps == [1, 2, 2, 2]


# ------------------------------------------------------------ giving up


def test_a_row_that_keeps_failing_is_reported_and_the_job_goes_on():
    sandbox = Sandbox()
    sandbox.server.fail_next(503, times=50, charge="ch_1001")
    report = run(sandbox, [request("rr_1", "ch_1001", 500), request("rr_2", "ch_1004", 800)])
    assert rows(report) == [("rr_1", "failed", "503"), ("rr_2", "refunded", "re_0001")]
    assert len([call for call in posts(sandbox) if call.body["charge"] == "ch_1001"]) == MAX_ATTEMPTS
    assert sandbox.clock.naps == [1, 2, 4, 8]


def test_a_row_that_keeps_timing_out_is_reported_as_timeout():
    sandbox = Sandbox()
    sandbox.server.fail_next("timeout", times=50)
    report = run(sandbox, [request("rr_1", "ch_1001", 500)])
    assert rows(report) == [("rr_1", "failed", "timeout")]
    assert len(posts(sandbox)) == MAX_ATTEMPTS


def test_gives_up_on_the_policy_max_attempts():
    sandbox = Sandbox()
    sandbox.server.fail_next(500, times=50)
    report = run(sandbox, [request("rr_1", "ch_1001", 500)], policy=RetryPolicy(max_attempts=2))
    assert rows(report) == [("rr_1", "failed", "500")]
    assert len(posts(sandbox)) == 2


def test_create_refund_raises_with_the_last_status():
    sandbox = Sandbox()
    sandbox.server.fail_next(502, times=50)
    with no_real_sleep(), pytest.raises(ApiError) as caught:
        connect(sandbox).create_refund("ch_1001", 500, "refund-x")
    assert caught.value.status == 502


def test_rejections_are_sent_once():
    sandbox = Sandbox()
    report = run(
        sandbox,
        [
            request("rr_1", "ch_1003", 9000),
            request("rr_2", "ch_0000", 100),
            request("rr_3", "ch_1003", -5),
        ],
    )
    assert rows(report) == [
        ("rr_1", "rejected", "amount_too_large"),
        ("rr_2", "rejected", "resource_missing"),
        ("rr_3", "rejected", "parameter_invalid"),
    ]
    assert len(posts(sandbox)) == 3
    assert sandbox.clock.slept == 0


# ------------------------------------------------------------ keys


def test_keys_depend_only_on_the_request():
    first = request("rr_1", "ch_1001", 500)
    assert idempotency_key_for(first) == idempotency_key_for(request("rr_1", "ch_1001", 500))
    assert idempotency_key_for(first) != idempotency_key_for(request("rr_2", "ch_1001", 500))
    key = idempotency_key_for(first)
    assert isinstance(key, str) and 1 <= len(key) <= 255


def test_rows_asking_for_the_same_thing_are_still_two_refunds():
    sandbox = Sandbox()
    report = run(sandbox, [request("rr_1", "ch_1006", 5000), request("rr_2", "ch_1006", 5000)])
    assert rows(report) == [("rr_1", "refunded", "re_0001"), ("rr_2", "refunded", "re_0002")]
    assert sandbox.server.charges["ch_1006"]["amount_refunded"] == 10000


def test_every_refund_request_carries_the_rows_key():
    sandbox = Sandbox()
    requests = read_requests(CSV)
    run(sandbox, requests)
    wanted = {idempotency_key_for(row) for row in requests}
    assert {key_of(call) for call in posts(sandbox)} == wanted


def test_duplicate_rows_are_reported_and_not_sent():
    sandbox = Sandbox()
    requests = [
        request("rr_1", "ch_1006", 1000),
        request("rr_1", "ch_1006", 1000),
        request("rr_2", "ch_1006", 2000),
        request("rr_1", "ch_1006", 3000),
    ]
    report = run(sandbox, requests)
    assert rows(report) == [
        ("rr_1", "refunded", "re_0001"),
        ("rr_1", "duplicate", ""),
        ("rr_2", "refunded", "re_0002"),
        ("rr_1", "duplicate", ""),
    ]
    assert len(posts(sandbox)) == 2


# ------------------------------------------------------------ reruns


def test_running_the_same_file_twice_refunds_nothing_new():
    sandbox = Sandbox()
    run(sandbox, read_requests(CSV))
    again = run(sandbox, read_requests(CSV))
    assert rows(again) == EXPECTED
    check_made_exactly_the_expected_refunds(sandbox)


def test_a_new_row_on_top_does_not_change_the_other_rows_keys():
    sandbox = Sandbox(charges=dict(DEFAULT_CHARGES, ch_2001=900))
    run(sandbox, read_requests(CSV))
    again = run(sandbox, [request("rr_4999", "ch_2001", 900)] + read_requests(CSV))
    assert rows(again) == [("rr_4999", "refunded", "re_0010")] + EXPECTED
    assert len(sandbox.server.refunds) == 10


def test_a_row_changed_after_it_was_refunded_is_a_conflict():
    sandbox = Sandbox()
    run(sandbox, read_requests(CSV))
    corrected = CSV.replace("rr_5006,ch_1004,8000", "rr_5006,ch_1004,6000")
    again = run(sandbox, read_requests(corrected))
    expected = [
        ("rr_5006", "conflict", "idempotency_conflict") if row[0] == "rr_5006" else row for row in EXPECTED
    ]
    assert rows(again) == expected
    check_made_exactly_the_expected_refunds(sandbox)
    conflicts = [call for call in posts(sandbox) if call.status == 409]
    assert len(conflicts) == 1, "a 409 was sent again"


def rerun_after_crash(seed, chaos, crash_at):
    sandbox = Sandbox(seed=seed, chaos=chaos)
    sandbox.transport.crash_after(crash_at)
    with pytest.raises(SimulatedCrash):
        run(sandbox, read_requests(CSV))
    # A new process: nothing of the first run survives but the API's state.
    report = run(sandbox, read_requests(CSV))
    assert rows(report) == EXPECTED, "rerun after a crash at request %d" % crash_at
    check_made_exactly_the_expected_refunds(sandbox)


def test_rerun_after_a_crash_settles_every_row_once():
    for crash_at in (1, 2, 5, 8, 11, 13):
        rerun_after_crash(seed=0, chaos=0.0, crash_at=crash_at)


def test_rerun_after_a_crash_under_chaos():
    for crash_at in (3, 7, 12, 18):
        rerun_after_crash(seed=31, chaos=0.4, crash_at=crash_at)


# ------------------------------------------------------------ chaos


def check_chaos(seed):
    sandbox = Sandbox(seed=seed, chaos=0.5)
    report = run(sandbox, read_requests(CSV))
    assert rows(report) == EXPECTED
    check_made_exactly_the_expected_refunds(sandbox)
    check_no_4xx_was_sent_again(sandbox)
    assert sandbox.server.early_retries == 0, "sent again before Retry-After had passed"
    assert sandbox.clock.slept == owed_sleep(posts(sandbox))
    # A seed where no answer got lost after a refund would prove nothing.
    assert sandbox.server.lost_after_commit > 0


def test_chaos_seed_1():
    check_chaos(1)


def test_chaos_seed_8():
    check_chaos(8)


def test_chaos_seed_23():
    check_chaos(23)


def test_chaos_seed_64():
    check_chaos(64)


def test_chaos_seed_2026():
    check_chaos(2026)
