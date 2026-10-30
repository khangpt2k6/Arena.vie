from datetime import date

from expenses.currency import load_rates
from expenses.loader import load_expenses, load_trips
from expenses.models import Trip
from expenses.policy import load_policy
from expenses.trip_rules import DailyMealCap

CHICAGO = Trip("T-1", "e-101", "Chicago", date(2026, 3, 2), date(2026, 3, 4))


def test_stage2_travel_days_get_75_percent():
    rule = DailyMealCap("daily-meals", "meals over the daily cap", 6150)
    # 75% of 6150 is 4612.5, which rounds up to 4613.
    assert rule.day_cap(CHICAGO, date(2026, 3, 2)) == 4613
    assert rule.day_cap(CHICAGO, date(2026, 3, 3)) == 6150
    assert rule.day_cap(CHICAGO, date(2026, 3, 4)) == 4613


def test_stage2_sample_days_over_the_cap():
    policy = load_policy("config/policy.json")
    found = policy.evaluate(
        load_expenses("data/expenses.csv"), load_trips("data/trips.json"), load_rates("config/rates.json")
    )
    daily = [
        (violation.trip_id, violation.day, violation.amount_cents, violation.limit_cents)
        for violation in found
        if violation.rule_id == "daily-meals"
    ]
    # Chicago's first day: 8.75 + 38.75 is over the 46.13 travel day cap.
    # Its second day comes to exactly 61.50, which is allowed.
    assert daily == [
        ("T-1", date(2026, 3, 2), 4750, 4613),
        ("T-2", date(2026, 3, 13), 6579, 6150),
    ]
