"""HTTP handlers for the wallet service."""

import logging

from wallet import ledger
from wallet.http import error, json_response, route

log = logging.getLogger(__name__)


@route("GET", "/accounts/<account_id>/balance")
def get_balance(request, account_id):
    account = ledger.get_account(account_id)
    if account is None or account.owner_id != request.user.id:
        # One answer for "missing" and "not yours", so ids cannot be probed.
        return error(404, "account not found")
    return json_response({"balance_cents": account.balance_cents})


@route("POST", "/accounts/<account_id>/deposits")
def deposit(request, account_id):
    account = ledger.get_account(account_id)
    if account is None or account.owner_id != request.user.id:
        return error(404, "account not found")

    amount_cents = int(request.json["amount_cents"])
    if amount_cents <= 0:
        return error(400, "amount must be positive")

    ledger.deposit(account.id, amount_cents)
    log.info("deposit of %d cents into %s", amount_cents, account.id)
    return json_response({"ok": True}, status=201)


@route("POST", "/transfers")
def create_transfer(request):
    log.info("POST /transfers headers=%s body=%s", dict(request.headers), request.json)
    body = request.json
    instant = body.get("instant") is True

    sender = ledger.get_account(body["from_account_id"])
    recipient = ledger.get_account(body["to_account_id"])
    if sender is None or recipient is None:
        return error(404, "account not found")
    if sender.id == recipient.id:
        return error(400, "cannot send money to the same account")

    amount_cents = int(body["amount_cents"])

    try:
        result = ledger.transfer(sender.id, recipient.id, amount_cents, instant=instant)
    except ledger.InsufficientFunds:
        return error(409, "insufficient funds")

    return json_response(
        {
            "transfer_id": result.transfer_id,
            "fee_cents": result.fee_cents,
            "balance_cents": result.sender_balance_cents,
            "recipient_balance_cents": result.recipient_balance_cents,
        },
        status=201,
    )
