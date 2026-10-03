class SpamFinder:
    """Finds the one user who messaged everyone and heard from no one.

    Every question goes through the log, and the log is the expensive part, so
    the search is two passes of at most n - 1 and 2(n - 1) calls.
    """

    NOBODY = -1

    def __init__(self, log, users):
        self._log = log
        self._users = users

    def find_spammer(self):
        candidate = self._last_standing()
        return candidate if self._is_spammer(candidate) else self.NOBODY

    def _last_standing(self):
        """The only user the elimination pass could not rule out.

        Each call rules one of two users out. If the candidate did not message
        u, the candidate is not the spammer. If they did, u received a message,
        so u is not the spammer.
        """
        candidate = 0
        for user in range(1, self._users):
            if not self._log.has_messaged(candidate, user):
                candidate = user
        return candidate

    def _is_spammer(self, candidate):
        """Check the survivor against everyone, asking nothing twice.

        The elimination pass already saw the candidate message every user
        after it, so only the users before it need the outgoing check.
        """
        for user in range(self._users):
            if user == candidate:
                continue
            if user < candidate and not self._log.has_messaged(candidate, user):
                return False
            if self._log.has_messaged(user, candidate):
                return False
        return True
