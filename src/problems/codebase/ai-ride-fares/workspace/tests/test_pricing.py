from datetime import date
from decimal import Decimal

from rides.app import build_service
from rides.models import RideRequest

TODAY = date(2026, 10, 1)


def service():
    return build_service(today=lambda: TODAY)


def ride(distance_m, duration_s, product="standard", zone="downtown", rider="r-1"):
    return RideRequest(rider, product, zone, distance_m, duration_s)


def test_stage1_standard_fare_breakdown():
    # 8.4 km and 21 minutes on the standard rate card, no surge, no promo.
    quote = service().quote(ride(8400, 1260))
    assert (quote.base_cents, quote.distance_cents, quote.time_cents) == (250, 966, 609)
    assert (quote.trip_cents, quote.total_cents) == (1825, 2000)


def test_stage1_short_trip_pays_the_minimum():
    quote = service().quote(ride(1000, 120))
    assert (quote.trip_cents, quote.total_cents) == (700, 875)


def test_stage1_surge_applies_to_the_trip_not_the_fee():
    pricing = service()
    pricing.market.update("airport", open_requests=20, available_drivers=10)
    quote = pricing.quote(ride(5000, 900, product="xl", zone="airport"))
    assert quote.surge == Decimal("1.5")
    assert (quote.trip_cents, quote.surged_cents, quote.total_cents) == (2025, 3038, 3263)
