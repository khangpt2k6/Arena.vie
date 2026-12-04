"""Case search for the portal."""

from dataclasses import dataclass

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

    # Plain text, not a pattern: what the user typed is data.
    needle = text.casefold()

    hits = []
    for case in cases:
        if not can_view(user, case):
            continue
        if state is not None and case.state != state:
            continue
        if overdue and not sla.is_overdue(case, now):
            continue
        hit = _match(case, user, needle)
        if hit is not None:
            hits.append((case.updated_at, hit))

    # Order first, cut second. Cutting first keeps whichever cases were opened earliest.
    hits.sort(key=lambda pair: (-pair[0], pair[1].case_id))
    return [hit for _, hit in hits[:limit]]


def _match(case, user, needle):
    """The first place the text shows up: the title, the description, then the comments this user may read."""
    if needle in case.title.casefold():
        return Hit(case.id, case.title, "title", case.title)
    if needle in case.description.casefold():
        return Hit(case.id, case.title, "description", case.description)
    for comment in visible_comments(user, case):
        if needle in comment.text.casefold():
            return Hit(case.id, case.title, "comment", comment.text)
    return None
