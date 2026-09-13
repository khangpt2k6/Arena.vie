# One entry per bug you fix: (function or method name, one line on the root cause)
# Methods are written Class.method, for example ('Ledger.post', 'why').
BUGS = [
    ('Ledger.restore', 'restored the entries but left the cached balance stale'),
    ('Ledger.snapshot', 'stored the live list, so later posts mutated the snapshot'),
    ('Ledger.undo_last', 'reported success on an empty ledger and hid a real error'),
]


class Entry:
    """One posted transaction. It knows its own label and amount, nothing else."""

    def __init__(self, label, amount):
        self.label = label
        self.amount = int(amount)


class Snapshot:
    """A frozen ledger state.

    Kept as its own class rather than a tuple so the thing that freezes and the
    thing that is frozen are different objects, which is the whole question this
    problem is about.
    """

    def __init__(self, entries, balance):
        self.entries = entries
        self.balance = int(balance)


class Ledger:
    """A list of entries, a cached balance, and named snapshots of both.

    The balance is cached rather than summed on demand so that restoring has two
    things to put back and can be wrong about one of them.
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
