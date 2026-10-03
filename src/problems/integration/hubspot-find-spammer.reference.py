# Finds the one user who messaged everyone and heard from no one.
#
# Every question goes through the log, and the log is the expensive part, so
# the search is two passes of at most n - 1 and 2(n - 1) calls. Nothing is
# kept between searches, so it is a function, not a class.

NOBODY = -1


def find_spammer(log, users: int) -> int:
    candidate = _last_standing(log, users)
    return candidate if _is_spammer(log, users, candidate) else NOBODY


def _last_standing(log, users):
    """The only user the elimination pass could not rule out.

    Each call rules one of two users out. If the candidate did not message
    u, the candidate is not the spammer. If they did, u received a message,
    so u is not the spammer.
    """
    candidate = 0
    for user in range(1, users):
        if not log.has_messaged(candidate, user):
            candidate = user
    return candidate


def _is_spammer(log, users, candidate):
    """Check the survivor against everyone, asking nothing twice.

    The elimination pass already saw the candidate message every user
    after it, so only the users before it need the outgoing check.
    """
    for user in range(users):
        if user == candidate:
            continue
        if user < candidate and not log.has_messaged(candidate, user):
            return False
        if log.has_messaged(user, candidate):
            return False
    return True
