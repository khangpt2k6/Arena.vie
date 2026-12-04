"""CSV export of the cases a user may see."""

import csv
import io

from desk.access import can_view, visible_comments
from desk.timefmt import iso

COLUMNS = ("id", "title", "state", "priority", "opened", "due", "overdue", "comments")

# A spreadsheet runs a cell that starts with one of these as a formula.
FORMULA_STARTS = ("=", "+", "-", "@")


def export_cases(cases, user, sla, now) -> str:
    """The cases `user` may see as CSV text: a header row, then one row per case."""
    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(COLUMNS)
    for case in sorted(cases, key=lambda case: case.id):
        if not can_view(user, case):
            continue
        writer.writerow(
            [
                case.id,
                _as_text(case.title),
                case.state,
                case.priority,
                iso(case.opened_at),
                iso(sla.due_at(case)),
                "yes" if sla.is_overdue(case, now) else "no",
                len(visible_comments(user, case)),
            ]
        )
    return buffer.getvalue()


def _as_text(value: str) -> str:
    """The value, with a quote in front when a spreadsheet would otherwise run it."""
    return "'" + value if value.startswith(FORMULA_STARTS) else value
