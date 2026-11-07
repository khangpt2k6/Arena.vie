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
    """The ledger: one netted debt per pair of users.

    It never computes a share itself. A split rule does that, and the ledger
    only checks that the shares add up, so any rule with a shares method fits.
    simplify works from each user's net, not from the pairs, which is what
    lets it skip payments between people who never shared a bill.
    """

    def __init__(self) -> None:
        self._owes = {}

    def add_user(self, user_id: str) -> None:
        if user_id in self._owes:
            raise ValueError('duplicate user: ' + user_id)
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
        # Paying back is a debt in the other direction, so overshoot needs no special case.
        self._transfer(payer, payee, -amount)

    def _pairwise(self, user_id: str, other: str) -> int:
        """What other owes user_id. Negative when user_id owes other."""
        return self._owes[other].get(user_id, 0) - self._owes[user_id].get(other, 0)

    def balances(self, user_id: str) -> str:
        self._require(user_id)
        parts = []
        for other in sorted(self._owes):
            value = self._pairwise(user_id, other)
            if other != user_id and value:
                parts.append('%s=%d' % (other, value))
        return ' '.join(parts) or '-'

    def net(self, user_id: str) -> int:
        self._require(user_id)
        return sum(self._pairwise(user_id, other) for other in self._owes if other != user_id)

    def simplify(self) -> list:
        """Match the biggest creditor with the biggest debtor until one side runs out."""
        left = {user: self.net(user) for user in self._owes}
        transfers = []
        while True:
            # Sorting on (amount, id) gives the largest amount, ties to the lower id.
            creditors = sorted((-value, user) for user, value in left.items() if value > 0)
            debtors = sorted((value, user) for user, value in left.items() if value < 0)
            if not creditors or not debtors:
                return transfers
            creditor, debtor = creditors[0][1], debtors[0][1]
            amount = min(left[creditor], -left[debtor])
            left[creditor] -= amount
            left[debtor] += amount
            transfers.append('%s pays %s %d' % (debtor, creditor, amount))
