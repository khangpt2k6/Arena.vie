"""The records the portal works with."""

from dataclasses import dataclass, field

CUSTOMER = "customer"
AGENT = "agent"

OPEN = "open"
PENDING = "pending"
CLOSED = "closed"
STATES = (OPEN, PENDING, CLOSED)


@dataclass(frozen=True)
class User:
    """Someone signed in to the portal.

    A customer belongs to one account, the company that buys support. An
    agent works on the support team and belongs to no account.
    """

    name: str
    role: str
    account: str = ""


@dataclass(frozen=True)
class Comment:
    """One entry on a case. `internal` marks a work note, which only agents may read."""

    author: str
    text: str
    at: int
    internal: bool = False


@dataclass
class Case:
    id: int
    account: str
    opened_by: str
    title: str
    description: str
    priority: int
    opened_at: int
    updated_at: int
    state: str = OPEN
    comments: list[Comment] = field(default_factory=list)
