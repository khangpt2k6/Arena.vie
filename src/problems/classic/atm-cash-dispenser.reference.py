class ATM:
    """A cash machine holding notes in a fixed set of denominations.

    Notes are the only thing here that is scarce, so every answer the machine
    gives is derived from one private tally per denomination. Nothing outside
    can reach it, which is what lets a refused withdrawal be exactly a no op.
    """

    def __init__(self, denominations):
        seen = []
        for denomination in denominations:
            if denomination in seen:
                raise ValueError('denominations must not repeat')
            seen.append(denomination)
        # Descending, because every decision here is made largest note first.
        self._denominations = sorted(seen, reverse=True)
        self._held = {denomination: 0 for denomination in self._denominations}

    def _require_denomination(self, denomination):
        if denomination not in self._held:
            raise ValueError('unknown denomination')

    def _plan(self, amount):
        """The most large note heavy way to make `amount`, or None.

        Taking as many of the current denomination as possible and backing off
        one at a time is the greedy answer with the one repair it needs: on a
        set like 4 and 3 there is no way to make 6 that starts with a 4, and
        only backing off finds the pair of 3s.

        Dead ends are remembered. Without that the search re walks the same
        remainder through the same tail of denominations once per way of
        reaching it, which is where a plain backtracker falls over.
        """
        dead = set()
        taken = []

        def search(index, left):
            if left == 0:
                return True
            if index == len(self._denominations) or (index, left) in dead:
                return False
            denomination = self._denominations[index]
            most = min(self._held[denomination], left // denomination)
            for count in range(most, -1, -1):
                taken.append((denomination, count))
                if search(index + 1, left - count * denomination):
                    return True
                taken.pop()
            dead.add((index, left))
            return False

        if not search(0, amount):
            return None
        return {denomination: count for denomination, count in taken if count}

    def load(self, denomination, count):
        """Add notes of one denomination and report the tally now held."""
        self._require_denomination(denomination)
        self._held[denomination] += count
        return self._held[denomination]

    def count(self, denomination):
        self._require_denomination(denomination)
        return self._held[denomination]

    def total(self):
        return sum(
            denomination * held for denomination, held in self._held.items()
        )

    def notes(self):
        return sum(self._held.values())

    def inventory(self):
        return [
            '%d x%d' % (denomination, self._held[denomination])
            for denomination in self._denominations
            if self._held[denomination]
        ]

    def can_dispense(self, amount):
        return self._plan(amount) is not None

    def withdraw(self, amount):
        """Hand out the notes for `amount`, or refuse and change nothing."""
        plan = self._plan(amount)
        if plan is None:
            raise ValueError('cannot dispense that amount')
        # Nothing is taken until the whole plan is known to exist.
        for denomination, count in plan.items():
            self._held[denomination] -= count
        return ['%d x%d' % (pair) for pair in plan.items()]

    def empty(self):
        emptied = self.total()
        for denomination in self._held:
            self._held[denomination] = 0
        return emptied
