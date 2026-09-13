class Register:
    """Who is in the room right now.

    A list rather than a dict, because the order names arrived in is part of what
    the register promises, and because a list makes the question at step 5 a real
    one: handing the list back is handing back the register's own state.
    """

    def __init__(self):
        self._present = []

    def check_in(self, name):
        if name in self._present:
            return False
        self._present.append(name)
        return True

    # ---- level 2 ----------------------------------------------------
    def is_present(self, name):
        return name in self._present

    # ---- level 3 ----------------------------------------------------
    def count(self):
        return len(self._present)

    # ---- level 4 ----------------------------------------------------
    def check_out(self, name):
        if name not in self._present:
            return False
        self._present.remove(name)
        return True

    # ---- level 5 ----------------------------------------------------
    def roll(self):
        # A copy. The caller gets the answer, not the register's own list.
        return list(self._present)

    # ---- level 6 ----------------------------------------------------
    def reset(self):
        dropped = len(self._present)
        self._present = []
        return dropped

    # ---- level 7 ----------------------------------------------------
    def absent(self, roster):
        return [name for name in roster if name not in self._present]
