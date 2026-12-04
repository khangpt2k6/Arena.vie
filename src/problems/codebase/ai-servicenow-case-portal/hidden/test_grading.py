import csv
import io

import pytest

from desk.app import build_portal
from desk.clock import ManualClock
from desk.errors import BadRequest
from desk.export import COLUMNS, export_cases
from desk.models import AGENT, CLOSED, CUSTOMER, OPEN, PENDING, User
from desk.portal import Portal
from desk.sla import SlaPolicy
from desk.store import CaseStore

MAYA = User("maya", CUSTOMER, "Harbor Coffee")
LEO = User("leo", CUSTOMER, "Harbor Coffee")
NADIA = User("nadia", CUSTOMER, "Pine Street Dental")
SAM = User("sam", AGENT)

START = 1_790_000_000   # 2026-09-21T14:13:20Z


def portal(start=START):
    clock = ManualClock(start)
    return Portal(CaseStore(), SlaPolicy({1: 60, 2: 240, 3: 480, 4: 1440}), clock), clock


def sample():
    return build_portal(clock=ManualClock(START))


def ids(hits):
    return [hit.case_id for hit in hits]


def rows(text):
    return list(csv.reader(io.StringIO(text, newline="")))


def rejected(call):
    with pytest.raises(BadRequest) as info:
        call()
    assert info.value.status == 400


# Stage 1: the search draft


def test_stage1_a_customer_never_matches_on_a_work_note():
    desk, _ = portal()
    case_id = desk.open_case(MAYA, "Card reader offline", "No network since we opened.")
    desk.add_comment(SAM, case_id, "Two unpaid invoices. No free replacement.", internal=True)
    assert desk.search(MAYA, "invoices") == []
    assert desk.search(LEO, "replacement") == []
    hits = desk.search(SAM, "invoices")
    assert ids(hits) == [case_id]
    assert (hits[0].matched, hits[0].snippet) == ("comment", "Two unpaid invoices. No free replacement.")


def test_stage1_a_customer_gets_the_public_comment_behind_a_work_note():
    desk, _ = portal()
    case_id = desk.open_case(MAYA, "Card reader offline", "No network since we opened.")
    desk.add_comment(SAM, case_id, "Loaner approved by finance, ship it.", internal=True)
    desk.add_comment(SAM, case_id, "A loaner ships today.")
    customer = desk.search(MAYA, "loaner")
    assert ids(customer) == [case_id]
    assert (customer[0].matched, customer[0].snippet) == ("comment", "A loaner ships today.")
    agent = desk.search(SAM, "loaner")
    assert agent[0].snippet == "Loaner approved by finance, ship it."


def test_stage1_the_sample_cases_leak_nothing():
    desk = sample()
    assert desk.search(MAYA, "invoices") == []
    assert desk.search(NADIA, "deploy") == []
    assert desk.search(NADIA, "$180") == []
    refund = desk.search(NADIA, "refund")
    assert [(hit.case_id, hit.matched) for hit in refund] == [(1005, "title")]
    assert ids(desk.search(SAM, "refund")) == [1006, 1005]


def test_stage1_punctuation_in_the_search_text_is_plain_text():
    desk, _ = portal()
    price = desk.open_case(MAYA, "Flat white shows $4.50 on the menu (should be $4.05)", "It does not match the till.")
    typo = desk.open_case(MAYA, "Latte shows 4x50 on the menu", "A typo in the price list.")
    assert ids(desk.search(MAYA, "$4.50")) == [price]
    assert ids(desk.search(MAYA, "4.50")) == [price]
    assert ids(desk.search(MAYA, "(should")) == [price]
    assert ids(desk.search(MAYA, "[]")) == []
    assert desk.search(MAYA, ".*") == []
    assert ids(desk.search(MAYA, "MENU")) == [price, typo]


def test_stage1_overdue_starts_at_the_due_second():
    desk, clock = portal()
    urgent = desk.open_case(MAYA, "Reader down at the pier", "Nothing can be sold.", priority=1)
    routine = desk.open_case(MAYA, "Reader is slow", "It takes a minute to wake up.")
    clock.advance(60 * 60 - 1)
    assert desk.search(MAYA, "reader", overdue=True) == []
    clock.advance(1)
    assert ids(desk.search(MAYA, "reader", overdue=True)) == [urgent]
    assert ids(desk.search(MAYA, "reader")) == [urgent, routine]


def test_stage1_pending_and_closed_cases_are_never_overdue():
    desk, clock = portal()
    waiting = desk.open_case(MAYA, "Reader down at the pier", "Nothing can be sold.", priority=1)
    parked = desk.open_case(MAYA, "Reader down at the mall", "Nothing can be sold.", priority=1)
    done = desk.open_case(MAYA, "Reader down at the depot", "Nothing can be sold.", priority=1)
    desk.set_state(SAM, parked, PENDING)
    desk.set_state(SAM, done, CLOSED)
    clock.advance(2 * 60 * 60)
    assert ids(desk.search(SAM, "reader", overdue=True)) == [waiting]
    assert desk.search(SAM, "reader", overdue=True, state=PENDING) == []


def test_stage1_limit_keeps_the_most_recently_updated():
    desk, clock = portal()
    opened = []
    for number in range(5):
        opened.append(desk.open_case(MAYA, f"Reader {number} is offline", "No network."))
        desk.open_case(NADIA, f"Reader {number} prints the old address", "It should say Pine Street.")
        clock.advance(60)
    assert ids(desk.search(MAYA, "reader", limit=2)) == [opened[4], opened[3]]
    desk.add_comment(MAYA, opened[0], "Any news?")
    assert ids(desk.search(MAYA, "reader", limit=3)) == [opened[0], opened[4], opened[3]]
    assert len(desk.search(SAM, "reader", limit=50)) == 10


def test_stage1_a_case_shows_once_and_ties_go_to_the_lower_id():
    desk, _ = portal()
    first = desk.open_case(MAYA, "Reader offline", "The reader has no network.")
    second = desk.open_case(MAYA, "Till frozen", "The reader next to it works.")
    third = desk.open_case(MAYA, "Printer jams", "It eats every second receipt.")
    desk.add_comment(MAYA, third, "The reader is fine, by the way.")
    hits = desk.search(MAYA, "  reader ")
    assert ids(hits) == [first, second, third]
    assert [hit.matched for hit in hits] == ["title", "description", "comment"]
    assert hits[1].snippet == "The reader next to it works."
    assert hits[2].title == "Printer jams"


def test_stage1_state_filter_and_validation_still_hold():
    desk, _ = portal()
    live = desk.open_case(MAYA, "Card reader offline", "No network since we opened.")
    done = desk.open_case(MAYA, "Second reader is slow", "It takes a minute to wake up.")
    desk.set_state(SAM, done, CLOSED)
    assert ids(desk.search(MAYA, "reader", state=OPEN)) == [live]
    assert ids(desk.search(MAYA, "reader", state=CLOSED)) == [done]
    assert ids(desk.search(MAYA, "reader", limit=1)) == [live]
    rejected(lambda: desk.search(MAYA, ""))
    rejected(lambda: desk.search(MAYA, "  r  "))
    rejected(lambda: desk.search(MAYA, "reader", state="resolved"))
    rejected(lambda: desk.search(MAYA, "reader", limit=0))
    rejected(lambda: desk.search(MAYA, "reader", limit=51))


# Stage 2: the export


def test_stage2_rows_come_out_in_case_id_order():
    desk, clock = portal()
    opened = [desk.open_case(MAYA, title, "No network.") for title in ("Reader A", "Reader B", "Reader C")]
    shuffled = list(reversed(desk.store.all()))
    table = rows(export_cases(shuffled, MAYA, desk.sla, clock.now()))
    assert table[0] == list(COLUMNS)
    assert [row[0] for row in table[1:]] == [str(case_id) for case_id in opened]
    assert all(len(row) == len(COLUMNS) for row in table)


def test_stage2_the_comment_count_is_what_the_user_may_read():
    desk, _ = portal()
    case_id = desk.open_case(MAYA, "Card reader offline", "No network since we opened.")
    desk.add_comment(SAM, case_id, "A loaner ships today.")
    desk.add_comment(SAM, case_id, "Two unpaid invoices. No free replacement.", internal=True)
    desk.add_comment(SAM, case_id, "Finance cleared the loaner.", internal=True)
    assert rows(desk.export(MAYA))[1][7] == "1"
    assert rows(desk.export(SAM))[1][7] == "3"


def test_stage2_commas_quotes_and_line_breaks_survive():
    desk, _ = portal()
    titles = ["Wrong price, again", 'The screen says "declined"', "Two problems:\n1. slow\n2. loud"]
    for title in titles:
        desk.open_case(MAYA, title, "See the title.")
    table = rows(desk.export(MAYA))
    assert [row[1] for row in table[1:]] == titles
    assert all(len(row) == len(COLUMNS) for row in table)


def test_stage2_every_formula_start_is_guarded_and_nothing_else():
    desk, _ = portal()
    risky = ["=1+1", "+44 20 7946 0000 cannot reach us", "-5 shows on the refund", "@maya please call back"]
    plain = ["'quoted' on the receipt", "5-1=4 on the display", "Email us @ the pier", "100% of sales missing"]
    for title in risky + plain:
        desk.open_case(MAYA, title, "See the title.")
    titles = [row[1] for row in rows(desk.export(MAYA))[1:]]
    assert titles == ["'" + title for title in risky] + plain


def test_stage2_times_are_utc_and_overdue_follows_the_clock():
    desk, clock = portal()
    urgent = desk.open_case(MAYA, "Nothing can be sold", "Every reader is down.", priority=1)
    clock.advance(60 * 60 - 1)
    row = rows(desk.export(MAYA))[1]
    assert row[2:7] == ["open", "1", "2026-09-21T14:13:20Z", "2026-09-21T15:13:20Z", "no"]
    clock.advance(1)
    assert rows(desk.export(MAYA))[1][6] == "yes"
    desk.set_state(SAM, urgent, PENDING)
    row = rows(desk.export(MAYA))[1]
    assert (row[2], row[6]) == ("pending", "no")


def test_stage2_no_cases_is_only_the_header():
    desk, _ = portal()
    assert rows(desk.export(MAYA)) == [list(COLUMNS)]
    desk.open_case(NADIA, "Booking page is down", "Patients get an error.")
    assert rows(desk.export(MAYA)) == [list(COLUMNS)]
    assert len(rows(desk.export(NADIA))) == 2


def test_stage2_the_sample_export():
    desk = sample()
    mine = rows(desk.export(MAYA))
    assert [row[0] for row in mine[1:]] == ["1001", "1002", "1003"]
    assert mine[2][1] == "'=SUM(B2:B9) shows 0 in the exported sales sheet"
    assert [(row[2], row[6], row[7]) for row in mine[1:]] == [("open", "yes", "3"), ("open", "no", "1"), ("closed", "no", "1")]
    everything = rows(desk.export(SAM))
    assert [row[0] for row in everything[1:]] == ["1001", "1002", "1003", "1004", "1005", "1006"]
    assert [row[7] for row in everything[1:]] == ["4", "1", "1", "2", "2", "0"]
