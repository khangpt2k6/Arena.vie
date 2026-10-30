from datetime import date

import pytest

from expenses.currency import Rates, load_rates
from expenses.errors import PolicyError
from expenses.loader import load_expenses, load_trips
from expenses.models import Expense
from expenses.policy import load_policy, policy_from_config

USD_ONLY = Rates({"USD": "1"})
FRIDAY, SATURDAY = date(2026, 3, 13), date(2026, 3, 14)


def meal(expense_id, day, cents):
    return Expense(expense_id, "e-1", None, day, "meals", "Corner Bistro", cents, "USD")


def test_stage3_policy_v2_loads():
    assert load_policy("config/policy_v2.json").rule_ids == [
        "single-expense",
        "meal-cap",
        "weekend-meals",
        "no-entertainment",
        "needs-review",
        "outside-trip",
        "trip-total",
        "daily-meals",
    ]


def test_stage3_all_needs_every_child():
    policy = policy_from_config(
        {
            "rules": [
                {
                    "id": "weekend-meals",
                    "kind": "all",
                    "rules": [
                        {"kind": "amount_over", "category": "meals", "limit": "40.00"},
                        {"kind": "on_weekend"},
                    ],
                }
            ]
        }
    )
    expenses = [meal("E-1", FRIDAY, 5000), meal("E-2", SATURDAY, 5000), meal("E-3", SATURDAY, 4000)]
    assert [violation.expense_id for violation in policy.evaluate(expenses, [], USD_ONLY)] == ["E-2"]


def test_stage3_composites_report_once_in_policy_order():
    policy = load_policy("config/policy_v2.json")
    found = policy.evaluate(
        load_expenses("data/expenses.csv"), load_trips("data/trips.json"), load_rates("config/rates.json")
    )
    flagged = [(violation.expense_id, violation.rule_id) for violation in found if violation.day is None]
    assert flagged[:8] == [
        ("E-201", "single-expense"),
        ("E-206", "weekend-meals"),
        ("E-207", "no-entertainment"),
        ("E-208", "single-expense"),
        ("E-210", "single-expense"),
        ("E-303", "needs-review"),
        ("E-304", "no-entertainment"),
        ("E-304", "needs-review"),
    ]


def test_stage3_empty_composite_is_a_policy_error():
    good = policy_from_config({"rules": [{"id": "review", "kind": "any", "rules": [{"kind": "on_weekend"}]}]})
    assert good.rule_ids == ["review"]
    with pytest.raises(PolicyError) as caught:
        policy_from_config({"rules": [{"id": "review", "kind": "any", "rules": []}]})
    assert caught.value.rule_id == "review"
