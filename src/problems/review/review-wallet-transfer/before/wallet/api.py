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
