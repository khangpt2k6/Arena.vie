import pytest

from desk.clock import ManualClock
from desk.errors import BadRequest, CaseNotFound, Forbidden
from desk.models import AGENT, CUSTOMER, PENDING, User
from desk.portal import Portal
from desk.sla import SlaPolicy
from desk.store import CaseStore

MAYA = User("maya", CUSTOMER, "Harbor Coffee")
NADIA = User("nadia", CUSTOMER, "Pine Street Dental")
SAM = User("sam", AGENT)


def portal(start=1000):
    clock = ManualClock(start)
    return Portal(CaseStore(), SlaPolicy({1: 60, 2: 240, 3: 480, 4: 1440}), clock), clock


def test_a_customer_reads_public_comments_only():
    desk, _ = portal()
    case_id = desk.open_case(MAYA, "Card reader offline", "No network since we opened.", priority=2)
    desk.add_comment(SAM, case_id, "Two unpaid invoices. No free replacement.", internal=True)
    desk.add_comment(SAM, case_id, "A loaner reader ships today.")
    assert [comment.text for comment in desk.case_page(MAYA, case_id).comments] == ["A loaner reader ships today."]
    assert len(desk.case_page(SAM, case_id).comments) == 2


def test_another_accounts_case_looks_missing():
    desk, _ = portal()
    case_id = desk.open_case(MAYA, "Card reader offline", "No network since we opened.")
    with pytest.raises(CaseNotFound) as info:
        desk.case_page(NADIA, case_id)
    assert info.value.status == 404
    with pytest.raises(CaseNotFound):
        desk.add_comment(NADIA, case_id, "Is this ours?")


def test_only_an_agent_writes_a_work_note_or_changes_the_state():
    desk, _ = portal()
    case_id = desk.open_case(MAYA, "Card reader offline", "No network since we opened.")
    with pytest.raises(Forbidden) as info:
        desk.add_comment(MAYA, case_id, "A note to myself.", internal=True)
    assert info.value.status == 403
    with pytest.raises(Forbidden):
        desk.set_state(MAYA, case_id, PENDING)
    desk.set_state(SAM, case_id, PENDING)
    assert desk.case_page(MAYA, case_id).state == PENDING


def test_the_due_time_follows_the_priority():
    desk, _ = portal(start=1000)
    urgent = desk.open_case(MAYA, "Nothing can be sold", "Every reader is down.", priority=1)
    routine = desk.open_case(MAYA, "A question about invoices", "Where do we download them?")
    assert desk.case_page(MAYA, urgent).due_at == 1000 + 60 * 60
    assert desk.case_page(MAYA, routine).due_at == 1000 + 480 * 60
    with pytest.raises(BadRequest):
        desk.open_case(MAYA, "Card reader offline", "No network.", priority=5)
