class Register:
    """Who is in the room right now.

    The register owns that list. Nothing outside it adds a name, removes a name,
    or reads the list itself: everything goes through a method that answers a
    question.
    """

    def __init__(self):
        self._present = []

    def check_in(self, name):
        """Add a name. Return True if this added them, False if already in."""

    # ---- level 2 ----------------------------------------------------
    def is_present(self, name):
        """Return True when that name is in the room."""

    # ---- level 3 ----------------------------------------------------
    def count(self):
        """Return how many are in the room."""

    # ---- level 4 ----------------------------------------------------
    def check_out(self, name):
        """Remove a name. Return True if this removed them, False if not in."""

    # ---- level 5 ----------------------------------------------------
    def roll(self):
        """Return the names in the room, in the order they checked in."""

    # ---- level 6 ----------------------------------------------------
    def reset(self):
        """Empty the room. Return how many names were dropped."""

    # ---- level 7 ----------------------------------------------------
    def absent(self, roster):
        """Return the names from roster that are not in the room, in roster order."""
