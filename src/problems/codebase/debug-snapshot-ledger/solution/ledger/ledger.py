from ledger.entry import Entry, Snapshot


class Ledger:
    """A list of entries, a cached balance, and named snapshots of both.

    The balance is cached rather than summed on every call, so post and undo
    keep it up to date as they go.
    """

    def __init__(self):
        self._entries = []
        self._balance = 0
        self._snapshots = {}
        self._order = []

    def post(self, label, amount):
        self._entries.append(Entry(label, int(amount)))
        self._balance += int(amount)
        return self._balance

    def balance(self):
        return self._balance

    def entries(self):
        return [entry.label for entry in self._entries]

    def snapshot(self, name):
        if name not in self._snapshots:
            self._order.append(name)
        self._snapshots[name] = Snapshot(list(self._entries), self._balance)
        return len(self._entries)

    def restore(self, name):
        shot = self._snapshots.get(name)
        if shot is None:
            return self._balance
        self._entries = list(shot.entries)
        self._balance = shot.balance
        return self._balance

    def undo_last(self):
        try:
            dropped = self._entries.pop()
        except IndexError:
            return False
        self._balance -= dropped.amount
        return True

    def names(self):
        return list(self._order)
