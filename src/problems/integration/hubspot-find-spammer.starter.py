class SpamFinder:
    """Finds the one user who messaged everyone and heard from no one.

    log.has_messaged(a, b) is the only way to learn anything about the users,
    and every call to it is counted.
    """

    NOBODY = -1

    def __init__(self, log, users: int) -> None:
        raise NotImplementedError

    def find_spammer(self) -> int:
        """The spammer's number, or -1 when there is none."""
        raise NotImplementedError
