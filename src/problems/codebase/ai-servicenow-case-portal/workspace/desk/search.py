"""Case search for the portal.

Drafted with the coding assistant and not reviewed yet. Its own summary of
the change is in ASSISTANT_NOTES.md.
"""

import re
from dataclasses import dataclass

from desk.access import can_view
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

    # Compile once, match many times.
    pattern = re.compile(text, re.IGNORECASE)

    hits = []
    for case in cases:
        # Stop scanning as soon as the page is full.
        if len(hits) == limit:
            break
        if not can_view(user, case):
            continue
        if state is not None and case.state != state:
            continue
        if overdue and not sla.is_breached(case, now):
            continue
        hit = _match(case, pattern)
        if hit is not None:
            hits.append((case.updated_at, hit))

    hits.sort(key=lambda pair: (-pair[0], pair[1].case_id))
    return [hit for _, hit in hits]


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
