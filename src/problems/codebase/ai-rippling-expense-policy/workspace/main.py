"""Check the sample expenses against the policy and print the report.

    python main.py
    python main.py --policy config/policy_v2.json    # the composite rules, once stage 3 works
"""

import argparse

from expenses.currency import load_rates
from expenses.errors import ExpenseError
from expenses.loader import load_expenses, load_trips
from expenses.policy import load_policy
from expenses.report import render_report


def main(argv=None) -> None:
    parser = argparse.ArgumentParser(description="Print the expense report.")
    parser.add_argument("--policy", default="config/policy.json")
    parser.add_argument("--rates", default="config/rates.json")
    parser.add_argument("--expenses", default="data/expenses.csv")
    parser.add_argument("--trips", default="data/trips.json")
    args = parser.parse_args(argv)

    try:
        policy = load_policy(args.policy)
        rates = load_rates(args.rates)
        expenses = load_expenses(args.expenses)
        trips = load_trips(args.trips)
        violations = policy.evaluate(expenses, trips, rates)
    except ExpenseError as error:
        raise SystemExit(f"{type(error).__name__}: {error}")
    print(render_report(trips, expenses, rates, violations))


if __name__ == "__main__":
    main()
