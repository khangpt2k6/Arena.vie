"""The ledger: account balances and the rules for moving money."""

from dataclasses import dataclass

from wallet import db


class InsufficientFunds(Exception):
    pass


@dataclass
class Account:
    id: str
    owner_id: str
    balance_cents: int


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
