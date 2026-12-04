"""CSV export of the cases a user may see. Stage 2: this file is yours to finish."""

COLUMNS = ("id", "title", "state", "priority", "opened", "due", "overdue", "comments")

# A spreadsheet runs a cell that starts with one of these as a formula.
FORMULA_STARTS = ("=", "+", "-", "@")


def export_cases(cases, user, sla, now) -> str:
    """The cases `user` may see as CSV text: a header row, then one row per case.

    The stage 2 section of the README is the spec.
    """
    raise NotImplementedError("stage 2")
