"""One test per defect found in the review. Each one fails on the assistant's draft."""

from desk.clock import ManualClock
from desk.models import AGENT, CUSTOMER, User
from desk.portal import Portal
from desk.sla import SlaPolicy
from desk.store import CaseStore

MAYA = User("maya", CUSTOMER, "Harbor Coffee")
SAM = User("sam", AGENT)


def portal(start=1000):
    clock = ManualClock(start)
    return Portal(CaseStore(), SlaPolicy({1: 60, 2: 240, 3: 480, 4: 1440}), clock), clock


def test_review_a_work_note_is_not_searchable_by_a_customer():
    desk, _ = portal()
    case_id = desk.open_case(MAYA, "Card reader offline", "No network since we opened.")
    desk.add_comment(SAM, case_id, "Two unpaid invoices. No free replacement.", internal=True)
    assert desk.search(MAYA, "invoices") == []
    assert [hit.case_id for hit in desk.search(SAM, "invoices")] == [case_id]


def test_review_the_search_text_is_not_a_pattern():
    desk, _ = portal()
    price = desk.open_case(MAYA, "Flat white shows $4.50 (should be $4.05)", "It does not match the till.")
    desk.open_case(MAYA, "Latte shows 4x50", "A typo in the price list.")
    assert [hit.case_id for hit in desk.search(MAYA, "$4.50")] == [price]
    assert [hit.case_id for hit in desk.search(MAYA, "(should")] == [price]


def test_review_the_overdue_filter_runs():
    desk, clock = portal()
    urgent = desk.open_case(MAYA, "Reader down at the pier", "Nothing can be sold.", priority=1)
    clock.advance(60 * 60 - 1)
    assert desk.search(MAYA, "reader", overdue=True) == []
    clock.advance(1)
    assert [hit.case_id for hit in desk.search(MAYA, "reader", overdue=True)] == [urgent]


def test_review_limit_cuts_after_ordering():
    desk, clock = portal()
    opened = []
    for number in range(4):
        opened.append(desk.open_case(MAYA, f"Reader {number} is offline", "No network."))
        clock.advance(60)
    assert [hit.case_id for hit in desk.search(MAYA, "reader", limit=2)] == [opened[3], opened[2]]
