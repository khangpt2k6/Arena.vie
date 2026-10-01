from datetime import date
from decimal import Decimal
from typing import Callable

from rides.errors import TripAlreadyCompleted, UnknownProduct, UnknownQuote
from rides.models import Quote, Receipt, RideRequest
from rides.money import round_half_up, scale
from rides.promos import PromoBook
from rides.rates import RateCard
from rides.riders import RiderBook
from rides.surge import Market


class PricingService:
    """Turns a ride request into an upfront quote, and settles the trip after.

    "How a quote is priced" in README.md is the spec for quote().
    """

    def __init__(
        self,
        rates: dict[str, RateCard],
        market: Market,
        promos: PromoBook,
        riders: RiderBook,
        today: Callable[[], date] = date.today,
    ):
        self.rates = rates
        self.market = market
        self.promos = promos
        self.riders = riders
        self.today = today
        # Every quote handed out, by id, so the trip can be settled when it ends.
        self._quotes: dict[str, Quote] = {}
        self._settled: set[str] = set()

    def quote(self, request: RideRequest, promo_code: str | None = None) -> Quote:
        card = self._card(request.product)
        distance, time, trip = self._trip_cents(card, request.distance_m, request.duration_s)
        surge = self.market.multiplier(request.zone)
        surged = scale(trip, surge)

        code = None
        discount = 0
        if promo_code is not None:
            promo = self.promos.find(promo_code)
            completed = self.riders.completed(request.rider_id)
            self.promos.check(promo, request.rider_id, completed, surged, self.today())
            code = promo.code
            discount = promo.discount(surged)

        quote = Quote(
            quote_id=f"Q{len(self._quotes) + 1}",
            request=request,
            base_cents=card.base_cents,
            distance_cents=distance,
            time_cents=time,
            trip_cents=trip,
            surge=surge,
            surged_cents=surged,
            promo_code=code,
            discount_cents=discount,
            booking_fee_cents=card.booking_fee_cents,
            total_cents=surged - discount + card.booking_fee_cents,
        )
        self._quotes[quote.quote_id] = quote
        return quote

    def complete_trip(self, quote_id: str, distance_m: int, duration_s: int) -> Receipt:
        """Settle a finished trip. "Stage 3" in README.md is the spec."""
        quote = self._quotes.get(quote_id)
        if quote is None:
            raise UnknownQuote(quote_id)
        if quote_id in self._settled:
            raise TripAlreadyCompleted(quote_id)

        request = quote.request
        surged, discount = quote.surged_cents, quote.discount_cents
        repriced = not (
            _close(distance_m, request.distance_m) and _close(duration_s, request.duration_s)
        )
        if repriced:
            card = self._card(request.product)
            _distance, _time, trip = self._trip_cents(card, distance_m, duration_s)
            # The surge the rider agreed to, not whatever the zone shows now.
            surged = scale(trip, quote.surge)
            # Eligibility was settled when the quote was made, so only the
            # amount is worked out again.
            if quote.promo_code is not None:
                discount = self.promos.find(quote.promo_code).discount(surged)

        if quote.promo_code is not None:
            self.promos.record_use(quote.promo_code, request.rider_id)
        self.riders.record_trip(request.rider_id)
        self._settled.add(quote_id)

        return Receipt(
            quote_id=quote_id,
            rider_id=request.rider_id,
            distance_m=distance_m,
            duration_s=duration_s,
            repriced=repriced,
            surged_cents=surged,
            discount_cents=discount,
            booking_fee_cents=quote.booking_fee_cents,
            total_cents=surged - discount + quote.booking_fee_cents,
        )

    def _card(self, product: str) -> RateCard:
        card = self.rates.get(product)
        if card is None:
            raise UnknownProduct(product)
        return card

    @staticmethod
    def _trip_cents(card: RateCard, distance_m: int, duration_s: int) -> tuple[int, int, int]:
        """(distance charge, time charge, trip fare), all before surge.

        Each charge is rounded half up on its own, then the trip fare is
        raised to the product's minimum if it falls short.
        """
        distance = round_half_up(Decimal(card.per_km_cents) * distance_m / 1000)
        time = round_half_up(Decimal(card.per_minute_cents) * duration_s / 60)
        trip = max(card.base_cents + distance + time, card.minimum_cents)
        return distance, time, trip


def _close(actual: int, estimate: int) -> bool:
    """Within 15% of the estimate, both ends included. Integers only, so no float edge."""
    return abs(actual - estimate) * 100 <= 15 * estimate
