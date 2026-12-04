"""Tests for case search. Written by the assistant together with the draft."""

import pytest

from desk.clock import ManualClock
from desk.errors import BadRequest
from desk.models import AGENT, CUSTOMER, User
from desk.portal import Portal
from desk.sla import SlaPolicy
from desk.store import CaseStore

MAYA = User("maya", CUSTOMER, "Harbor Coffee")
NADIA = User("nadia", CUSTOMER, "Pine Street Dental")
SAM = User("sam", AGENT)


def portal(start=1000):
    clock = ManualClock(start)
    return Portal(CaseStore(), SlaPolicy({1: 60, 2: 240, 3: 480, 4: 1440}), clock), clock


def test_stage1_search_ignores_case():
    desk, _ = portal()
    case_id = desk.open_case(MAYA, "Card reader offline", "No network since we opened.")
    hits = desk.search(MAYA, "READER")
    assert [hit.case_id for hit in hits] == [case_id]
    assert (hits[0].matched, hits[0].snippet) == ("title", "Card reader offline")


def test_stage1_customers_only_see_their_own_account():
    desk, _ = portal()
    ours = desk.open_case(MAYA, "Card reader offline", "No network since we opened.")
    theirs = desk.open_case(NADIA, "Card reader shows the wrong clinic", "It prints our old address.")
    assert [hit.case_id for hit in desk.search(MAYA, "reader")] == [ours]
    assert [hit.case_id for hit in desk.search(SAM, "reader")] == [ours, theirs]


def test_stage1_work_notes_are_hidden_from_customers():
    desk, _ = portal()
    case_id = desk.open_case(MAYA, "Card reader offline", "No network since we opened.")
    desk.add_comment(SAM, case_id, "Two unpaid invoices. No free replacement.", internal=True)
    hits = desk.search(MAYA, "reader")
    assert all(hit.matched != "internal" for hit in hits)


def test_stage1_the_newest_update_comes_first():
    desk, clock = portal()
    older = desk.open_case(MAYA, "Card reader offline", "No network since we opened.")
    clock.advance(60)
    newer = desk.open_case(MAYA, "Second reader is slow", "It takes a minute to wake up.")
    assert [hit.case_id for hit in desk.search(MAYA, "reader")] == [newer, older]
    clock.advance(60)
    desk.add_comment(MAYA, older, "Any news?")
    assert [hit.case_id for hit in desk.search(MAYA, "reader")] == [older, newer]


def test_stage1_bad_input_is_rejected():
    desk, _ = portal()
    for call in (
        lambda: desk.search(MAYA, " r "),
        lambda: desk.search(MAYA, "reader", state="resolved"),
        lambda: desk.search(MAYA, "reader", limit=0),
        lambda: desk.search(MAYA, "reader", limit=51),
    ):
        with pytest.raises(BadRequest) as info:
            call()
        assert info.value.status == 400
