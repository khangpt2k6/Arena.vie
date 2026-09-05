CASHBACK_DELAY = 86400
CASHBACK_PERCENT = 2


class Payment:
    """One outgoing payment plus the cashback it owes back later."""

    def __init__(self, payment_id: str, ordinal: int, account, amount: int, due_at: int):
        self.id = payment_id
        self.ordinal = ordinal
        self.account = account
        self.amount = amount
        self.cashback = amount * CASHBACK_PERCENT // 100
        self.due_at = due_at
        self.applied = False


class Account:
    """Balance, outgoing total and the balance history behind get_balance."""

    def __init__(self, account_id: str, created_at: int):
        self.id = account_id
        self.created_at = created_at
        self.balance = 0
        self.outgoing = 0
        self.merged_at = None
        self.history = [(created_at, 0)]

    def record(self, timestamp: int) -> None:
        if self.history[-1][0] == timestamp:
            self.history[-1] = (timestamp, self.balance)
        else:
            self.history.append((timestamp, self.balance))

    def credit(self, timestamp: int, amount: int) -> int:
        self.balance += amount
        self.record(timestamp)
        return self.balance

    def debit(self, timestamp: int, amount: int) -> int:
        self.balance -= amount
        self.outgoing += amount
        self.record(timestamp)
        return self.balance

    def balance_at(self, time_at: int):
        if time_at < self.created_at:
            return None
        if self.merged_at is not None and time_at >= self.merged_at:
            return None
        result = None
        for moment, balance in self.history:
            if moment > time_at:
                break
            result = balance
        return result


class Bank:
    """Every entry point advances time first, then does its own work."""

    def __init__(self) -> None:
        self._live = {}
        self._known = {}
        self._payments = {}
        self._pending = []
        self._payment_count = 0

    def _advance(self, timestamp: int) -> None:
        """Apply every cashback that has come due, oldest first."""
        due = [p for p in self._pending if p.due_at <= timestamp]
        due.sort(key=lambda payment: (payment.due_at, payment.ordinal))
        for payment in due:
            payment.account.credit(payment.due_at, payment.cashback)
            payment.applied = True
            self._pending.remove(payment)

    def create_account(self, timestamp: int, account_id: str) -> bool:
        self._advance(timestamp)
        # A merged away id stays taken, so its history can never be overwritten.
        if account_id in self._known:
            return False
        account = Account(account_id, timestamp)
        self._live[account_id] = account
        self._known[account_id] = account
        return True

    def deposit(self, timestamp: int, account_id: str, amount: int):
        self._advance(timestamp)
        account = self._live.get(account_id)
        if account is None:
            return None
        return account.credit(timestamp, amount)

    def transfer(self, timestamp: int, source_id: str, target_id: str, amount: int):
        self._advance(timestamp)
        source = self._live.get(source_id)
        target = self._live.get(target_id)
        if source is None or target is None or source_id == target_id:
            return None
        if source.balance < amount:
            return None
        balance = source.debit(timestamp, amount)
        target.credit(timestamp, amount)
        return balance

    def top_spenders(self, timestamp: int, n: int) -> list:
        self._advance(timestamp)
        ranked = sorted(
            self._live.values(), key=lambda account: (-account.outgoing, account.id)
        )
        return ['%s(%d)' % (account.id, account.outgoing) for account in ranked[:n]]

    def pay(self, timestamp: int, account_id: str, amount: int):
        self._advance(timestamp)
        account = self._live.get(account_id)
        if account is None or account.balance < amount:
            return None
        account.debit(timestamp, amount)
        self._payment_count += 1
        payment = Payment(
            'payment%d' % self._payment_count,
            self._payment_count,
            account,
            amount,
            timestamp + CASHBACK_DELAY,
        )
        self._payments[payment.id] = payment
        self._pending.append(payment)
        return payment.id

    def get_payment_status(self, timestamp: int, account_id: str, payment: str):
        self._advance(timestamp)
        account = self._live.get(account_id)
        if account is None:
            return None
        record = self._payments.get(payment)
        if record is None or record.account is not account:
            return None
        return 'CASHBACK_RECEIVED' if record.applied else 'IN_PROGRESS'

    def merge_accounts(self, timestamp: int, account_id_1: str, account_id_2: str) -> bool:
        self._advance(timestamp)
        target = self._live.get(account_id_1)
        source = self._live.get(account_id_2)
        if target is None or source is None or account_id_1 == account_id_2:
            return False
        target.balance += source.balance
        target.outgoing += source.outgoing
        target.record(timestamp)
        for payment in self._payments.values():
            if payment.account is source:
                payment.account = target
        source.merged_at = timestamp
        del self._live[account_id_2]
        return True

    def get_balance(self, timestamp: int, account_id: str, time_at: int):
        self._advance(timestamp)
        account = self._known.get(account_id)
        if account is None:
            return None
        return account.balance_at(time_at)
