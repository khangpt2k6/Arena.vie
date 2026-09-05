def spread(amount: int, raw: list) -> list:
    """Hand the leftover cents out one at a time, front to back."""
    leftover = amount - sum(raw)
    return [value + (1 if index < leftover else 0) for index, value in enumerate(raw)]


class SplitStrategy:
    def shares(self, amount: int, participants: list) -> list:
        raise NotImplementedError


class EqualSplit(SplitStrategy):
    def shares(self, amount: int, participants: list) -> list:
        count = len(participants)
        return spread(amount, [amount // count] * count)


class ExactSplit(SplitStrategy):
    def __init__(self, values: list) -> None:
        self.values = [int(value) for value in values]

    def shares(self, amount: int, participants: list) -> list:
        if len(self.values) != len(participants):
            raise ValueError('wrong number of values')
        return list(self.values)


class PercentSplit(SplitStrategy):
    def __init__(self, percentages: list) -> None:
        self.percentages = [int(value) for value in percentages]
        if sum(self.percentages) != 100:
            raise ValueError('percentages must add up to 100')

    def shares(self, amount: int, participants: list) -> list:
        if len(self.percentages) != len(participants):
            raise ValueError('wrong number of values')
        return spread(amount, [amount * pct // 100 for pct in self.percentages])


class ExpenseSharing:
    """Owns the ledger. It never computes a share itself."""

    def __init__(self) -> None:
        self._users = []
        self._owes = {}

    def add_user(self, user_id: str) -> None:
        if user_id in self._owes:
            raise ValueError('duplicate user: ' + user_id)
        self._users.append(user_id)
        self._owes[user_id] = {}

    def _require(self, user_id: str) -> None:
        if user_id not in self._owes:
            raise ValueError('unknown user: ' + user_id)

    def _transfer(self, debtor: str, creditor: str, amount: int) -> None:
        """Move a debt and immediately net it against the opposite direction."""
        if debtor == creditor or amount == 0:
            return
        net = self._owes[debtor].get(creditor, 0) - self._owes[creditor].get(debtor, 0)
        net += amount
        self._owes[debtor].pop(creditor, None)
        self._owes[creditor].pop(debtor, None)
        if net > 0:
            self._owes[debtor][creditor] = net
        elif net < 0:
            self._owes[creditor][debtor] = -net

    def add_expense(self, paid_by: str, amount: int, participants: list, strategy) -> None:
        self._require(paid_by)
        if amount <= 0:
            raise ValueError('amount must be positive')
        if not participants:
            raise ValueError('no participants')
        for participant in participants:
            self._require(participant)
        shares = strategy.shares(amount, participants)
        if sum(shares) != amount:
            raise ValueError('shares do not add up')
        for participant, share in zip(participants, shares):
            self._transfer(participant, paid_by, share)

    def settle(self, payer: str, payee: str, amount: int) -> None:
        self._require(payer)
        self._require(payee)
        if amount <= 0:
            raise ValueError('amount must be positive')
        self._transfer(payer, payee, -amount)

    def _pairwise(self, user_id: str, other: str) -> int:
        return self._owes[other].get(user_id, 0) - self._owes[user_id].get(other, 0)

    def balances(self, user_id: str) -> str:
        self._require(user_id)
        parts = []
        for other in sorted(self._owes):
            if other == user_id:
                continue
            value = self._pairwise(user_id, other)
            if value:
                parts.append('%s=%d' % (other, value))
        return ' '.join(parts) or '-'

    def net(self, user_id: str) -> int:
        self._require(user_id)
        others = [other for other in self._owes if other != user_id]
        return sum(self._pairwise(user_id, other) for other in others)

    def simplify(self) -> list:
        balances = {user: self.net(user) for user in self._users}
        transfers = []
        while True:
            creditors = [user for user in balances if balances[user] > 0]
            debtors = [user for user in balances if balances[user] < 0]
            if not creditors or not debtors:
                return transfers
            creditor = min(creditors, key=lambda user: (-balances[user], user))
            debtor = min(debtors, key=lambda user: (balances[user], user))
            amount = min(balances[creditor], -balances[debtor])
            balances[creditor] -= amount
            balances[debtor] += amount
            transfers.append('%s pays %s %d' % (debtor, creditor, amount))
