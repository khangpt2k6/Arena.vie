from dataclasses import dataclass
from decimal import Decimal


@dataclass(frozen=True)
class RideRequest:
    """What the rider asked for, with the trip estimate from the maps service."""

    rider_id: str
    product: str      # a key of config/rates.json: "standard" or "xl"
    zone: str         # where the pickup is, for surge
    distance_m: int   # estimated distance in meters
    duration_s: int   # estimated duration in seconds


@dataclass(frozen=True)
class Quote:
    """An upfront price, as shown to the rider before they book."""

    quote_id: str
    request: RideRequest
    base_cents: int
    distance_cents: int
    time_cents: int
    trip_cents: int           # base + distance + time, raised to the minimum fare
    surge: Decimal            # the zone's multiplier when the quote was made
    surged_cents: int         # trip_cents times surge
    promo_code: str | None    # normalized code, or None without a promo
    discount_cents: int
    booking_fee_cents: int
    total_cents: int          # surged - discount + booking fee


@dataclass(frozen=True)
class Receipt:
    """What the rider is charged once the trip is over."""

    quote_id: str
    rider_id: str
    distance_m: int           # actual distance
    duration_s: int           # actual duration
    repriced: bool            # False when the rider pays the quote as it was
    surged_cents: int
    discount_cents: int
    booking_fee_cents: int
    total_cents: int
