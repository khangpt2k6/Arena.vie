"""Where cases live: in memory, in the order they were opened."""

from desk.errors import CaseNotFound
from desk.models import Case

FIRST_ID = 1001


class CaseStore:
    def __init__(self):
        self._cases: dict[int, Case] = {}
        self._next_id = FIRST_ID

    def add(self, account: str, opened_by: str, title: str, description: str, priority: int, now: int) -> Case:
        case = Case(
            self._next_id,
            account,
            opened_by,
            title,
            description,
            priority,
            opened_at=now,
            updated_at=now,
        )
        self._cases[case.id] = case
        self._next_id += 1
        return case

    def get(self, case_id: int) -> Case:
        try:
            return self._cases[case_id]
        except KeyError:
            raise CaseNotFound(f"no case {case_id}") from None

    def all(self) -> list[Case]:
        """Every case, lowest id first."""
        return list(self._cases.values())
