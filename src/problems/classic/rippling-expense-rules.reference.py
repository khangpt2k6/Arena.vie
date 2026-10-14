# The judge calls one function, but each kind of rule is a small class and the
# rule names map to them in a registry. A new kind of rule is a new class and
# one registry line. evaluateRules itself never changes.
from typing import Dict, List, Optional

# The order of the fields in an expense row.
_FIELDS = ('expense_id', 'trip_id', 'amount_usd', 'expense_type', 'vendor_type', 'vendor_name')


def _cents(amount: str) -> int:
    """'49.99' -> 4999, '120' -> 12000, '0.1' -> 10. Exact, never a float."""
    whole, _, fraction = amount.partition('.')
    return int(whole) * 100 + int((fraction + '00')[:2])


class Expense:
    """One expense: its fields by name, and its amount in cents."""

    def __init__(self, row: List[str]) -> None:
        self.fields: Dict[str, str] = dict(zip(_FIELDS, row))
        self.cents = _cents(self.fields['amount_usd'])


class Rule:
    """One line of a policy. A rule flags single expenses, whole trips, or both."""

    def flags_expense(self, expense: Expense) -> bool:
        return False

    def flags_trip(self, expenses: List[Expense]) -> bool:
        return False


# ---- level 1 ----------------------------------------------------------
class Ban(Rule):
    """No expense whose field has this value."""

    def __init__(self, field: str, value: str) -> None:
        self._field = field
        self._value = value

    def flags_expense(self, expense: Expense) -> bool:
        return expense.fields[self._field] == self._value


class MaxAmount(Rule):
    """No single expense over the limit, or only those whose field has a value."""

    def __init__(self, limit: str, field: Optional[str] = None, value: str = '') -> None:
        self._limit = _cents(limit)
        self._field = field
        self._value = value

    def flags_expense(self, expense: Expense) -> bool:
        applies = self._field is None or expense.fields[self._field] == self._value
        return applies and expense.cents > self._limit


# ---- level 2 ----------------------------------------------------------
class TripTotal(Rule):
    """A trip's expenses, or only those of one expense type, may not sum over the limit."""

    def __init__(self, limit: str, expense_type: Optional[str] = None) -> None:
        self._limit = _cents(limit)
        self._type = expense_type

    def flags_trip(self, expenses: List[Expense]) -> bool:
        counted = [e for e in expenses if self._type is None or e.fields['expense_type'] == self._type]
        return sum(e.cents for e in counted) > self._limit


# Rule name -> how to build that rule from the rest of its strings.
REGISTRY = {
    'max_expense': lambda limit: MaxAmount(limit),
    'max_expense_type': lambda kind, limit: MaxAmount(limit, 'expense_type', kind),
    'max_vendor_type': lambda kind, limit: MaxAmount(limit, 'vendor_type', kind),
    'ban_expense_type': lambda kind: Ban('expense_type', kind),
    'ban_vendor_type': lambda kind: Ban('vendor_type', kind),
    'ban_vendor': lambda name: Ban('vendor_name', name),
    'max_trip_total': lambda limit: TripTotal(limit),
    'max_trip_type_total': lambda kind, limit: TripTotal(limit, kind),
}


def _by_trip(expenses: List[Expense]) -> Dict[str, List[Expense]]:
    """Expenses grouped by trip, trips in order of first appearance."""
    trips: Dict[str, List[Expense]] = {}
    for expense in expenses:
        trips.setdefault(expense.fields['trip_id'], []).append(expense)
    return trips


class Solution:
    def evaluateRules(self, rules: List[List[str]], expenses: List[List[str]]) -> List[str]:
        policy = [REGISTRY[name](*args) for name, *args in rules]
        rows = [Expense(row) for row in expenses]
        flags = [
            '%s:%d' % (expense.fields['expense_id'], index)
            for expense in rows
            for index, rule in enumerate(policy)
            if rule.flags_expense(expense)
        ]
        flags += [
            'trip:%s:%d' % (trip, index)
            for trip, members in _by_trip(rows).items()
            for index, rule in enumerate(policy)
            if rule.flags_trip(members)
        ]
        return flags
