"""Response targets: how long support has to answer a case, by priority."""

import json

from desk.models import OPEN, Case


class SlaPolicy:
    def __init__(self, response_minutes: dict[int, int]):
        self._minutes = dict(response_minutes)

    @classmethod
    def from_file(cls, path: str) -> "SlaPolicy":
        with open(path, encoding="utf-8") as handle:
            raw = json.load(handle)
        return cls({int(priority): minutes for priority, minutes in raw["response_minutes"].items()})

    def priorities(self) -> list[int]:
        return sorted(self._minutes)

    def due_at(self, case: Case) -> int:
        """The clock second this case's response target runs out."""
        return case.opened_at + self._minutes[case.priority] * 60

    def is_overdue(self, case: Case, now: int) -> bool:
        """An open case is overdue from its due second on. A pending or closed case never is."""
        return case.state == OPEN and now >= self.due_at(case)
