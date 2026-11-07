class Money:
    """An amount of one currency, in whole cents, that never changes.

    Every operation returns a new Money rather than editing this one. Nothing
    outside may write to an instance after it is built.
    """

    def __init__(self, amount, currency):
        raise NotImplementedError

    @property
    def amount(self):
        raise NotImplementedError

    @property
    def currency(self):
        raise NotImplementedError

    def plus(self, other):
        raise NotImplementedError

    def minus(self, other):
        raise NotImplementedError

    def times(self, factor):
        raise NotImplementedError

    def negate(self):
        raise NotImplementedError

    def is_zero(self):
        raise NotImplementedError

    def compare(self, other):
        raise NotImplementedError

    def format(self):
        raise NotImplementedError

    def __eq__(self, other):
        raise NotImplementedError

    def __hash__(self):
        raise NotImplementedError

    # ---- level 2 ----------------------------------------------------------
    def split(self, ways):
        """Split into `ways` parts that add back up exactly."""
        raise NotImplementedError
