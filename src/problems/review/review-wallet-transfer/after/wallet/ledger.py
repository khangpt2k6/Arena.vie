"""The ledger: account balances and the rules for moving money."""

from dataclasses import dataclass

from wallet import db

# Instant transfers land in seconds and cost 1.5%. Standard ones are free.
INSTANT_FEE_RATE = 0.015

SELECT_BALANCE = "SELECT balance_cents FROM accounts WHERE id = %s"
SET_BALANCE = "UPDATE accounts SET balance_cents = %s WHERE id = %s"


class InsufficientFunds(Exception):
    pass


@dataclass
class Account:
    id: str
    owner_id: str
    balance_cents: int


@dataclass
class TransferResult:
    transfer_id: str
    fee_cents: int
    sender_balance_cents: int
    recipient_balance_cents: int


def get_account(account_id):
    row = db.fetch_one(
        "SELECT id, owner_id, balance_cents FROM accounts WHERE id = %s",
        (account_id,),
    )
    return Account(**row) if row else None


def deposit(account_id, amount_cents):
    with db.transaction() as tx:
        tx.execute(
            "UPDATE accounts SET balance_cents = balance_cents + %s WHERE id = %s",
            (amount_cents, account_id),
        )
        tx.execute(
            "INSERT INTO entries (account_id, amount_cents, kind) VALUES (%s, %s, 'deposit')",
            (account_id, amount_cents),
        )


def transfer(from_id, to_id, amount_cents, instant=False):
    """Move money between two accounts. All or nothing: one transaction."""
    fee_cents = amount_cents * INSTANT_FEE_RATE if instant else 0

    with db.transaction() as tx:
        sender = tx.fetch_one(SELECT_BALANCE, (from_id,))
        recipient = tx.fetch_one(SELECT_BALANCE, (to_id,))
        if sender["balance_cents"] < amount_cents + fee_cents:
            raise InsufficientFunds()

        sender_balance = sender["balance_cents"] - amount_cents - fee_cents
        recipient_balance = recipient["balance_cents"] + amount_cents
        tx.execute(SET_BALANCE, (sender_balance, from_id))
        tx.execute(SET_BALANCE, (recipient_balance, to_id))

        transfer_id = tx.insert(
            "INSERT INTO transfers (from_id, to_id, amount_cents, fee_cents) "
            "VALUES (%s, %s, %s, %s)",
            (from_id, to_id, amount_cents, fee_cents),
        )

    return TransferResult(transfer_id, fee_cents, sender_balance, recipient_balance)
