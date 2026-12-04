import csv
import io

from desk.clock import ManualClock
from desk.export import COLUMNS
from desk.models import AGENT, CUSTOMER, User
from desk.portal import Portal
from desk.sla import SlaPolicy
from desk.store import CaseStore

MAYA = User("maya", CUSTOMER, "Harbor Coffee")
NADIA = User("nadia", CUSTOMER, "Pine Street Dental")
SAM = User("sam", AGENT)

START = 1_790_000_000   # 2026-09-21T14:13:20Z


def portal(start=START):
    clock = ManualClock(start)
    return Portal(CaseStore(), SlaPolicy({1: 60, 2: 240, 3: 480, 4: 1440}), clock), clock


def rows(text):
    """The export read back the way a spreadsheet reads it."""
    return list(csv.reader(io.StringIO(text, newline="")))


def test_stage2_export_is_a_header_and_one_row_per_case():
    desk, clock = portal()
    first = desk.open_case(MAYA, "Card reader offline", "No network since we opened.", priority=2)
    clock.advance(600)
    second = desk.open_case(MAYA, "Wrong price, again", "The display shows the old price.", priority=1)
    table = rows(desk.export(MAYA))
    assert table[0] == list(COLUMNS)
    assert table[1] == [
        str(first),
        "Card reader offline",
        "open",
        "2",
        "2026-09-21T14:13:20Z",
        "2026-09-21T18:13:20Z",
        "no",
        "0",
    ]
    assert table[2][:2] == [str(second), "Wrong price, again"]
    assert len(table) == 3


def test_stage2_a_customer_exports_only_their_own_account():
    desk, _ = portal()
    ours = desk.open_case(MAYA, "Card reader offline", "No network since we opened.")
    theirs = desk.open_case(NADIA, "Booking page is down", "Patients get an error.")
    assert [row[0] for row in rows(desk.export(MAYA))[1:]] == [str(ours)]
    assert [row[0] for row in rows(desk.export(SAM))[1:]] == [str(ours), str(theirs)]


def test_stage2_a_title_that_starts_like_a_formula_is_written_as_text():
    desk, _ = portal()
    desk.open_case(MAYA, "=SUM(B2:B9) shows 0 in the sales sheet", "The total row shows 0.")
    desk.open_case(MAYA, "Totals are wrong: A1=B1 should hold", "They differ by a cent.")
    titles = [row[1] for row in rows(desk.export(MAYA))[1:]]
    assert titles == ["'=SUM(B2:B9) shows 0 in the sales sheet", "Totals are wrong: A1=B1 should hold"]
