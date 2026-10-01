import json
from dataclasses import dataclass
from datetime import date

from rides.errors import PromoExpired, PromoNotEligible, PromoUsedUp, UnknownPromo
from rides.money import percent_of, to_cents

KINDS = ("percent", "flat")


def normalize_code(code: str) -> str:
    """Riders type codes by hand, so " save15 " and "SAVE15" are the same code."""
    return code.strip().upper()


@dataclass(frozen=True)
class Promo:
    code: str
    kind: str                               # "percent" or "flat"
    value: int                              # a whole percent, or cents for a flat promo
    max_discount_cents: int | None = None   # cap on a percent promo, None for no cap
    min_fare_cents: int = 0
    expires: date | None = None             # the last day the code works, None if it never expires
    first_ride_only: bool = False
    uses_per_rider: int | None = None       # None for unlimited

    def discount(self, fare_cents: int) -> int:
        """Cents off `fare_cents`. "Stage 2" in README.md has the rules."""
        if self.kind == "percent":
            amount = percent_of(fare_cents, self.value)
            if self.max_discount_cents is not None:
                amount = min(amount, self.max_discount_cents)
        else:
            amount = self.value
        return max(0, min(amount, fare_cents))


class PromoBook:
    """Every promo, and how many times each rider has used each one."""

    def __init__(self, promos: list[Promo]):
        self._promos = {promo.code: promo for promo in promos}
        self._uses: dict[tuple[str, str], int] = {}

    def find(self, code: str) -> Promo:
        promo = self._promos.get(normalize_code(code))
        if promo is None:
            raise UnknownPromo(normalize_code(code))
        return promo

    def uses(self, code: str, rider_id: str) -> int:
        return self._uses.get((normalize_code(code), rider_id), 0)

    def record_use(self, code: str, rider_id: str) -> None:
        key = (normalize_code(code), rider_id)
        self._uses[key] = self._uses.get(key, 0) + 1

    def check(
        self,
        promo: Promo,
        rider_id: str,
        completed_trips: int,
        fare_cents: int,
        today: date,
    ) -> None:
        """Raise the right PromoError if `rider_id` cannot use `promo` on this fare.

        `fare_cents` is the surged fare, before the booking fee. Returns None
        when the promo can be used.
        """
        # The order matters: a rider who fails several checks hears about the first.
        if promo.expires is not None and today > promo.expires:
            raise PromoExpired(f"{promo.code} expired on {promo.expires.isoformat()}")
        if promo.first_ride_only and completed_trips > 0:
            raise PromoNotEligible(f"{promo.code} is for a first ride only")
        if fare_cents < promo.min_fare_cents:
            raise PromoNotEligible(f"{promo.code} needs a fare of at least {promo.min_fare_cents} cents")
        if promo.uses_per_rider is not None and self.uses(promo.code, rider_id) >= promo.uses_per_rider:
            raise PromoUsedUp(f"{promo.code} has been used {promo.uses_per_rider} times")


def load_promos(path: str = "config/promos.json") -> PromoBook:
    """Read every promo. Money in the file is dollar strings; percents are whole numbers."""
    with open(path, encoding="utf-8") as handle:
        raw = json.load(handle)
    promos = []
    for entry in raw:
        kind = entry["kind"]
        if kind not in KINDS:
            raise ValueError(f"unknown promo kind: {kind}")
        promos.append(
            Promo(
                code=normalize_code(entry["code"]),
                kind=kind,
                value=int(entry["value"]) if kind == "percent" else to_cents(entry["value"]),
                max_discount_cents=to_cents(entry["max_discount"]) if "max_discount" in entry else None,
                min_fare_cents=to_cents(entry.get("min_fare", "0")),
                expires=date.fromisoformat(entry["expires"]) if "expires" in entry else None,
                first_ride_only=entry.get("first_ride_only", False),
                uses_per_rider=entry.get("uses_per_rider"),
            )
        )
    return PromoBook(promos)
