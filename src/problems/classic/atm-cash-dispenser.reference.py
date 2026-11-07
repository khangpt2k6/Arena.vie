class ATM:
    """A cash machine holding notes in a fixed set of denominations.

    The only state is one private count per note value. Every answer is worked
    out from it, and a withdrawal is planned in full before any note leaves,
    so a refused one changes nothing and can_dispense can share the plan.
    """

    def __init__(self, denominations):
        seen = []
        for denomination in denominations:
            if denomination in seen:
                raise ValueError('denominations must not repeat')
            seen.append(denomination)
        # Largest first, because every decision here is made in that order.
        self._denominations = sorted(seen, reverse=True)
        self._held = {denomination: 0 for denomination in self._denominations}

    def _require_denomination(self, denomination):
        if denomination not in self._held:
            raise ValueError('unknown denomination')

    def _plan(self, amount):
        """The mix with the most large notes that makes `amount`, or None.

        Try the most notes of the current value first, then one fewer, and so
        on. The first mix that finishes is the one with the most large notes.
        Backing off is what pays 60 from one 50 and three 20s.

        Dead ends are remembered as (index, left) pairs. Many choices above
        reach the same pair, and without the memory the search repeats them.
        """
        dead = set()
        taken = []

        def search(index, left):
            if left == 0:
                return True
            if index == len(self._denominations) or (index, left) in dead:
                return False
            value = self._denominations[index]
            most = min(self._held[value], left // value)
            for count in range(most, -1, -1):
                taken.append((value, count))
                if search(index + 1, left - count * value):
                    return True
                taken.pop()
            dead.add((index, left))
            return False

        if not search(0, amount):
            return None
        return {value: count for value, count in taken if count}

    def load(self, denomination, count):
        """Add notes of one value and return how many of it are held now."""
        self._require_denomination(denomination)
        self._held[denomination] += count
        return self._held[denomination]

    def count(self, denomination):
        self._require_denomination(denomination)
        return self._held[denomination]

    def total(self):
        return sum(value * held for value, held in self._held.items())

    def notes(self):
        return sum(self._held.values())

    def inventory(self):
        return [
            '%d x%d' % (value, self._held[value])
            for value in self._denominations
            if self._held[value]
        ]

    def can_dispense(self, amount):
        return self._plan(amount) is not None

    def withdraw(self, amount):
        """Hand out the notes for `amount`, or refuse and change nothing."""
        plan = self._plan(amount)
        if plan is None:
            raise ValueError('cannot dispense that amount')
        # Nothing is taken until the whole plan is known to work.
        for value, count in plan.items():
            self._held[value] -= count
        return ['%d x%d' % pair for pair in plan.items()]

    def empty(self):
        emptied = self.total()
        for value in self._held:
            self._held[value] = 0
        return emptied
