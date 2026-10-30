from expenses.currency import load_rates
from expenses.loader import load_expenses, load_trips
from expenses.report import employee_totals, summarize_trips


def sample():
    return load_trips("data/trips.json"), load_expenses("data/expenses.csv"), load_rates("config/rates.json")


def trip_totals():
    trips, expenses, rates = sample()
    return {summary.trip_id: summary.total_cents for summary in summarize_trips(trips, expenses, rates)}


def test_stage1_london_trip_total_matches_finance():
    # Finance converted every London receipt by hand, each one half up to the
    # cent at the rates in config/rates.json, and added them up.
    assert trip_totals()["T-2"] == 244680


def test_stage1_usd_and_cad_trips_already_match():
    totals = trip_totals()
    assert (totals["T-1"], totals["T-3"]) == (84880, 21488)


def test_stage1_employee_totals():
    _trips, expenses, rates = sample()
    assert employee_totals(expenses, rates) == {"e-101": 135592, "e-102": 334580, "e-103": 21488}
