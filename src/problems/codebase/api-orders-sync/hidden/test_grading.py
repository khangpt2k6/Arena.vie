import contextlib
import math
import os
import sys
import time
from collections import Counter

# The judge ships its own untouched copy of vendor/ next to this file. Put it
# first on the path and forget any copy already imported, along with any of
# the solver's modules that may have bound names from it, so an edited
# vendor/ in the workspace cannot change what these tests see.
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
for _name in [name for name in sys.modules if name.split(".")[0] in ("vendor", "shopsync")]:
    del sys.modules[_name]

from vendor import Sandbox  # noqa: E402

import pytest  # noqa: E402

from shopsync.client import OrdersClient  # noqa: E402
from shopsync.errors import ApiError, AuthError  # noqa: E402
from shopsync.retry import RetryPolicy  # noqa: E402
from shopsync.store import OrderStore  # noqa: E402
from shopsync.sync import sync_orders  # noqa: E402

# The README's default policy, written out here so a changed default in
# shopsync/retry.py does not move what is expected.
MAX_ATTEMPTS = 5
BASE_DELAY = 1
MAX_DELAY = 8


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


def connect(sandbox, policy=None, secret=None):
    return OrdersClient(
        sandbox.transport,
        sandbox.client_id,
        secret or sandbox.client_secret,
        policy=policy,
    )


def ids(orders):
    return [order["id"] for order in orders]


def authorization(call):
    """The Authorization header a call carried. HTTP header names ignore case."""
    for name, value in call.headers.items():
        if name.lower() == "authorization":
            return value
    return None


def owed_sleep(calls):
    """What a correct client sleeps for exactly this traffic.

    A 429 costs its Retry-After. A 5xx costs the backoff for the number of
    failed sends of that request so far, 429s included. A 401 costs nothing
    and does not count as a failed send. A 2xx starts the next request.
    """
    total = 0
    failures = 0
    for call in calls:
        if call.path == "/oauth/token" or call.status == 401:
            continue
        if call.status == 429 or call.status >= 500:
            failures += 1
            if call.status == 429:
                total += int(call.response_headers["Retry-After"])
            else:
                total += min(MAX_DELAY, BASE_DELAY * 2 ** (failures - 1))
        else:
            failures = 0
    return total


# ------------------------------------------------------------ basics


def test_get_order_sends_the_bearer_token():
    sandbox = Sandbox(seed=1, orders=5)
    with no_real_sleep():
        order = connect(sandbox).get_order("ord_0004")
    assert order == sandbox.server.orders[3]
    assert authorization(sandbox.calls("GET")[-1]) == "Bearer tok_0001"


def test_token_is_fetched_once_and_reused():
    sandbox = Sandbox(seed=1, orders=5)
    client = connect(sandbox)
    with no_real_sleep():
        for order_id in ("ord_0001", "ord_0002", "ord_0003"):
            client.get_order(order_id)
    assert len(sandbox.calls("POST", "/oauth/token")) == 1


def test_missing_order_raises_404_without_retrying():
    sandbox = Sandbox(seed=1, orders=5)
    with no_real_sleep(), pytest.raises(ApiError) as caught:
        connect(sandbox).get_order("ord_0099")
    assert (caught.value.status, caught.value.code) == (404, "resource_missing")
    assert len(sandbox.calls("GET")) == 1
    assert sandbox.clock.slept == 0


def test_bad_request_raises_400_without_retrying():
    sandbox = Sandbox(seed=1, orders=5)
    with no_real_sleep(), pytest.raises(ApiError) as caught:
        connect(sandbox).request("GET", "/v1/orders", params={"limit": 500})
    assert (caught.value.status, caught.value.code) == (400, "parameter_invalid")
    assert len(sandbox.calls("GET")) == 1
    assert sandbox.clock.slept == 0


def test_any_other_4xx_is_not_retried():
    sandbox = Sandbox(seed=1, orders=5)
    sandbox.server.fail_next(409)
    with no_real_sleep(), pytest.raises(ApiError) as caught:
        connect(sandbox).get_order("ord_0001")
    assert caught.value.status == 409
    assert len(sandbox.calls("GET")) == 1


# ------------------------------------------------------------ pagination


def test_every_page_is_read_once_with_the_largest_limit():
    sandbox = Sandbox(seed=2, orders=250)
    with no_real_sleep():
        orders = connect(sandbox).list_orders(since=0)
    assert ids(orders) == ids(sandbox.server.orders)
    pages = sandbox.calls("GET", "/v1/orders")
    assert [call.params.get("starting_after") for call in pages] == [None, "ord_0100", "ord_0200"]
    assert {call.params.get("limit") for call in pages} == {"100"}


def test_since_is_filtered_by_the_api():
    sandbox = Sandbox(seed=5, orders=250)
    since = sandbox.server.orders[200]["created"]
    with no_real_sleep():
        orders = connect(sandbox).list_orders(since)
    assert ids(orders) == ids(sandbox.server.orders[200:])
    pages = sandbox.calls("GET", "/v1/orders")
    assert len(pages) == 1
    assert pages[0].params.get("created[gte]") == str(since)


def test_no_matching_orders_is_one_request():
    sandbox = Sandbox(seed=5, orders=20)
    since = sandbox.server.orders[-1]["created"] + 1
    with no_real_sleep():
        assert connect(sandbox).list_orders(since) == []
    assert len(sandbox.calls("GET", "/v1/orders")) == 1


def test_an_exact_multiple_of_the_page_size_stops_on_has_more():
    sandbox = Sandbox(seed=6, orders=200)
    with no_real_sleep():
        orders = connect(sandbox).list_orders(since=0)
    assert len(orders) == 200
    assert len(sandbox.calls("GET", "/v1/orders")) == 2


def test_a_failed_page_is_asked_for_again_not_skipped():
    sandbox = Sandbox(seed=2, orders=250)
    sandbox.server.fail_next(503, times=2, path="/v1/orders")
    with no_real_sleep():
        orders = connect(sandbox).list_orders(since=0)
    assert ids(orders) == ids(sandbox.server.orders)
    pages = sandbox.calls("GET", "/v1/orders")
    assert [(call.status, call.params.get("starting_after")) for call in pages] == [
        (503, None),
        (503, None),
        (200, None),
        (200, "ord_0100"),
        (200, "ord_0200"),
    ]


# ------------------------------------------------------------ retries


def test_429_waits_exactly_retry_after():
    sandbox = Sandbox(seed=3, orders=5)
    sandbox.server.fail_next(429, retry_after=4)
    with no_real_sleep():
        assert connect(sandbox).get_order("ord_0002")["id"] == "ord_0002"
    assert sandbox.clock.naps == [4]
    assert sandbox.server.early_retries == 0


def test_5xx_backs_off_exponentially():
    sandbox = Sandbox(seed=3, orders=5)
    sandbox.server.fail_next(503, times=3)
    with no_real_sleep():
        connect(sandbox).get_order("ord_0002")
    assert [call.status for call in sandbox.calls("GET")] == [503, 503, 503, 200]
    assert sandbox.clock.naps == [1, 2, 4]


def test_502_without_a_json_body_is_retried():
    sandbox = Sandbox(seed=3, orders=5)
    sandbox.server.fail_next(502)
    with no_real_sleep():
        assert connect(sandbox).get_order("ord_0005")["id"] == "ord_0005"
    assert sandbox.clock.naps == [1]


def test_429s_count_towards_the_backoff():
    sandbox = Sandbox(seed=3, orders=5)
    sandbox.server.fail_next(429, retry_after=3)
    sandbox.server.fail_next(500)
    with no_real_sleep():
        connect(sandbox).get_order("ord_0001")
    # The 500 is the second failed send, so it waits 2, not 1.
    assert sandbox.clock.naps == [3, 2]


def test_backoff_follows_the_policy_it_was_given():
    sandbox = Sandbox(seed=3, orders=5)
    sandbox.server.fail_next(503, times=5)
    policy = RetryPolicy(max_attempts=7, base_delay=1, max_delay=3)
    with no_real_sleep():
        connect(sandbox, policy=policy).get_order("ord_0001")
    assert sandbox.clock.naps == [1, 2, 3, 3, 3]


def test_gives_up_after_max_attempts():
    sandbox = Sandbox(seed=3, orders=5)
    sandbox.server.fail_next(503, times=20)
    with no_real_sleep(), pytest.raises(ApiError) as caught:
        connect(sandbox).get_order("ord_0001")
    assert caught.value.status == 503
    assert len(sandbox.calls("GET")) == MAX_ATTEMPTS
    # No wait after the last failure: there is nothing left to wait for.
    assert sandbox.clock.naps == [1, 2, 4, 8]


def test_gives_up_on_the_policy_max_attempts():
    sandbox = Sandbox(seed=3, orders=5)
    sandbox.server.fail_next(500, times=20)
    with no_real_sleep(), pytest.raises(ApiError):
        connect(sandbox, policy=RetryPolicy(max_attempts=2)).get_order("ord_0001")
    assert len(sandbox.calls("GET")) == 2
    assert sandbox.clock.naps == [1]


# ------------------------------------------------------------ tokens


def test_expired_token_is_refreshed_and_the_request_sent_again():
    sandbox = Sandbox(seed=4, orders=5, token_ttl=20)
    client = connect(sandbox)
    with no_real_sleep():
        client.get_order("ord_0001")
        sandbox.transport.sleep(25)
        assert client.get_order("ord_0002")["id"] == "ord_0002"
    traffic = [(call.method, call.path, call.status) for call in sandbox.transport.calls]
    assert traffic == [
        ("POST", "/oauth/token", 200),
        ("GET", "/v1/orders/ord_0001", 200),
        ("GET", "/v1/orders/ord_0002", 401),
        ("POST", "/oauth/token", 200),
        ("GET", "/v1/orders/ord_0002", 200),
    ]
    assert authorization(sandbox.transport.calls[-1]) == "Bearer tok_0002"


def test_a_fresh_token_refused_is_an_auth_error():
    sandbox = Sandbox(seed=4, orders=5, token_ttl=0)
    with no_real_sleep(), pytest.raises(AuthError) as caught:
        connect(sandbox).get_order("ord_0001")
    assert caught.value.status == 401
    assert len(sandbox.calls("POST", "/oauth/token")) == 2
    assert len(sandbox.calls("GET")) == 2


def test_a_revoked_token_is_not_refreshed():
    sandbox = Sandbox(seed=4, orders=5)
    client = connect(sandbox)
    with no_real_sleep():
        client.get_order("ord_0001")
        sandbox.server.revoke_tokens()
        with pytest.raises(AuthError) as caught:
            client.get_order("ord_0002")
    assert caught.value.code == "invalid_token"
    assert len(sandbox.calls("POST", "/oauth/token")) == 1


def test_wrong_credentials_are_an_auth_error():
    sandbox = Sandbox(seed=4, orders=5)
    with no_real_sleep(), pytest.raises(AuthError) as caught:
        connect(sandbox, secret="cs_test_wrong").get_order("ord_0001")
    assert (caught.value.status, caught.value.code) == (401, "invalid_client")
    assert len(sandbox.transport.calls) == 1


# ------------------------------------------------------------ chaos


def check_chaos(seed):
    sandbox = Sandbox(seed=seed, orders=2500, chaos=0.45, token_ttl=20)
    since = sandbox.server.orders[37]["created"]
    with no_real_sleep():
        orders = connect(sandbox).list_orders(since)
    expected = sandbox.server.orders_since(since)
    assert ids(orders) == ids(expected)

    calls = sandbox.transport.calls
    pages = [call for call in calls if call.path == "/v1/orders" and call.status == 200]
    cursors = [call.params.get("starting_after") for call in pages]
    assert len(set(cursors)) == len(cursors), "a page that already came back was fetched again"
    assert len(pages) == math.ceil(len(expected) / 100)

    refused = [call.status for call in calls if 400 <= call.status < 500 and call.status not in (401, 429)]
    assert refused == [], "the client sent requests the API refused"
    assert sandbox.server.early_retries == 0, "sent again before Retry-After had passed"

    expired = sum(1 for call in calls if call.status == 401 and call.code == "token_expired")
    assert len(sandbox.calls("POST", "/oauth/token")) == 1 + expired
    assert sandbox.clock.slept == owed_sleep(calls)

    # A seed that happens not to hit every kind of failure would prove nothing.
    statuses = Counter(call.status for call in calls)
    assert statuses[429] and statuses[401] and any(status >= 500 for status in statuses)


def test_chaos_seed_3():
    check_chaos(3)


def test_chaos_seed_11():
    check_chaos(11)


def test_chaos_seed_42():
    check_chaos(42)


def test_chaos_seed_77():
    check_chaos(77)


def test_chaos_seed_2026():
    check_chaos(2026)


# ------------------------------------------------------------ sync


def test_sync_counts_new_changed_and_unchanged_orders():
    sandbox = Sandbox(seed=8, orders=60)
    client = connect(sandbox)
    store = OrderStore()
    since = sandbox.server.orders[20]["created"]
    with no_real_sleep():
        first = sync_orders(client, store, since)
        sandbox.server.update_order("ord_0030", status="refunded")
        sandbox.server.update_order("ord_0045", amount=1)
        second = sync_orders(client, store, since)
    assert (first.inserted, first.updated, first.unchanged) == (40, 0, 0)
    assert (second.inserted, second.updated, second.unchanged) == (0, 2, 38)
    assert store.get("ord_0030")["status"] == "refunded"


def test_sync_next_since_is_the_newest_created():
    sandbox = Sandbox(seed=8, orders=60)
    store = OrderStore()
    with no_real_sleep():
        result = sync_orders(connect(sandbox), store, 0)
    assert result.next_since == sandbox.server.orders[-1]["created"]


def test_sync_with_nothing_new_keeps_since():
    sandbox = Sandbox(seed=8, orders=10)
    since = sandbox.server.orders[-1]["created"] + 100
    with no_real_sleep():
        result = sync_orders(connect(sandbox), OrderStore(), since)
    assert (result.inserted, result.updated, result.unchanged, result.next_since) == (0, 0, 0, since)


def test_sync_survives_chaos():
    sandbox = Sandbox(seed=19, orders=700, chaos=0.4, token_ttl=20)
    store = OrderStore()
    since = sandbox.server.orders[100]["created"]
    with no_real_sleep():
        result = sync_orders(connect(sandbox), store, since)
    assert result.inserted == 600
    assert store.ids() == ids(sandbox.server.orders[100:])
    assert sandbox.server.early_retries == 0
