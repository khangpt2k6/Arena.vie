from datetime import date
from decimal import Decimal

import pytest

from expenses.currency import Rates, load_rates
from expenses.errors import ExpenseError, PolicyError
from expenses.loader import load_expenses, load_trips
from expenses.models import Expense, Trip
from expenses.money import convert
from expenses.policy import load_policy, policy_from_config
from expenses.report import employee_totals, summarize_trips
from expenses.trip_rules import DailyMealCap

RATES = Rates({"USD": "1", "EUR": "1.0850", "GBP": "1.2650", "CAD": "0.7350"})
THREE_DAYS = Trip("T-9", "e-9", "Denver", date(2026, 4, 6), date(2026, 4, 8))
FRIDAY, SATURDAY, SUNDAY = date(2026, 3, 13), date(2026, 3, 14), date(2026, 3, 15)


def expense(expense_id, cents, day=FRIDAY, category="meals", merchant="Corner Bistro", currency="USD", trip_id=None):
    return Expense(expense_id, "e-9", trip_id, day, category, merchant, cents, currency)


def sample(policy_path):
    policy = load_policy(policy_path)
    return policy.evaluate(
        load_expenses("data/expenses.csv"), load_trips("data/trips.json"), load_rates("config/rates.json")
    )


def subjects(violations):
    return [
        (v.expense_id or f"{v.trip_id} {v.day.isoformat() if v.day else ''}".strip(), v.rule_id)
        for v in violations
    ]


def one_rule(entry):
    return policy_from_config({"rules": [entry]})


def flagged(policy, expenses, rates=RATES):
    return [(v.expense_id, v.rule_id) for v in policy.evaluate(expenses, [], rates)]


# Stage 1: the conversion bug


def test_stage1_convert_rounds_half_up_exactly():
    # 542.5 and 612.5 are exact halves: round() would send them to the even neighbour.
    assert convert(500, Decimal("1.0850")) == 543
    assert convert(1225, Decimal("0.5")) == 613
    # As floats 300 * 1.265 is 379.49999999999994.
    assert convert(300, Decimal("1.2650")) == 380
    assert convert(2100, Decimal("1.2650")) == 2657
    assert convert(1240, Decimal("1.2650")) == 1569
    assert convert(1234, Decimal("1")) == 1234
    assert convert(0, Decimal("1.2650")) == 0


def test_stage1_large_amounts_stay_exact():
    assert convert(100000100, Decimal("1.2650")) == 126500127
    assert convert(123456789, Decimal("1.0850")) == 133950616


def test_stage1_rates_from_config():
    rates = load_rates("config/rates.json")
    assert rates.to_usd(expense("A", 42500, currency="EUR")) == 46113
    assert rates.to_usd(expense("B", 2100, currency="gbp")) == 2657
    assert rates.to_usd(expense("C", 1235, currency="CAD")) == 908
    assert rates.to_usd(expense("D", 89900)) == 89900


def test_stage1_rules_see_the_converted_amount():
    london_lunch = expense("E-1", 2100, currency="GBP")
    over = one_rule({"id": "cap", "kind": "amount_over", "category": "meals", "limit": "26.56"})
    at = one_rule({"id": "cap", "kind": "amount_over", "category": "meals", "limit": "26.57"})
    found = over.evaluate([london_lunch], [], RATES)
    assert [(v.expense_id, v.amount_cents, v.limit_cents) for v in found] == [("E-1", 2657, 2656)]
    assert at.evaluate([london_lunch], [], RATES) == []


def test_stage1_each_expense_is_converted_before_summing():
    # Two 5.00 GBP coffees are 633 cents each. Converting the 10.00 sum would give 1265.
    coffees = [expense("E-1", 500, currency="GBP"), expense("E-2", 500, currency="GBP")]
    assert employee_totals(coffees, RATES) == {"e-9": 1266}


def test_stage1_every_sample_trip_total():
    trips, expenses = load_trips("data/trips.json"), load_expenses("data/expenses.csv")
    summaries = summarize_trips(trips, expenses, load_rates("config/rates.json"))
    assert [(s.trip_id, s.days, s.total_cents) for s in summaries] == [
        ("T-1", 3, 84880),
        ("T-2", 5, 244680),
        ("T-3", 1, 21488),
    ]


# Stage 2: the daily meal cap


def test_stage2_day_cap_rounds_half_up():
    middle, first, last = date(2026, 4, 7), date(2026, 4, 6), date(2026, 4, 8)
    for limit, travel in [(6150, 4613), (6000, 4500), (6151, 4613), (6154, 4616), (1, 1)]:
        rule = DailyMealCap("daily", "meals over the daily cap", limit)
        assert (rule.day_cap(THREE_DAYS, first), rule.day_cap(THREE_DAYS, middle), rule.day_cap(THREE_DAYS, last)) == (
            travel,
            limit,
            travel,
        )


def test_stage2_short_trips():
    rule = DailyMealCap("daily", "meals over the daily cap", 6150)
    one_day = Trip("T-1", "e-9", "Austin", date(2026, 4, 6), date(2026, 4, 6))
    two_days = Trip("T-2", "e-9", "Austin", date(2026, 4, 6), date(2026, 4, 7))
    # A one day trip is a travel day once: 75%, not 75% of 75%.
    assert rule.day_cap(one_day, date(2026, 4, 6)) == 4613
    assert [rule.day_cap(two_days, day) for day in two_days.days()] == [4613, 4613]


def test_stage2_equal_to_the_cap_is_allowed():
    rule = DailyMealCap("daily", "meals over the daily cap", 6150)
    first, middle = date(2026, 4, 6), date(2026, 4, 7)
    meals = [expense("A", 4613, first, trip_id="T-9"), expense("B", 6150, middle, trip_id="T-9")]
    assert rule.check_trip(THREE_DAYS, meals, RATES.to_usd) == []
    meals = [expense("A", 4614, first, trip_id="T-9"), expense("B", 6151, middle, trip_id="T-9")]
    found = rule.check_trip(THREE_DAYS, meals, RATES.to_usd)
    assert [(v.day, v.amount_cents, v.limit_cents) for v in found] == [(first, 4614, 4613), (middle, 6151, 6150)]


def test_stage2_violation_fields_and_day_order():
    rule = DailyMealCap("daily-meals", "meals over the daily cap", 6150)
    # Submitted last day first. Violations still come out first day first.
    meals = [
        expense("C", 5000, date(2026, 4, 8), trip_id="T-9"),
        expense("B", 3500, date(2026, 4, 7), trip_id="T-9"),
        expense("A", 3000, date(2026, 4, 7), trip_id="T-9"),
        expense("D", 4700, date(2026, 4, 6), trip_id="T-9"),
    ]
    found = rule.check_trip(THREE_DAYS, meals, RATES.to_usd)
    assert [v.day for v in found] == [date(2026, 4, 6), date(2026, 4, 7), date(2026, 4, 8)]
    first = found[0]
    assert (first.rule_id, first.employee_id, first.trip_id, first.expense_id) == ("daily-meals", "e-9", "T-9", None)
    assert (first.amount_cents, first.limit_cents, first.message) == (4700, 4613, "meals over the daily cap")
    assert (found[1].amount_cents, found[1].limit_cents) == (6500, 6150)


def test_stage2_meals_outside_the_trip_are_ignored():
    rule = DailyMealCap("daily", "meals over the daily cap", 6150)
    meals = [
        expense("A", 90000, date(2026, 4, 5), trip_id="T-9"),
        expense("B", 90000, date(2026, 4, 9), trip_id="T-9"),
        expense("C", 1000, date(2026, 4, 7), trip_id="T-9"),
    ]
    assert rule.check_trip(THREE_DAYS, meals, RATES.to_usd) == []


def test_stage2_only_the_rule_category_counts():
    meals_only = one_rule({"id": "daily", "kind": "daily_meal_cap", "limit": "61.50"}).rules[0]
    day = date(2026, 4, 7)
    spend = [
        expense("A", 30000, day, category="lodging", trip_id="T-9"),
        expense("B", 6000, day, trip_id="T-9"),
        expense("C", 2000, day, category="team meals", trip_id="T-9"),
    ]
    assert meals_only.check_trip(THREE_DAYS, spend, RATES.to_usd) == []
    team = one_rule({"id": "daily", "kind": "daily_meal_cap", "limit": "10.00", "category": " Team Meals "}).rules[0]
    found = team.check_trip(THREE_DAYS, spend, RATES.to_usd)
    assert [(v.day, v.amount_cents, v.limit_cents) for v in found] == [(day, 2000, 1000)]


def test_stage2_each_meal_is_converted_before_the_day_is_summed():
    rule = DailyMealCap("daily", "meals over the daily cap", 1265)
    day = date(2026, 4, 7)
    meals = [expense("A", 500, day, currency="GBP", trip_id="T-9"), expense("B", 500, day, currency="GBP", trip_id="T-9")]
    found = rule.check_trip(THREE_DAYS, meals, RATES.to_usd)
    assert [(v.amount_cents, v.limit_cents) for v in found] == [(1266, 1265)]


def test_stage2_trip_rules_report_per_trip_in_policy_order():
    policy = policy_from_config(
        {
            "rules": [
                {"id": "trip-total", "kind": "trip_total_over", "limit": "100.00"},
                {"id": "daily-meals", "kind": "daily_meal_cap", "limit": "50.00"},
                {"id": "outside-trip", "kind": "outside_trip"},
            ]
        }
    )
    other = Trip("T-8", "e-9", "Reno", date(2026, 4, 1), date(2026, 4, 1))
    spend = [
        expense("A", 6000, date(2026, 4, 8), trip_id="T-9"),
        expense("B", 6000, date(2026, 4, 6), trip_id="T-9"),
        expense("C", 4000, date(2026, 4, 1), trip_id="T-8"),
        expense("D", 1000, date(2026, 4, 9), trip_id="T-9"),
    ]
    found = policy.evaluate(spend, [THREE_DAYS, other], RATES)
    assert subjects(found) == [
        ("T-9", "trip-total"),
        ("T-9 2026-04-06", "daily-meals"),
        ("T-9 2026-04-08", "daily-meals"),
        ("D", "outside-trip"),
        ("T-8 2026-04-01", "daily-meals"),
    ]


def test_stage2_a_trip_without_meals_has_no_violations():
    rule = DailyMealCap("daily", "meals over the daily cap", 6150)
    assert rule.check_trip(THREE_DAYS, [], RATES.to_usd) == []


# Stage 3: composite rules


WEEKEND_MEALS = {
    "id": "weekend-meals",
    "kind": "all",
    "rules": [
        {"kind": "amount_over", "category": "meals", "limit": "40.00"},
        {"kind": "on_weekend"},
    ],
}


def test_stage3_any_needs_one_child():
    policy = one_rule(
        {
            "id": "review",
            "kind": "any",
            "rules": [{"kind": "merchant_in", "merchants": ["QuickCash ATM"]}, {"kind": "on_weekend"}],
        }
    )
    spend = [
        expense("A", 100, FRIDAY, merchant=" quickcash atm "),
        expense("B", 100, SUNDAY),
        expense("C", 100, FRIDAY),
    ]
    assert flagged(policy, spend) == [("A", "review"), ("B", "review")]


def test_stage3_composites_nest():
    policy = one_rule(
        {
            "id": "deep",
            "kind": "any",
            "rules": [
                {"kind": "category_in", "categories": ["gifts"]},
                {
                    "kind": "all",
                    "rules": [
                        {"kind": "on_weekend"},
                        {"kind": "any", "rules": [{"kind": "amount_over", "limit": "100.00"}, {"kind": "category_in", "categories": ["bar"]}]},
                    ],
                },
            ],
        }
    )
    spend = [
        expense("A", 500, FRIDAY, category="gifts"),
        expense("B", 20000, FRIDAY),
        expense("C", 20000, SATURDAY),
        expense("D", 900, SUNDAY, category="bar"),
        expense("E", 900, SUNDAY),
    ]
    assert flagged(policy, spend) == [("A", "deep"), ("C", "deep"), ("D", "deep")]


def test_stage3_a_composite_reports_once_under_its_own_id():
    policy = one_rule(dict(WEEKEND_MEALS, message="weekend meal over $40.00 needs a note"))
    found = policy.evaluate([expense("E-1", 4800, SATURDAY, currency="GBP", trip_id=None)], [], RATES)
    assert len(found) == 1
    v = found[0]
    assert (v.rule_id, v.expense_id, v.employee_id, v.trip_id, v.day) == ("weekend-meals", "E-1", "e-9", None, None)
    # 48.00 GBP is 60.72 USD, and the children compared that, not 48.00.
    assert (v.amount_cents, v.limit_cents, v.message) == (6072, None, "weekend meal over $40.00 needs a note")


def test_stage3_default_message_joins_the_children():
    assert one_rule(WEEKEND_MEALS).rules[0].message == "all of (meals over $40.00; spent on a weekend)"
    nested = one_rule(
        {
            "id": "review",
            "kind": "any",
            "rules": [
                {"kind": "merchant_in", "merchants": ["QuickCash ATM"], "message": "cash advance"},
                {"kind": "all", "rules": [{"kind": "category_in", "categories": ["gifts"]}, {"kind": "amount_over", "limit": "100.00"}]},
            ],
        }
    )
    assert nested.rules[0].message == "any of (cash advance; all of (category is gifts; over $100.00))"


def test_stage3_a_composite_sits_where_the_config_puts_it():
    policy = policy_from_config(
        {
            "rules": [
                {"id": "over-10", "kind": "amount_over", "limit": "10.00"},
                dict(WEEKEND_MEALS),
                {"id": "meals", "kind": "category_in", "categories": ["meals"]},
            ]
        }
    )
    spend = [expense("A", 5000, SATURDAY), expense("B", 5000, FRIDAY), expense("C", 4500, SUNDAY)]
    assert flagged(policy, spend) == [
        ("A", "over-10"),
        ("A", "weekend-meals"),
        ("A", "meals"),
        ("B", "over-10"),
        ("B", "meals"),
        ("C", "over-10"),
        ("C", "weekend-meals"),
        ("C", "meals"),
    ]


def test_stage3_a_kind_added_later_works_inside_a_composite():
    from expenses.registry import RULE_KINDS, register
    from expenses.rules import ExpenseRule

    class MerchantPrefix(ExpenseRule):
        @classmethod
        def from_config(cls, rule_id, entry):
            rule = cls(rule_id, "merchant starts with " + entry["prefix"])
            rule.prefix = entry["prefix"].casefold()
            return rule

        def flags(self, expense, usd_cents):
            return expense.merchant.casefold().startswith(self.prefix)

    register("merchant_prefix")(MerchantPrefix)
    try:
        policy = one_rule(
            {
                "id": "airport-meals",
                "kind": "all",
                "rules": [{"kind": "merchant_prefix", "prefix": "Heathrow"}, {"kind": "category_in", "categories": ["meals"]}],
            }
        )
        spend = [
            expense("A", 900, merchant="Heathrow T5 Cafe"),
            expense("B", 900, merchant="Heathrow Express", category="ground"),
            expense("C", 900),
        ]
        assert flagged(policy, spend) == [("A", "airport-meals")]
        with pytest.raises(PolicyError) as caught:
            one_rule({"id": "airport-meals", "kind": "all", "rules": [{"kind": "merchant_prefix"}]})
        assert caught.value.rule_id == "airport-meals"
    finally:
        RULE_KINDS.pop("merchant_prefix", None)


def test_stage3_bad_children_are_reported_against_the_top_rule():
    assert one_rule({"id": "weekend-meals", "kind": "all", "rules": [{"kind": "on_weekend"}]}).rule_ids == ["weekend-meals"]
    bad_children = [
        {"kind": "no_such_kind"},
        {"kind": "amount_over", "limit": "forty"},
        {"kind": "amount_over"},
        {"kind": "amount_over", "limit": "40.00", "category": 5},
        {"kind": "category_in", "categories": []},
        "on_weekend",
        {"kind": "any", "rules": [{"kind": "on_weekend"}, {"kind": "all", "rules": [{"kind": "mystery"}]}]},
    ]
    for child in bad_children:
        with pytest.raises(PolicyError) as caught:
            one_rule({"id": "weekend-meals", "kind": "all", "rules": [{"kind": "on_weekend"}, child]})
        assert caught.value.rule_id == "weekend-meals", child


def test_stage3_a_composite_needs_a_non_empty_rules_list():
    assert len(one_rule({"id": "review", "kind": "any", "rules": [{"kind": "on_weekend"}]}).rules) == 1
    for entry in [
        {"id": "review", "kind": "any"},
        {"id": "review", "kind": "any", "rules": []},
        {"id": "review", "kind": "all", "rules": {"kind": "on_weekend"}},
        {"id": "review", "kind": "all", "rules": "on_weekend"},
        {"id": "review", "kind": "all", "rules": [{"kind": "any", "rules": []}]},
    ]:
        with pytest.raises(PolicyError) as caught:
            one_rule(entry)
        assert caught.value.rule_id == "review", entry
        assert isinstance(caught.value, ExpenseError)


def test_stage3_trip_rules_cannot_be_children():
    assert one_rule({"id": "mixed", "kind": "any", "rules": [{"kind": "on_weekend"}]}).rule_ids == ["mixed"]
    for child in [
        {"kind": "daily_meal_cap", "limit": "61.50"},
        {"kind": "all", "rules": [{"kind": "on_weekend"}, {"kind": "trip_total_over", "limit": "10.00"}]},
        {"kind": "outside_trip"},
    ]:
        with pytest.raises(PolicyError) as caught:
            one_rule({"id": "mixed", "kind": "any", "rules": [{"kind": "on_weekend"}, child]})
        assert caught.value.rule_id == "mixed", child


def test_stage3_the_old_policy_reports_the_same():
    assert subjects(sample("config/policy.json")) == [
        ("E-201", "single-expense"),
        ("E-207", "no-entertainment"),
        ("E-208", "single-expense"),
        ("E-210", "single-expense"),
        ("E-304", "no-entertainment"),
        ("E-304", "blocked-merchants"),
        ("T-1 2026-03-02", "daily-meals"),
        ("E-209", "outside-trip"),
        ("T-2 2026-03-13", "daily-meals"),
    ]


def test_stage3_the_new_policy_on_the_sample():
    assert subjects(sample("config/policy_v2.json")) == [
        ("E-201", "single-expense"),
        ("E-206", "weekend-meals"),
        ("E-207", "no-entertainment"),
        ("E-208", "single-expense"),
        ("E-210", "single-expense"),
        ("E-303", "needs-review"),
        ("E-304", "no-entertainment"),
        ("E-304", "needs-review"),
        ("T-1 2026-03-02", "daily-meals"),
        ("E-209", "outside-trip"),
        ("T-2 2026-03-13", "daily-meals"),
    ]
