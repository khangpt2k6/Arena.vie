import json

from desk.clock import SystemClock
from desk.models import Comment
from desk.portal import Portal
from desk.sla import SlaPolicy
from desk.store import CaseStore


def build_portal(clock=None, *, sla_path: str = "config/sla.json", seed_path: str | None = "data/cases.json") -> Portal:
    """The portal wired from the config and holding the sample cases, the way main.py runs it.

    Pass `seed_path=None` for a portal with no cases in it.
    """
    clock = clock or SystemClock()
    portal = Portal(CaseStore(), SlaPolicy.from_file(sla_path), clock)
    if seed_path:
        load_cases(portal.store, seed_path, clock.now())
    return portal


def load_cases(store: CaseStore, path: str, now: int) -> None:
    """Read the sample cases. The file gives every time as minutes before `now`."""
    with open(path, encoding="utf-8") as handle:
        records = json.load(handle)
    for record in records:
        opened = now - record["opened_minutes_ago"] * 60
        case = store.add(
            record["account"],
            record["opened_by"],
            record["title"],
            record["description"],
            record["priority"],
            opened,
        )
        case.state = record.get("state", case.state)
        for entry in record.get("comments", []):
            at = now - entry["minutes_ago"] * 60
            case.comments.append(Comment(entry["author"], entry["text"], at, entry.get("internal", False)))
            case.updated_at = max(case.updated_at, at)
