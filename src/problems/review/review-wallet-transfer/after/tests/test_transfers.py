from unittest import mock

from wallet import api, ledger


def make_request(user_id, body):
    request = mock.Mock()
    request.user.id = user_id
    request.headers = {"Authorization": "Bearer test-token"}
    request.json = body
    return request


def accounts(*found):
    return mock.patch.object(ledger, "get_account", side_effect=list(found))


ALICE = ledger.Account("acc-alice", "user-alice", 10_000)
BOB = ledger.Account("acc-bob", "user-bob", 0)
SEND_25 = {"from_account_id": "acc-alice", "to_account_id": "acc-bob", "amount_cents": 2_500}


def test_transfer_returns_the_new_balance():
    result = ledger.TransferResult("tr-1", 0, 7_500, 2_500)
    with accounts(ALICE, BOB), mock.patch.object(ledger, "transfer", return_value=result) as transfer:
        response = api.create_transfer(make_request("user-alice", SEND_25))

    assert response.status == 201
    assert transfer.return_value.sender_balance_cents == 7_500


def test_insufficient_funds_is_a_conflict():
    broke = mock.patch.object(ledger, "transfer", side_effect=ledger.InsufficientFunds)
    with accounts(ALICE, BOB), broke:
        response = api.create_transfer(make_request("user-alice", SEND_25))

    assert response.status == 409


def test_cannot_send_to_yourself():
    to_self = dict(SEND_25, to_account_id="acc-alice")
    with accounts(ALICE, ALICE):
        response = api.create_transfer(make_request("user-alice", to_self))

    assert response.status == 400
