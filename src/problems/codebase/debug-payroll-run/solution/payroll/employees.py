"""Employees as the HR export describes them, cleaned into one shape."""

from dataclasses import dataclass, field
from typing import List, Optional
from datetime import date

from .dates import parse_day
from .money import parse


@dataclass
class RateChange:
    """An annual salary, in cents, in force from `effective` on."""

    effective: date
    annual: int


@dataclass
class Employee:
    id: str
    name: str
    state: str
    hired: date
    left: Optional[date]
    retirement_percent: int
    history: List[RateChange] = field(default_factory=list)
    bonus: int = 0


def load(records):
    """Employees from the export's list of dicts.

    The old HR system wrote some of these by hand, so a field can be missing
    or empty. `left` and `bonus` are optional, and so is the 401(k) percent,
    which defaults to 0.
    """
    employees = []
    for record in records:
        history = [
            RateChange(parse_day(change["effective"]), parse(change["annual"]))
            for change in record.get("salary_history") or []
        ]
        employees.append(
            Employee(
                id=str(record["id"]),
                name=record["name"],
                state=(record.get("state") or "").strip().upper(),
                hired=parse_day(record["hired"]),
                left=parse_day(record.get("left")),
                retirement_percent=int(record.get("retirement_percent") or 0),
                history=history,
                bonus=parse(record.get("bonus")),
            )
        )
    return employees
