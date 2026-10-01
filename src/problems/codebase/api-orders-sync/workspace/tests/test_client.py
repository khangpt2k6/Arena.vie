import pytest

from shopsync.client import OrdersClient
from shopsync.errors import ApiError
from vendor import Sandbox


def connect(sandbox):
    return OrdersClient(sandbox.transport, sandbox.client_id, sandbox.client_secret)


def test_get_order():
    sandbox = Sandbox(seed=1, orders=5)
    assert connect(sandbox).get_order("ord_0003")["id"] == "ord_0003"


def test_missing_order_is_an_error_and_is_not_retried():
    sandbox = Sandbox(seed=1, orders=5)
    with pytest.raises(ApiError) as caught:
        connect(sandbox).get_order("ord_0042")
    assert (caught.value.status, caught.value.code) == (404, "resource_missing")
    assert len(sandbox.calls("GET")) == 1


def test_list_orders_reads_every_page():
    sandbox = Sandbox(seed=2, orders=250)
    orders = connect(sandbox).list_orders(since=0)
    assert [order["id"] for order in orders] == [order["id"] for order in sandbox.server.orders]
    # 250 orders at 100 a page is 3 pages, and each one is asked for once.
    assert len(sandbox.calls("GET", "/v1/orders")) == 3


def test_429_waits_exactly_retry_after():
    sandbox = Sandbox(seed=3, orders=5)
    sandbox.server.fail_next(429, retry_after=7)
    orders = connect(sandbox).list_orders(since=0)
    assert len(orders) == 5
    assert [call.status for call in sandbox.calls("GET", "/v1/orders")] == [429, 200]
    assert sandbox.clock.slept == 7
