from datetime import date
from decimal import Decimal
from typing import Callable

from rides.errors import UnknownProduct
from rides.models import Quote, RideRequest
from rides.money import round_half_up, scale
from rides.promos import PromoBook
from rides.rates import RateCard
from rides.riders import RiderBook
from rides.surge import Market


class PricingService:
    """Turns a ride request into an upfront quote.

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
