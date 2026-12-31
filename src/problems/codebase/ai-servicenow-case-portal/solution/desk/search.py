"""Case search for the portal."""

import re
from dataclasses import dataclass, replace

from desk.access import can_view, visible_comments
from desk.errors import BadRequest
from desk.models import STATES

MIN_TEXT = 2
MAX_LIMIT = 50


@dataclass(frozen=True)
class Hit:
    """One search result: the case, where the text was found, and the text found there."""

    case_id: int
    title: str
    matched: str
    snippet: str


def search_cases(cases, user, text, sla, now, *, state=None, overdue=False, limit=20):
    """The cases `user` may see that mention `text`, most recently updated first."""
    text = text.strip()
    if len(text) < MIN_TEXT:
        raise BadRequest(f"search text needs at least {MIN_TEXT} characters")
    if state is not None and state not in STATES:
        raise BadRequest(f"unknown state {state!r}")
    if not 1 <= limit <= MAX_LIMIT:
        raise BadRequest(f"limit must be between 1 and {MAX_LIMIT}")

    # What the user typed is data, not a pattern.
    pattern = re.compile(re.escape(text), re.IGNORECASE)

    hits = []
    for case in cases:
        if not can_view(user, case):
            continue
        if state is not None and case.state != state:
            continue
        if overdue and not sla.is_overdue(case, now):
            continue
        # Matched without the comments this user may not read.
        hit = _match(replace(case, comments=visible_comments(user, case)), pattern)
        if hit is not None:
            hits.append((case.updated_at, hit))

    # Order first, cut second. Cutting first keeps whichever cases were opened earliest.
    hits.sort(key=lambda pair: (-pair[0], pair[1].case_id))
    return [hit for _, hit in hits[:limit]]


def _match(case, pattern):
    """The first place the text shows up: the title, then the description, then the comments."""
    if pattern.search(case.title):
        return Hit(case.id, case.title, "title", case.title)
    if pattern.search(case.description):
        return Hit(case.id, case.title, "description", case.description)
    for comment in case.comments:
        if pattern.search(comment.text):
            return Hit(case.id, case.title, "comment", comment.text)
    return None
