"""The payroll register: one row per paycheck and a totals row."""

from .money import fmt

COLUMNS = ["Employee", "Gross", "401(k)", "Federal", "State", "Net"]


def render(checks):
    rows = [
        [check.name, fmt(check.gross), fmt(check.retirement), fmt(check.federal), fmt(check.state), fmt(check.net)]
        for check in checks
    ]
    totals = ["Total"] + [
        fmt(sum(getattr(check, name) for check in checks))
        for name in ["gross", "retirement", "federal", "state", "net"]
    ]
    table = [COLUMNS] + rows + [totals]
    widths = [max(len(row[index]) for row in table) for index in range(len(COLUMNS))]
    lines = []
    for row in table:
        cells = [row[0].ljust(widths[0])] + [cell.rjust(width) for cell, width in zip(row[1:], widths[1:])]
        lines.append("  ".join(cells))
    lines.insert(1, "-" * len(lines[0]))
    lines.insert(len(lines) - 1, "-" * len(lines[0]))
    return "\n".join(lines)
