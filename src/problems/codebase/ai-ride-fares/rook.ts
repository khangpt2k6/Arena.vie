import type { RookScript } from '../../../lib/rook/types'

const SETTLE = (surge: string, promo: string) => `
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
        surged = scale(trip, ${surge})
        if quote.promo_code is not None:
${promo}
            discount = promo.discount(surged)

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
`

const settleEdits = (surge: string, promo: string): RookScript['stages'][0]['steps'][0]['takes'][0]['edits'] => [
  { kind: 'imports', from: 'rides.errors', names: ['TripAlreadyCompleted', 'UnknownQuote'] },
  { kind: 'imports', from: 'rides.models', names: ['Receipt'] },
  {
    kind: 'swap',
    text: '        self._quotes: dict[str, Quote] = {}',
    with: '        self._quotes: dict[str, Quote] = {}\n        self._settled: set[str] = set()',
    unless: 'self._settled: set[str]',
  },
  { kind: 'define', name: 'PricingService.complete_trip', after: 'quote', code: SETTLE(surge, promo) },
  {
    kind: 'define',
    name: '_close',
    code: `
def _close(actual: int, estimate: int) -> bool:
    """Within 15% of the estimate, both ends included. Integers only, so no float edge."""
    return abs(actual - estimate) * 100 <= 15 * estimate
`,
  },
]

const FIND_PROMO = '            promo = self.promos.find(quote.promo_code)'

const DISCOUNT = (percent: string) => `
def discount(self, fare_cents: int) -> int:
    """Cents off \`fare_cents\`. "Stage 2" in README.md has the rules."""
    if self.kind == "percent":
        amount = ${percent}
        if self.max_discount_cents is not None:
            amount = min(amount, self.max_discount_cents)
    else:
        amount = self.value
    return min(amount, fare_cents)
`

const CHECK = `
def check(
    self,
    promo: Promo,
    rider_id: str,
    completed_trips: int,
    fare_cents: int,
    today: date,
) -> None:
    """Raise the right PromoError if \`rider_id\` cannot use \`promo\` on this fare.

    \`fare_cents\` is the surged fare, before the booking fee. Returns None
    when the promo can be used.
    """
    if promo.expires is not None and today > promo.expires:
        raise PromoExpired(promo.code)
    if promo.first_ride_only and completed_trips > 0:
        raise PromoNotEligible(f"{promo.code} is for a first ride only")
    if fare_cents < promo.min_fare_cents:
        raise PromoNotEligible(f"{promo.code} needs a higher fare")
    if promo.uses_per_rider is not None and self.uses(promo.code, rider_id) >= promo.uses_per_rider:
        raise PromoUsedUp(promo.code)
`

const ERRORS: RookScript['stages'][0]['steps'][0]['takes'][0]['edits'] = [
  { kind: 'define', name: 'UnknownQuote', code: 'class UnknownQuote(PricingError):\n    """No quote has this id."""' },
  {
    kind: 'define',
    name: 'TripAlreadyCompleted',
    code: 'class TripAlreadyCompleted(PricingError):\n    """The trip for this quote has already been settled."""',
  },
]

const RECEIPT: RookScript['stages'][0]['steps'][0]['takes'][0]['edits'] = [
  {
    kind: 'define',
    name: 'Receipt',
    code: `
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
`,
  },
]

export const rook: RookScript = {
  slug: 'ai-ride-fares',
  stages: [
    {
      stage: 1,
      cues: ['fare', 'cents low', 'to_cents', 'rate card', 'rates', 'money.py', 'finance', 'distance charge', 'pricing bug', 'xl'],
      explain:
        'Every price starts as a dollar string in `config/rates.json`. `load_rates` turns each one into cents, and `PricingService._trip_cents` multiplies by distance and time from there. The distance charge is a few cents low before surge or promos touch it, so the amount going into the multiplication is already wrong. Take `"1.15"`, the standard price per km, and follow it by hand from the file to `RateCard.per_km_cents`.',
      steps: [
        {
          id: 'cents',
          takes: [
            {
              id: 'cents-local',
              path: 'rides/rates.py',
              read: ['rides/pricing.py', 'rides/rates.py', 'rides/money.py'],
              say: 'Found it. `float("1.15") * 100` is 114.99999999999999 and `int()` cuts it to 114, so every standard kilometer is a cent short. The XL amounts happen to survive that round trip, which is why XL looks right. `to_cents` is shared with the promo loader, so I kept the change inside `rates.py`, next to the numbers finance flagged.',
              why: 'Read rate card amounts without losing a cent.',
              edits: [
                { kind: 'swap', text: 'from rides.money import to_cents\n\n\n', with: '\n', optional: true },
                {
                  kind: 'define',
                  name: '_amount',
                  after: 'RateCard',
                  code: `
def _amount(text: str) -> int:
    """A rate card amount in cents. int() would cut 114.99999999999999 down to 114."""
    return round(float(text) * 100)
`,
                },
                {
                  kind: 'define',
                  name: 'load_rates',
                  code: `
def load_rates(path: str = "config/rates.json") -> dict[str, RateCard]:
    """Read every rate card. Amounts in the file are dollar strings, like "1.15"."""
    with open(path, encoding="utf-8") as handle:
        raw = json.load(handle)
    return {
        product: RateCard(
            product=product,
            base_cents=_amount(entry["base"]),
            per_km_cents=_amount(entry["per_km"]),
            per_minute_cents=_amount(entry["per_minute"]),
            booking_fee_cents=_amount(entry["booking_fee"]),
            minimum_cents=_amount(entry["minimum"]),
        )
        for product, entry in raw.items()
    }
`,
                },
              ],
              flawed: true,
              theme: 'money',
              culprit: 'return round(float(text) * 100)',
              note: 'It fixes the symptom. `to_cents` still cuts cents off, so the promo loader and every later reader of config keep the bug. The README asks for the cause, and it bans `round()`.',
            },
            {
              id: 'cents-root',
              path: 'rides/money.py',
              read: ['rides/money.py'],
              say: 'Fair. The cause is `to_cents` itself, and the promo loader calls it too. I moved it to `Decimal` and the rounding helper below it, so every amount read from config comes out exact.',
              why: 'Fix the parser every config amount goes through.',
              edits: [
                {
                  kind: 'define',
                  name: 'to_cents',
                  code: `
def to_cents(text: str) -> int:
    """A dollar amount as written in config, in cents: "2.35" -> 235, "7" -> 700."""
    # Decimal, not float: float("1.15") * 100 is 114.99999999999999.
    return round_half_up(Decimal(text.strip()) * 100)
`,
                },
              ],
              flawed: false,
              note: 'It fixes the one function every config amount goes through, with the rounding helper the codebase already has.',
            },
          ],
        },
      ],
      done: 'The Stage 1 tests pass. The 8.4 km fare is back to 20.00.',
    },
    {
      stage: 2,
      cues: ['promo', 'discount', 'coupon', 'code', 'expired', 'expires', 'percent', 'flat', 'eligible'],
      explain:
        '`quote()` already calls both missing pieces in `rides/promos.py`. `PromoBook.check` decides whether a rider may use a code at all and raises when they may not. `Promo.discount` then says how many cents come off the surged fare. The two are separate on purpose: Stage 3 needs the amount again without asking the first question again. The order of the checks is part of the spec, because a rider can fail more than one.',
      steps: [
        {
          id: 'discount',
          takes: [
            {
              id: 'discount-round',
              path: 'rides/promos.py',
              read: ['rides/promos.py'],
              say: '`Promo.discount` first. A percent promo takes its share of the fare, rounded to the cent and held at the cap. A flat promo takes its value. Neither goes past the fare.',
              why: 'Percent and flat promos, capped, never more than the fare.',
              edits: [{ kind: 'define', name: 'Promo.discount', code: DISCOUNT('round(fare_cents * self.value / 100)') }],
              flawed: true,
              theme: 'money',
              culprit: 'round(fare_cents * self.value / 100)',
              note: '`round()` sends halves to the even neighbor, so 10% of 1265 comes out 126 instead of 127. The README bans it, and `percent_of` in `money.py` already rounds the right way.',
            },
            {
              id: 'discount-helper',
              path: 'rides/promos.py',
              read: ['rides/money.py'],
              say: 'Yes, `round()` sends halves to the even neighbor, so 126.5 became 126. `money.py` already has `percent_of` for this, and the file imports it. Everything else stays as it was.',
              why: 'Same rules, rounded half up with the existing helper.',
              edits: [
                { kind: 'imports', from: 'rides.money', names: ['percent_of', 'to_cents'] },
                { kind: 'define', name: 'Promo.discount', code: DISCOUNT('percent_of(fare_cents, self.value)') },
              ],
              flawed: false,
              note: 'It uses the helper the README points to, so halves round up.',
            },
          ],
        },
        {
          id: 'check',
          takes: [
            {
              id: 'check-order',
              path: 'rides/promos.py',
              read: ['rides/errors.py'],
              say: 'Now `PromoBook.check`: four checks, each with its own error. They run in README order, which matters when a rider fails more than one.',
              why: 'The four eligibility checks, in order.',
              edits: [{ kind: 'define', name: 'PromoBook.check', code: CHECK }],
              flawed: false,
              note: 'Right order and right edges: the expiry day still counts, and a fare equal to the minimum passes.',
            },
            {
              id: 'check-again',
              path: 'rides/promos.py',
              read: [],
              say: 'I would keep this one. The README lists expiry, first ride, minimum fare, then uses, and these run in that order. `today > promo.expires` leaves the last day valid, and `fare_cents < promo.min_fare_cents` lets an exact minimum through. Same edit, if you want another look.',
              why: 'The four eligibility checks, in order.',
              edits: [{ kind: 'define', name: 'PromoBook.check', code: CHECK }],
              flawed: false,
              note: 'The same edit as before, and it was right the first time.',
            },
          ],
        },
      ],
      done: 'The Stage 2 tests pass. Percent, flat and capped promos all go through `quote()`.',
    },
    {
      stage: 3,
      cues: ['settle', 'complete_trip', 'receipt', 'finished trip', 'reprice', 'repriced', 'tolerance', '15%'],
      explain:
        'A quote is a promise made from an estimate, and `complete_trip` decides whether it still holds. When the trip came in close to the estimate the rider pays the quote as it was. Otherwise the fare is built again from the actual distance and duration. Rules 4 and 5 in the README are the ones to read twice: they say which parts of the quote survive a reprice, and what settling records. `_trip_cents` and `scale` already do the pricing.',
      steps: [
        {
          id: 'errors',
          takes: [
            {
              id: 'errors',
              path: 'rides/errors.py',
              read: ['rides/errors.py', 'rides/models.py'],
              say: 'Stage 3 needs two new errors, so I will add those first.',
              why: 'Two new errors for settling a trip.',
              edits: ERRORS,
              flawed: false,
              note: 'Both errors, both subclasses of `PricingError`, as the README asks.',
            },
            {
              id: 'errors-again',
              path: 'rides/errors.py',
              read: [],
              say: 'The README names both errors and asks for them as subclasses of `PricingError`. `complete_trip` cannot raise them until they exist, so I need this one. Same edit.',
              why: 'Two new errors for settling a trip.',
              edits: ERRORS,
              flawed: false,
              note: 'The same edit as before, and it was right the first time.',
            },
          ],
        },
        {
          id: 'receipt',
          takes: [
            {
              id: 'receipt',
              path: 'rides/models.py',
              read: [],
              say: 'Next the `Receipt`, frozen like `Quote`, with the nine fields from the README table.',
              why: 'What the rider is charged once the trip is over.',
              edits: RECEIPT,
              flawed: false,
              note: 'All nine fields in README order, frozen.',
            },
            {
              id: 'receipt-again',
              path: 'rides/models.py',
              read: [],
              say: 'These are the nine fields from the README table, in the same order, on a frozen dataclass. I do not see anything to change. Same edit.',
              why: 'What the rider is charged once the trip is over.',
              edits: RECEIPT,
              flawed: false,
              note: 'The same edit as before, and it was right the first time.',
            },
          ],
        },
        {
          id: 'settle',
          takes: [
            {
              id: 'settle-live-surge',
              path: 'rides/pricing.py',
              read: ['rides/pricing.py', 'rides/riders.py'],
              say: 'Now `complete_trip`. A trip within 15% of its estimate pays the quote, compared in integers. Any other trip is priced again from the actual distance and duration with the zone\'s surge, and the promo is worked out on the new fare. Settling records the promo use and the trip once.',
              why: 'Settle a finished trip against its quote.',
              edits: settleEdits('self.market.multiplier(request.zone)', FIND_PROMO),
              flawed: true,
              theme: 'state',
              culprit: 'self.market.multiplier(request.zone)',
              note: 'It reprices with the surge the zone shows now. The rider agreed to the multiplier saved on the quote, and rule 4 says to use that one.',
            },
            {
              id: 'settle-recheck',
              path: 'rides/pricing.py',
              read: ['README.md'],
              say: 'Agreed, the rider accepted the surge on the quote, so a reprice uses that one now. I also run the promo checks again before working out the new discount, so an expired code cannot ride along on a longer trip.',
              why: 'Keep the quoted surge, and check the promo on a reprice.',
              edits: settleEdits(
                'quote.surge',
                `${FIND_PROMO}
            completed = self.riders.completed(request.rider_id)
            self.promos.check(promo, request.rider_id, completed, surged, self.today())`,
              ),
              flawed: true,
              theme: 'scope',
              culprit: 'self.promos.check(promo, request.rider_id, completed, surged, self.today())',
              note: 'It asks again whether the promo is allowed. A code that expired after booking makes settling the trip raise, and rule 4 says a promo accepted at quote time stays accepted.',
            },
            {
              id: 'settle',
              path: 'rides/pricing.py',
              read: [],
              say: 'Right, a promo accepted at quote time stays accepted. The checks are out. Only the amount is worked out again on the new fare, cap included.',
              why: 'Reprice with the quoted surge and the accepted promo.',
              edits: settleEdits('quote.surge', FIND_PROMO),
              flawed: false,
              note: 'The quoted surge, the accepted promo, and nothing recorded until every check has passed.',
            },
          ],
        },
      ],
      done: 'The Stage 3 tests pass. `python main.py --actual 12000 1260` prints a receipt now.',
    },
  ],
}
