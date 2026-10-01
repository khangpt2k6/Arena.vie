import json
from dataclasses import dataclass
from decimal import Decimal

DIGITS = frozenset('0123456789')
UNCATEGORIZED = 'uncategorized'


def to_cents(value):
    """Exact integer cents for an amount, or None when it is malformed.

    load parses with parse_float=Decimal, so a JSON number arrives as an int
    or as a Decimal holding exactly the digits that were written. A string is
    checked against the plain decimal shape and then goes the same way. No
    float is ever involved.
    """
    if isinstance(value, str):
        whole, dot, fraction = value.removeprefix('-').partition('.')
        if not is_digits(whole) or (dot and not is_digits(fraction)):
            return None
        value = Decimal(value)
    # bool is a subclass of int, and true is not an amount.
    if isinstance(value, bool) or not isinstance(value, (int, Decimal)):
        return None
    cents = value * 100
    if cents != int(cents):
        return None       # a fraction of a cent, like 12.345
    return int(cents)


def is_digits(text):
    return text != '' and all(ch in DIGITS for ch in text)


def is_date(value):
    """YYYY-MM-DD by shape: digits where the digits go, hyphens between."""
    if not isinstance(value, str) or len(value) != 10:
        return False
    return value[4] == '-' and value[7] == '-' and is_digits(value[:4] + value[5:7] + value[8:])


@dataclass(frozen=True)
class Transaction:
    """One well-formed transaction record, its amount in integer cents."""

    transaction_id: str
    account_id: str
    cents: int
    date: str
    pending: bool
    category: str
    replaces: str | None


class Account:
    """An opening balance, a running total of posted cents, and what is pending."""

    def __init__(self, opening):
        self._opening = opening
        self._posted = 0
        self._pending = {}    # pending transaction id -> cents

    def post(self, cents):
        self._posted += cents

    def hold(self, transaction_id, cents):
        self._pending[transaction_id] = cents

    def release(self, transaction_id):
        self._pending.pop(transaction_id, None)

    def balance(self):
        return self._opening - self._posted

    def available(self):
        return self.balance() - sum(self._pending.values())


class TransactionFeed:
    """Accounts by id, every transaction id ever seen, and spending by month.

    A record is validated in full before anything is recorded, so a malformed
    one leaves no trace and the same id can still arrive, well-formed, later.
    """

    def __init__(self):
        self._accounts = {}
        self._seen = set()        # ids recorded, plus ids a posted one replaced
        self._spending = {}       # 'YYYY-MM' -> {category: cents}

    def load(self, payload):
        try:
            document = json.loads(payload, parse_float=Decimal)
        except ValueError:
            return 0
        if not isinstance(document, dict):
            return 0
        for record in self._records(document, 'accounts'):
            self._add_account(record)
        recorded = 0
        for record in self._records(document, 'transactions'):
            transaction = self._read(record)
            if transaction is not None and transaction.transaction_id not in self._seen:
                self._record(transaction)
                recorded += 1
        return recorded

    def balance(self, account_id):
        account = self._accounts.get(account_id)
        return None if account is None else account.balance()

    def available(self, account_id):
        account = self._accounts.get(account_id)
        return None if account is None else account.available()

    def spending(self, month):
        return dict(self._spending.get(month, {}))

    @staticmethod
    def _records(document, key):
        records = document.get(key)
        return records if isinstance(records, list) else []

    def _add_account(self, record):
        if not isinstance(record, dict):
            return
        account_id = record.get('account_id')
        balances = record.get('balances')
        if not isinstance(account_id, str) or not account_id or account_id in self._accounts:
            return
        if not isinstance(balances, dict):
            return
        opening = to_cents(balances.get('opening'))
        if opening is not None:
            self._accounts[account_id] = Account(opening)

    def _read(self, record):
        """A Transaction for a well-formed record, or None."""
        if not isinstance(record, dict):
            return None
        transaction_id = record.get('transaction_id')
        account_id = record.get('account_id')
        cents = to_cents(record.get('amount'))
        pending = record.get('pending')
        if not isinstance(transaction_id, str) or not transaction_id:
            return None
        if not isinstance(account_id, str) or account_id not in self._accounts:
            return None
        if cents is None or not is_date(record.get('date')) or not isinstance(pending, bool):
            return None
        labels = record.get('category')
        category = UNCATEGORIZED
        if isinstance(labels, list) and labels and isinstance(labels[0], str) and labels[0]:
            category = labels[0]
        replaces = record.get('pending_transaction_id')
        if pending or not isinstance(replaces, str) or not replaces:
            replaces = None
        return Transaction(transaction_id, account_id, cents, record['date'], pending, category, replaces)

    def _record(self, transaction):
        self._seen.add(transaction.transaction_id)
        account = self._accounts[transaction.account_id]
        if transaction.pending:
            account.hold(transaction.transaction_id, transaction.cents)
            return
        if transaction.replaces is not None:
            # The pending one is gone for good: a late copy of it is a duplicate.
            self._seen.add(transaction.replaces)
            account.release(transaction.replaces)
        account.post(transaction.cents)
        totals = self._spending.setdefault(transaction.date[:7], {})
        totals[transaction.category] = totals.get(transaction.category, 0) + transaction.cents
