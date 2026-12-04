from dataclasses import dataclass

from desk.access import can_view, visible_comments
from desk.errors import BadRequest, CaseNotFound, Forbidden
from desk.export import export_cases
from desk.models import AGENT, CUSTOMER, STATES, Case, Comment, User
from desk.search import Hit, search_cases
from desk.sla import SlaPolicy
from desk.store import CaseStore


@dataclass(frozen=True)
class CasePage:
    """What the case page shows one user: the case, and only the comments that user may read."""

    id: int
    title: str
    description: str
    state: str
    priority: int
    opened_at: int
    due_at: int
    comments: tuple[Comment, ...]


class Portal:
    """The calls the portal's pages make. Every call names the user making it."""

    def __init__(self, store: CaseStore, sla: SlaPolicy, clock):
        self.store = store
        self.sla = sla
        self.clock = clock

    # ---------------------------------------------------------- cases

    def open_case(self, user: User, title: str, description: str, priority: int = 3) -> int:
        """Open a case for the customer's account and return its id."""
        if user.role != CUSTOMER:
            raise Forbidden("only a customer opens a case")
        title = title.strip()
        if not title:
            raise BadRequest("a case needs a title")
        if priority not in self.sla.priorities():
            raise BadRequest(f"unknown priority {priority!r}")
        case = self.store.add(user.account, user.name, title, description, priority, self.clock.now())
        return case.id

    def case_page(self, user: User, case_id: int) -> CasePage:
        case = self._visible_case(user, case_id)
        return CasePage(
            case.id,
            case.title,
            case.description,
            case.state,
            case.priority,
            case.opened_at,
            self.sla.due_at(case),
            tuple(visible_comments(user, case)),
        )

    def add_comment(self, user: User, case_id: int, text: str, *, internal: bool = False) -> None:
        """Add a comment, or a work note when `internal` is set. Work notes are an agent's to write."""
        case = self._visible_case(user, case_id)
        if internal and user.role != AGENT:
            raise Forbidden("only an agent writes a work note")
        if not text.strip():
            raise BadRequest("a comment needs text")
        now = self.clock.now()
        case.comments.append(Comment(user.name, text, now, internal))
        case.updated_at = now

    def set_state(self, user: User, case_id: int, state: str) -> None:
        if user.role != AGENT:
            raise Forbidden("only an agent changes the state of a case")
        if state not in STATES:
            raise BadRequest(f"unknown state {state!r}")
        case = self.store.get(case_id)
        case.state = state
        case.updated_at = self.clock.now()

    # ---------------------------------------------------------- lists

    def search(
        self,
        user: User,
        text: str,
        *,
        state: str | None = None,
        overdue: bool = False,
        limit: int = 20,
    ) -> list[Hit]:
        return search_cases(
            self.store.all(),
            user,
            text,
            self.sla,
            self.clock.now(),
            state=state,
            overdue=overdue,
            limit=limit,
        )

    def export(self, user: User) -> str:
        return export_cases(self.store.all(), user, self.sla, self.clock.now())

    # ---------------------------------------------------------- helpers

    def _visible_case(self, user: User, case_id: int) -> Case:
        """The case, or CaseNotFound when it does not exist or is not this user's to see.

        Both get the same answer on purpose. A 403 would tell a customer that
        the case number belongs to somebody.
        """
        case = self.store.get(case_id)
        if not can_view(user, case):
            raise CaseNotFound(f"no case {case_id}")
        return case
