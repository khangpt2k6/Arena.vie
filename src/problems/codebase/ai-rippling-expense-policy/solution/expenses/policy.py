import json

# Importing a module registers the kinds it defines.
from expenses import composite, rules, trip_rules  # noqa: F401
from expenses.currency import Rates
from expenses.errors import PolicyError, UnknownTrip
from expenses.models import Expense, Trip, Violation
from expenses.registry import build_rule
from expenses.rules import ExpenseRule, Rule
from expenses.trip_rules import TripRule


class Policy:
    """The rules in config order. "How violations are reported" in README.md is the spec."""

    def __init__(self, rules: list[Rule]):
        self.rules = list(rules)

    @property
    def rule_ids(self) -> list[str]:
        return [rule.rule_id for rule in self.rules]

    def evaluate(self, expenses: list[Expense], trips: list[Trip], rates: Rates) -> list[Violation]:
        expense_rules = [rule for rule in self.rules if isinstance(rule, ExpenseRule)]
        trip_rules = [rule for rule in self.rules if isinstance(rule, TripRule)]

        found: list[Violation] = []
        for expense in expenses:
            usd = rates.to_usd(expense)
            for rule in expense_rules:
                if rule.flags(expense, usd):
                    found.append(rule.violation(expense, usd))

        by_trip = expenses_by_trip(expenses, trips)
        for trip in trips:
            for rule in trip_rules:
                found.extend(rule.check_trip(trip, by_trip[trip.trip_id], rates.to_usd))
        return found


def expenses_by_trip(expenses: list[Expense], trips: list[Trip]) -> dict[str, list[Expense]]:
    """Each trip's expenses, in submission order. Expenses with no trip are left out."""
    grouped: dict[str, list[Expense]] = {trip.trip_id: [] for trip in trips}
    for expense in expenses:
        if expense.trip_id is None:
            continue
        if expense.trip_id not in grouped:
            raise UnknownTrip(f"{expense.expense_id} names trip {expense.trip_id}")
        grouped[expense.trip_id].append(expense)
    return grouped


def policy_from_config(raw: dict) -> Policy:
    """A policy from parsed JSON: {"rules": [entry, ...]}. Every top level entry needs an id."""
    if not isinstance(raw, dict) or not isinstance(raw.get("rules"), list):
        raise PolicyError(None, 'a policy is an object with a "rules" list')
    built: list[Rule] = []
    seen: set[str] = set()
    for position, entry in enumerate(raw["rules"], start=1):
        rule_id = entry.get("id") if isinstance(entry, dict) else None
        if not isinstance(rule_id, str) or not rule_id.strip():
            raise PolicyError(None, f"rule number {position} has no id")
        if rule_id in seen:
            raise PolicyError(rule_id, "two rules have this id")
        seen.add(rule_id)
        built.append(build_rule(rule_id, entry))
    return Policy(built)


def load_policy(path: str = "config/policy.json") -> Policy:
    with open(path, encoding="utf-8") as handle:
        return policy_from_config(json.load(handle))
