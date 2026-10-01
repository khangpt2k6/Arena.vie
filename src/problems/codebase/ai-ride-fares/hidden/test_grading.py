from datetime import date
from decimal import Decimal

import pytest

from rides.app import build_service
from rides.errors import (
    PricingError,
    PromoExpired,
    PromoNotEligible,
    PromoUsedUp,
    UnknownPromo,
)
from rides.models import RideRequest
from rides.money import to_cents
from rides.promos import Promo, PromoBook
from rides.rates import RateCard, load_rates
from rides.surge import surge_multiplier

TODAY = date(2026, 10, 1)


def service(today=TODAY):
    return build_service(today=lambda: today)


def ride(distance_m, duration_s, product="standard", zone="downtown", rider="r-1"):
    return RideRequest(rider, product, zone, distance_m, duration_s)


# Stage 1: the pricing bug


def test_stage1_to_cents_is_exact():
    values = ["1.15", "0.29", "19.99", "8.20", "4.35", "7", "0.07", " 2.50 "]
    assert [to_cents(value) for value in values] == [115, 29, 1999, 820, 435, 700, 7, 250]


def test_stage1_rate_cards_match_the_config():
    rates = load_rates("config/rates.json")
    assert rates["standard"] == RateCard("standard", 250, 115, 29, 175, 700)
    assert rates["xl"] == RateCard("xl", 375, 195, 45, 225, 1000)


def test_stage1_long_standard_trip():
    quote = service().quote(ride(12345, 1385))
    # 115 * 12.345 = 1419.675 and 29 * 1385 / 60 = 669.42, each rounded on its own.
    assert (quote.distance_cents, quote.time_cents, quote.trip_cents) == (1420, 669, 2339)
    assert quote.total_cents == 2514


def test_stage1_xl_short_trip_pays_the_minimum():
    quote = service().quote(ride(800, 120, product="xl"))
    assert (quote.trip_cents, quote.surged_cents, quote.total_cents) == (1000, 1000, 1225)


def test_stage1_surge_steps():
    assert surge_multiplier(14, 10) == Decimal("1")
    assert surge_multiplier(15, 10) == Decimal("1.2")
    assert surge_multiplier(20, 10) == Decimal("1.5")
    assert surge_multiplier(1, 0) == Decimal("2.0")
    assert surge_multiplier(0, 0) == Decimal("1")


# Stage 2: promo codes


def test_stage2_percent_rounds_half_up_not_to_even():
    # 126.5 must become 127. round() would give 126, floor division 126.
    assert Promo("TEN", "percent", 10).discount(1265) == 127
    assert Promo("TEN", "percent", 10).discount(1234) == 123
    assert Promo("SAVE15", "percent", 15).discount(1250) == 188


def test_stage2_cap_applies_only_when_set():
    assert Promo("HALF", "percent", 50).discount(5000) == 2500
    assert Promo("HALF", "percent", 50, max_discount_cents=1000).discount(5000) == 1000
    assert Promo("HALF", "percent", 50, max_discount_cents=1000).discount(1500) == 750


def test_stage2_flat_never_exceeds_the_fare():
    assert Promo("FIVEOFF", "flat", 500).discount(499) == 499
    assert Promo("FIVEOFF", "flat", 500).discount(0) == 0


def test_stage2_expiry_day_is_still_valid():
    book = PromoBook([Promo("FALL26", "percent", 10, expires=date(2026, 10, 31))])
    promo = book.find("FALL26")
    assert book.check(promo, "r-1", 0, 2000, date(2026, 10, 31)) is None
    with pytest.raises(PromoExpired):
        book.check(promo, "r-1", 0, 2000, date(2026, 11, 1))


def test_stage2_checks_run_in_the_documented_order():
    promo = Promo(
        "ALL",
        "flat",
        300,
        min_fare_cents=1500,
        expires=date(2026, 9, 30),
        first_ride_only=True,
        uses_per_rider=1,
    )
    book = PromoBook([promo])
    book.record_use("ALL", "r-1")
    with pytest.raises(PromoExpired):
        book.check(promo, "r-1", 4, 1000, TODAY)

    live = Promo("LIVE", "flat", 300, min_fare_cents=1500, first_ride_only=True, uses_per_rider=1)
    book = PromoBook([live])
    book.record_use("LIVE", "r-1")
    with pytest.raises(PromoNotEligible):
        book.check(live, "r-1", 4, 1000, TODAY)
    with pytest.raises(PromoNotEligible):
        book.check(live, "r-1", 0, 1000, TODAY)
    with pytest.raises(PromoUsedUp):
        book.check(live, "r-1", 0, 1500, TODAY)


def test_stage2_minimum_fare_boundary():
    book = PromoBook([Promo("FIVEOFF", "flat", 500, min_fare_cents=1200)])
    promo = book.find("FIVEOFF")
    assert book.check(promo, "r-1", 0, 1200, TODAY) is None
    with pytest.raises(PromoNotEligible):
        book.check(promo, "r-1", 0, 1199, TODAY)


def test_stage2_uses_are_counted_per_rider():
    book = PromoBook([Promo("FIVEOFF", "flat", 500, uses_per_rider=2)])
    promo = book.find("fiveoff")
    book.record_use("FIVEOFF", "r-1")
    assert book.check(promo, "r-1", 0, 2000, TODAY) is None
    book.record_use("FIVEOFF", "r-1")
    with pytest.raises(PromoUsedUp):
        book.check(promo, "r-1", 0, 2000, TODAY)
    assert book.check(promo, "r-2", 0, 2000, TODAY) is None


def test_stage2_quoting_never_records_a_use():
    pricing = service()
    for _ in range(3):
        quote = pricing.quote(ride(8400, 1260), promo_code="FIVEOFF")
        assert (quote.discount_cents, quote.total_cents) == (500, 1500)
    assert pricing.promos.uses("FIVEOFF", "r-1") == 0


def test_stage2_first_ride_promo_after_a_trip():
    pricing = service()
    assert pricing.quote(ride(8400, 1260), promo_code="FIRSTRIDE").discount_cents == 913
    pricing.riders.record_trip("r-1")
    with pytest.raises(PromoNotEligible):
        pricing.quote(ride(8400, 1260), promo_code="FIRSTRIDE")


def test_stage2_unknown_promo():
    with pytest.raises(UnknownPromo):
        service().quote(ride(8400, 1260), promo_code="NOPE")


def test_stage2_discount_is_taken_from_the_surged_fare():
    pricing = service()
    pricing.market.update("downtown", open_requests=20, available_drivers=10)
    quote = pricing.quote(ride(8400, 1260), promo_code="SAVE15")
    # 1825 * 1.5 = 2737.5, so 2738. 15% of that is 410.7, so 411.
    assert (quote.surged_cents, quote.discount_cents, quote.total_cents) == (2738, 411, 2502)


def test_stage2_cap_on_a_surged_fare():
    pricing = service()
    pricing.market.update("downtown", open_requests=20, available_drivers=10)
    quote = pricing.quote(ride(8400, 1260), promo_code="firstride")
    assert (quote.promo_code, quote.discount_cents, quote.total_cents) == ("FIRSTRIDE", 1000, 1913)


def test_stage2_promo_minimum_is_checked_against_the_surged_fare():
    pricing = service()
    # The trip fare is 1000, under FIVEOFF's 12.00 minimum. Surged by 1.2 it is exactly 1200.
    pricing.market.update("downtown", open_requests=15, available_drivers=10)
    quote = pricing.quote(ride(4000, 600), promo_code="FIVEOFF")
    assert (quote.trip_cents, quote.surged_cents, quote.discount_cents) == (1000, 1200, 500)
    pricing.market.update("downtown", open_requests=0, available_drivers=10)
    with pytest.raises(PromoNotEligible):
        pricing.quote(ride(4000, 600), promo_code="FIVEOFF")


# Stage 3: settling a trip


def test_stage3_tolerance_includes_both_ends():
    pricing = service()
    upper = pricing.quote(ride(10000, 1400))
    lower = pricing.quote(ride(10000, 1400))
    # 15% over and 15% under, exactly. 1400 * 1.15 in floats is 1609.9999999999998.
    assert pricing.complete_trip(upper.quote_id, 11500, 1610).repriced is False
    assert pricing.complete_trip(lower.quote_id, 8500, 1190).repriced is False


def test_stage3_one_unit_past_the_tolerance_reprices():
    pricing = service()
    quote = pricing.quote(ride(10000, 1400))
    receipt = pricing.complete_trip(quote.quote_id, 11501, 1400)
    # 250 + 115 * 11.501 (1322.6) + 29 * 1400 / 60 (676.7) = 250 + 1323 + 677
    assert (receipt.repriced, receipt.surged_cents, receipt.total_cents) == (True, 2250, 2425)


def test_stage3_duration_alone_can_reprice():
    pricing = service()
    quote = pricing.quote(ride(10000, 1400))
    receipt = pricing.complete_trip(quote.quote_id, 10000, 1611)
    assert (receipt.repriced, receipt.surged_cents, receipt.total_cents) == (True, 2179, 2354)


def test_stage3_close_trip_pays_the_quote_exactly():
    pricing = service()
    pricing.market.update("downtown", open_requests=20, available_drivers=10)
    quote = pricing.quote(ride(8400, 1260), promo_code="SAVE15")
    pricing.market.update("downtown", open_requests=40, available_drivers=10)
    receipt = pricing.complete_trip(quote.quote_id, 8000, 1200)
    assert receipt.repriced is False
    assert (receipt.surged_cents, receipt.discount_cents, receipt.booking_fee_cents) == (2738, 411, 175)
    assert receipt.total_cents == quote.total_cents == 2502
    assert (receipt.quote_id, receipt.rider_id, receipt.distance_m, receipt.duration_s) == (
        quote.quote_id,
        "r-1",
        8000,
        1200,
    )


def test_stage3_reprice_keeps_the_quoted_surge():
    pricing = service()
    pricing.market.update("downtown", open_requests=30, available_drivers=10)
    quote = pricing.quote(ride(8400, 1260))
    pricing.market.update("downtown", open_requests=0, available_drivers=10)
    receipt = pricing.complete_trip(quote.quote_id, 12000, 1260)
    # 2239 trip fare at the quoted 2.0, not the 1.0 the zone shows now.
    assert (receipt.surged_cents, receipt.total_cents) == (4478, 4653)


def test_stage3_reprice_recomputes_the_promo_with_its_cap():
    pricing = service()
    quote = pricing.quote(ride(8400, 1260), promo_code="SAVE15")
    assert quote.discount_cents == 274
    receipt = pricing.complete_trip(quote.quote_id, 30000, 2400)
    # 250 + 3450 + 1160 = 4860. 15% is 729, capped at 600.
    assert (receipt.surged_cents, receipt.discount_cents, receipt.total_cents) == (4860, 600, 4435)


def test_stage3_promo_is_not_checked_again():
    days = [date(2026, 10, 31)]
    pricing = build_service(today=lambda: days[0])
    quote = pricing.quote(ride(8400, 1260), promo_code="FALL26")
    days[0] = date(2026, 11, 2)
    receipt = pricing.complete_trip(quote.quote_id, 12000, 1260)
    assert (receipt.discount_cents, receipt.total_cents) == (224, 2190)

    short = pricing.quote(ride(8400, 1260, rider="r-2"), promo_code="FIVEOFF")
    receipt = pricing.complete_trip(short.quote_id, 3000, 400)
    # The new fare is under FIVEOFF's minimum, but the promo was already accepted.
    assert (receipt.surged_cents, receipt.discount_cents, receipt.total_cents) == (788, 500, 463)


def test_stage3_settling_records_the_promo_and_the_trip():
    pricing = service()
    quote = pricing.quote(ride(8400, 1260, rider="r-new"), promo_code="FIRSTRIDE")
    pricing.complete_trip(quote.quote_id, 8400, 1260)
    assert pricing.riders.completed("r-new") == 1
    assert pricing.promos.uses("FIRSTRIDE", "r-new") == 1
    with pytest.raises(PromoNotEligible):
        pricing.quote(ride(8400, 1260, rider="r-new"), promo_code="FIRSTRIDE")


def test_stage3_a_quote_without_a_promo_records_no_use():
    pricing = service()
    quote = pricing.quote(ride(8400, 1260))
    pricing.complete_trip(quote.quote_id, 12000, 1260)
    assert pricing.riders.completed("r-1") == 1
    assert pricing.promos.uses("FIVEOFF", "r-1") == 0


def test_stage3_settling_twice_changes_nothing():
    from rides.errors import TripAlreadyCompleted

    pricing = service()
    quote = pricing.quote(ride(8400, 1260), promo_code="FIVEOFF")
    pricing.complete_trip(quote.quote_id, 8400, 1260)
    with pytest.raises(TripAlreadyCompleted):
        pricing.complete_trip(quote.quote_id, 20000, 2000)
    assert pricing.riders.completed("r-1") == 1
    assert pricing.promos.uses("FIVEOFF", "r-1") == 1


def test_stage3_unknown_quote():
    from rides.errors import TripAlreadyCompleted, UnknownQuote

    assert issubclass(UnknownQuote, PricingError)
    assert issubclass(TripAlreadyCompleted, PricingError)
    pricing = service()
    pricing.quote(ride(8400, 1260))
    with pytest.raises(UnknownQuote):
        pricing.complete_trip("Q9", 8400, 1260)


def test_stage3_shorter_trip_costs_less_and_keeps_the_minimum():
    pricing = service()
    quote = pricing.quote(ride(8400, 1260))
    receipt = pricing.complete_trip(quote.quote_id, 2000, 240)
    assert (receipt.repriced, receipt.surged_cents, receipt.total_cents) == (True, 700, 875)


def test_stage3_quotes_settle_independently():
    pricing = service()
    first = pricing.quote(ride(8400, 1260, rider="r-1"))
    second = pricing.quote(ride(8400, 1260, rider="r-2"))
    assert pricing.complete_trip(second.quote_id, 8400, 1260).total_cents == 2000
    assert pricing.complete_trip(first.quote_id, 12000, 1260).total_cents == 2414
    assert (pricing.riders.completed("r-1"), pricing.riders.completed("r-2")) == (1, 1)
