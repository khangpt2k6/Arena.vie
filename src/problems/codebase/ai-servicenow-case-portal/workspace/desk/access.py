"""Who may see what. Every page and every list goes through these two functions."""

from desk.models import AGENT, CUSTOMER, Case, Comment, User


def can_view(user: User, case: Case) -> bool:
    """Agents see every case. A customer sees the cases of their own account and no others."""
    if user.role == AGENT:
        return True
    return user.role == CUSTOMER and user.account == case.account


def visible_comments(user: User, case: Case) -> list[Comment]:
    """The comments this user may read, oldest first.

    A work note (`internal`) is the support team talking to itself: credit
    holds, what was promised on the phone, what not to offer. Only agents
    read those. A customer gets the public comments.
    """
    if user.role == AGENT:
        return list(case.comments)
    return [comment for comment in case.comments if not comment.internal]
