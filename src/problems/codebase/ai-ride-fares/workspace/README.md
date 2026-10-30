# Ride Fares

You are given the pricing service for a ride share app. It turns a ride
request into an upfront quote: a fare from the product's rate card, a surge
multiplier from live demand in the pickup zone, an optional promo code, and a
booking fee.

There are three stages. Do them in order. Each stage's tests assume the
earlier stages are done.

## Working with the assistant

The assistant panel has two modes. Chat reads the files you share and answers;
it cannot edit files or run commands. Agent reads files, runs `pytest` and
proposes whole-file edits, and an edit lands only when you press Accept.

- Share only what the question needs: the failing test, the code it calls and
  the relevant README section. This usually works better than sharing everything.
- Give the agent one small task at a time, and read every diff before you
  accept it. Never let it edit the tests to make them pass.
- Paste in only the code you decide to keep, and read it before you run it.
- Run `pytest` after every change. A stage is done when its tests pass, not
  when the code looks right.
- Be ready to explain any line the assistant wrote, and why it is in that
  file. This README is the spec. If the assistant and the README disagree, the
  README wins.

## Setup

Everything here uses the Python standard library. There is nothing to install.

```
pytest                        # every visible test
pytest -k stage1              # one stage at a time
python main.py                # quote a sample ride
python main.py --promo SAVE15 --surge 30 10
```

## Project layout

| Path | What it holds |
| --- | --- |
| `main.py` | command line: quote a ride, and settle it once stage 3 is done |
| `config/rates.json` | the rate card for each product, money as dollar strings |
| `config/promos.json` | promo codes |
| `rides/app.py` | `build_service()`, which wires the service from `config/` |
| `rides/pricing.py` | `PricingService.quote()`, and `complete_trip()` after stage 3 |
| `rides/models.py` | `RideRequest`, `Quote` |
| `rides/rates.py` | `RateCard`, `load_rates()` |
| `rides/surge.py` | surge steps, `Market` |
| `rides/promos.py` | `Promo`, `PromoBook`, `load_promos()` |
| `rides/riders.py` | `RiderBook`: completed trips per rider |
| `rides/money.py` | cents helpers: parsing, rounding, formatting |
| `rides/errors.py` | every error the service raises |
| `tests/` | visible tests, named by stage |

All money is whole cents in an `int`. Every rounding step is half up to the
cent (`2.5` becomes `3`) and goes through `rides.money.round_half_up`.
Do not use Python's `round()`: it rounds halves to the even neighbor.

## How a quote is priced

1. Distance charge: `per_km` times the kilometers, rounded half up. Time
   charge: `per_minute` times the minutes, rounded half up. Each one is
   rounded on its own.
2. Trip fare: base + distance charge + time charge, raised to the product's
   minimum fare if it is lower.
3. Surged fare: trip fare times the zone's surge multiplier, rounded half up.
4. Discount: the promo's discount on the surged fare, or 0 without a promo.
5. Total: surged fare - discount + booking fee. The booking fee is never
   surged and never discounted.

Example: standard product, 8.4 km and 21 minutes, no surge, no promo. 250 base
+ 966 distance + 609 time = 1825 trip fare. The total is 1825 + 175 booking
fee = 2000.

## Stage 1: fix a pricing bug

> Finance compared a week of standard fares with the rate card in
> `config/rates.json`. Most fares come out a few cents low, and the gap grows
> with the length of the trip. XL fares look right.

`test_stage1_standard_fare_breakdown` reproduces the report. Fix the bug at
its cause, not where it shows up. Other code reads amounts from config the same
way, so a patch in `pricing.py` does not count as a fix.

## Stage 2: finish promo codes

`rides/promos.py` is partly written. Loading, lookup and use counting already
work. Implement `Promo.discount` and `PromoBook.check`. `quote()` already calls
both.

`Promo.discount(fare_cents) -> int`

- A percent promo takes `value` percent of the fare, rounded half up.
  `rides/money.py` already has the helper. If `max_discount_cents` is set,
  the discount is at most that.
- A flat promo takes `value` cents.
- A discount is never more than the fare.

`PromoBook.check(promo, rider_id, completed_trips, fare_cents, today) -> None`

Run these checks in this order. Raise on the first one that fails, and return
`None` when every check passes.

1. `PromoExpired` if `expires` is set and `today` is after it. The `expires`
   day itself is still valid.
2. `PromoNotEligible` if the promo is `first_ride_only` and the rider has
   completed at least one trip.
3. `PromoNotEligible` if `fare_cents` is below `min_fare_cents`. A fare equal
   to the minimum is fine. `fare_cents` is the surged fare, before the booking
   fee.
4. `PromoUsedUp` if `uses_per_rider` is set and the rider has already used the
   code that many times.

Quoting never records a use. A use is recorded when the trip is settled, in
stage 3.

## Stage 3: settle a finished trip

A quote is an estimate. When the trip ends, the app reports the actual
distance and duration, and the rider is charged. Implement
`PricingService.complete_trip(quote_id, distance_m, duration_s) -> Receipt`.

Add `Receipt` to `rides/models.py` as a frozen dataclass with these fields:

| Field | Meaning |
| --- | --- |
| `quote_id` | the quote this trip was booked on |
| `rider_id` | the rider on the quote |
| `distance_m`, `duration_s` | the actual distance and duration |
| `repriced` | `False` when the rider pays the quote as it was |
| `surged_cents` | the surged fare charged |
| `discount_cents` | the promo discount charged |
| `booking_fee_cents` | the booking fee charged |
| `total_cents` | surged - discount + booking fee |

Rules:

1. An id that no quote has raises `UnknownQuote`. A quote that has already
   been settled raises `TripAlreadyCompleted`. Add both to `rides/errors.py`
   as subclasses of `PricingError`.
2. A trip is close to its quote when the actual distance and the actual
   duration are both within 15% of the estimate, both ends included:
   `abs(actual - estimate) * 100 <= 15 * estimate`. Compare in integers,
   exactly as written.
3. A close trip pays the quote. The receipt copies the quote's surged fare,
   discount, booking fee and total, and `repriced` is `False`.
4. Any other trip is priced again from the actual distance and duration, with
   the same rate card and minimum fare and with the surge multiplier saved on
   the quote, not the zone's current one. If the quote used a promo, work out
   its discount again on the new surged fare with `Promo.discount`, so the cap
   still applies. Do not check the promo again: a promo accepted at quote time
   stays accepted, even if it has expired since or the new fare is under its
   minimum. The booking fee is the quoted one. `repriced` is `True`, and the
   new total can be lower than the quote.
5. Settling records one use of the quote's promo for the rider, if the quote
   had one, and one completed trip for the rider. Both happen once per quote.

`python main.py --actual 12000 1260` prints a receipt once this works.

## Rules

- Do not change the signatures of existing functions and classes.
- Do not edit the tests to make them pass.
- Keep money in integer cents.

## How you are graded

Hidden tests call the service and its modules directly, stage by stage. They
check amounts to the cent, error types and the order of the promo checks. The
tests in `tests/` are a subset of them.
