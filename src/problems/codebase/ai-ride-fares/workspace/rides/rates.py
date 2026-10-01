import json
from dataclasses import dataclass

from rides.money import to_cents


@dataclass(frozen=True)
class RateCard:
    """What one product charges. Every amount is in cents."""

    product: str
    base_cents: int
    per_km_cents: int
    per_minute_cents: int
    booking_fee_cents: int
    minimum_cents: int


def load_rates(path: str = "config/rates.json") -> dict[str, RateCard]:
    """Read every rate card. Amounts in the file are dollar strings, like "1.15"."""
    with open(path, encoding="utf-8") as handle:
        raw = json.load(handle)
    return {
        product: RateCard(
            product=product,
            base_cents=to_cents(entry["base"]),
            per_km_cents=to_cents(entry["per_km"]),
            per_minute_cents=to_cents(entry["per_minute"]),
            booking_fee_cents=to_cents(entry["booking_fee"]),
            minimum_cents=to_cents(entry["minimum"]),
        )
        for product, entry in raw.items()
    }
