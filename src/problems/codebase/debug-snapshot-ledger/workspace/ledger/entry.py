class Entry:
    """One posted transaction. It knows its own label and amount, nothing else."""

    def __init__(self, label, amount):
        self.label = label
        self.amount = int(amount)


class Snapshot:
    """A frozen ledger state.

    What restore puts back: the entries as they were, and the balance.
    """

    def __init__(self, entries, balance):
        self.entries = entries
        self.balance = int(balance)
