from datetime import date

import pytest

from rides.app import build_service
from rides.models import RideRequest

TODAY = date(2026, 10, 1)


def quoted():
    pricing = build_service(today=lambda: TODAY)
    quote = pricing.quote(RideRequest("r-1", "standard", "downtown", 8400, 1260))
    return pricing, quote


def test_stage3_trip_close_to_the_estimate_pays_the_quote():
    pricing, quote = quoted()
    receipt = pricing.complete_trip(quote.quote_id, 9000, 1300)
    assert (receipt.repriced, receipt.total_cents) == (False, quote.total_cents)


def test_stage3_long_detour_is_repriced():
    pricing, quote = quoted()
    receipt = pricing.complete_trip(quote.quote_id, 12000, 1260)
    assert receipt.repriced is True
    # 250 base + 1380 for 12 km + 609 for 21 minutes, plus the 175 booking fee.
    assert receipt.total_cents == 2414


def test_stage3_a_trip_is_settled_once():
    from rides.errors import TripAlreadyCompleted

    pricing, quote = quoted()
    pricing.complete_trip(quote.quote_id, 8400, 1260)
    with pytest.raises(TripAlreadyCompleted):
        pricing.complete_trip(quote.quote_id, 8400, 1260)
    assert pricing.riders.completed("r-1") == 1
