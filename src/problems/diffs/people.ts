import { code } from './types'
import type { DiffPuzzle } from './types'

/** Who may do what, records that are missing or odd, and clocks and calendars. */
export const people: DiffPuzzle[] = [
  {
    id: 'grower-price-list',
    title: "Import the grower's price list",
    ask: 'The grower sends our garden center a price list every night. Take the names and the prices from it, and add the plants we do not have yet. Nothing else in the shop changes.',
    claim: '`import_prices` saves a `Plant` for every row, which covers new plants and new prices in one go. It returns how many plants are new.',
    path: 'nursery/shop.py',
    before: code`
      """The plants in our shop, and the signs on their pots."""

      from dataclasses import dataclass


      @dataclass(frozen=True)
      class Plant:
          sku: str
          name: str
          cents: int
          care: str = ""


      class Shop:
          def __init__(self, plants=()):
              self._plants = {plant.sku: plant for plant in plants}

          def find(self, sku):
              """The plant with this number, or None."""
              return self._plants.get(sku)

          def save(self, plant):
              """Add a plant, or replace the one with the same number."""
              self._plants[plant.sku] = plant


      def sign(plant):
          """The sign on the pot: the name, the price and the tip of our gardeners."""
          price = f"{plant.name} {plant.cents / 100:.2f}"
          return f"{price}\n{plant.care}" if plant.care else price
    `,
    after: code`
      """The plants in our shop, and the signs on their pots."""

      from dataclasses import dataclass


      @dataclass(frozen=True)
      class Plant:
          sku: str
          name: str
          cents: int
          care: str = ""


      class Shop:
          def __init__(self, plants=()):
              self._plants = {plant.sku: plant for plant in plants}

          def find(self, sku):
              """The plant with this number, or None."""
              return self._plants.get(sku)

          def save(self, plant):
              """Add a plant, or replace the one with the same number."""
              self._plants[plant.sku] = plant


      def sign(plant):
          """The sign on the pot: the name, the price and the tip of our gardeners."""
          price = f"{plant.name} {plant.cents / 100:.2f}"
          return f"{price}\n{plant.care}" if plant.care else price


      def import_prices(shop, price_list):
          """Save a price list, which has the sku, name and cents of each plant.

          Returns how many plants are new.
          """
          new = 0
          for row in price_list:
              known = shop.find(row["sku"])
              if known is None:
                  new += 1
              shop.save(Plant(row["sku"], row["name"], row["cents"]))
          return new
    `,
    tests: {
      path: 'tests/test_shop.py',
      text: code`
        from nursery.shop import Plant, Shop, import_prices

        PRICE_LIST = [
            {"sku": "LAV3", "name": "Lavender", "cents": 720},
            {"sku": "FIG1", "name": "Fig tree", "cents": 3400},
        ]


        def test_a_new_price():
            shop = Shop([Plant("LAV3", "Lavender", 690)])
            import_prices(shop, PRICE_LIST)
            assert shop.find("LAV3").cents == 720


        def test_new_plants_are_counted():
            shop = Shop([Plant("LAV3", "Lavender", 690)])
            assert import_prices(shop, PRICE_LIST) == 1
            assert shop.find("FIG1") == Plant("FIG1", "Fig tree", 3400)


        def test_a_plant_that_is_not_on_the_list():
            shop = Shop([Plant("OAK2", "Oak", 8900)])
            import_prices(shop, PRICE_LIST)
            assert shop.find("OAK2").cents == 8900
      `,
    },
    verdict: 'reject',
    culprit: 'shop.save(Plant(row["sku"], row["name"], row["cents"]))',
    proof: {
      setup: code`
        from nursery.shop import Plant, Shop, import_prices

        shop = Shop([Plant("LAV3", "Lavender", 690, care="Full sun, little water")])
        import_prices(shop, [{"sku": "LAV3", "name": "Lavender", "cents": 720}])
      `,
      call: 'shop.find("LAV3").care',
      want: "'Full sun, little water'",
      got: "''",
    },
    fix: [{ find: 'row["name"], row["cents"])', put: 'row["name"], row["cents"], known.care if known else "")' }],
    why: '`save` replaces the whole plant, and the new `Plant` is built from the three columns of the list. The care tip is not one of them, so it falls back to its default, an empty text. After the first night every plant on the list has lost its tip, and the gardeners can write them all again.',
    theme: 'data',
    rating: 1150,
  },
  {
    id: 'radio-guide-times',
    title: 'Put the radio guide in order',
    ask: 'The station sends us its shows in any order, with times such as `6:30 a.m.` and `12:15 p.m.`, always with minutes. The guide lists one day from midnight to midnight on a 24 hour clock, with times such as `06:30` and `12:15`.',
    claim: '`to_24_hours` rewrites a time, and `guide` sorts the shows by the result. Hours before ten get a leading zero.',
    path: 'radio/guide.py',
    before: code`
      """The radio guide: what is on today."""


      def heading(day):
          """The line above the guide, such as "Monday, June 1"."""
          return f"{day:%A, %B} {day.day}"


      def guide(shows):
          """(time, title) for every show, in the order the station sent them."""
          return [(show["time"], show["title"]) for show in shows]
    `,
    after: code`
      """The radio guide: what is on today."""


      def heading(day):
          """The line above the guide, such as "Monday, June 1"."""
          return f"{day:%A, %B} {day.day}"


      def to_24_hours(text):
          """A time the way the guide shows it: "6:30 p.m." becomes "18:30"."""
          clock, half = text.split()
          hour, minute = clock.split(":")
          hour = int(hour) % 12 + (12 if half == "p.m." else 0)
          return f"{hour:02}:{minute}"


      def guide(shows):
          """(time, title) for every show, from midnight to midnight."""
          return sorted((to_24_hours(show["time"]), show["title"]) for show in shows)
    `,
    tests: {
      path: 'tests/test_guide.py',
      text: code`
        from radio.guide import guide, to_24_hours


        def test_morning_and_evening():
            assert to_24_hours("6:30 a.m.") == "06:30"
            assert to_24_hours("11:05 p.m.") == "23:05"


        def test_shows_are_in_order():
            shows = [
                {"time": "8:00 p.m.", "title": "Jazz tonight"},
                {"time": "7:00 a.m.", "title": "Morning news"},
                {"time": "10:30 a.m.", "title": "Garden hour"},
            ]
            assert [title for _, title in guide(shows)] == ["Morning news", "Garden hour", "Jazz tonight"]
      `,
    },
    verdict: 'merge',
    proof: {
      setup: 'from radio.guide import to_24_hours',
      call: '[to_24_hours(time) for time in ("12:15 a.m.", "12:15 p.m.", "1:00 p.m.")]',
      want: "['00:15', '12:15', '13:00']",
      got: "['00:15', '12:15', '13:00']",
    },
    why: 'The `% 12` turns twelve into zero, which looks like a mistake and is just what twelve needs. The hour after midnight and the hour after noon are both called twelve, so 12:15 a.m. becomes 00:15, and 12:15 p.m. becomes zero plus twelve. The other hours are below twelve, and `% 12` leaves them alone.',
    theme: 'time',
    rating: 1000,
  },
  {
    id: 'expense-claim-typos',
    title: 'Let people correct their expense claims',
    ask: 'We pay an expense claim once a manager has approved the amount. People find typos in theirs and call finance about every one. Let them correct the text and the amount of their own claims themselves, right up to the payout.',
    claim: 'Added `correct`. People can change their own claims until they are paid. After that, and for the claims of others, it raises `NotAllowed`.',
    path: 'expenses/claims.py',
    before: code`
      """Expense claims, from the receipt to the payout. Names come from the session."""

      from collections import Counter
      from dataclasses import dataclass


      class NotAllowed(Exception):
          """The message is fit to show."""


      @dataclass
      class Claim:
          id: int
          person: str
          text: str
          cents: int
          approved_by: str | None = None
          paid: bool = False


      class Claims:
          def __init__(self, claims):
              self._claims = {claim.id: claim for claim in claims}

          def approve(self, claim_id, manager):
              """A manager has seen the claim and agrees to it."""
              claim = self._claims[claim_id]
              if claim.person == manager:
                  raise NotAllowed("Your own claims need another manager.")
              claim.approved_by = manager

          def pay_out(self):
              """Pay everything that is approved. Returns {person: cents}."""
              total = Counter()
              for claim in self._claims.values():
                  if claim.approved_by and not claim.paid:
                      claim.paid = True
                      total[claim.person] += claim.cents
              return dict(total)
    `,
    after: code`
      """Expense claims, from the receipt to the payout. Names come from the session."""

      from collections import Counter
      from dataclasses import dataclass


      class NotAllowed(Exception):
          """The message is fit to show."""


      @dataclass
      class Claim:
          id: int
          person: str
          text: str
          cents: int
          approved_by: str | None = None
          paid: bool = False


      class Claims:
          def __init__(self, claims):
              self._claims = {claim.id: claim for claim in claims}

          def correct(self, claim_id, person, text, cents):
              """Change a claim that has not been paid yet."""
              claim = self._claims[claim_id]
              if claim.person != person:
                  raise NotAllowed("This is not your claim.")
              if claim.paid:
                  raise NotAllowed("This claim has been paid.")
              claim.text = text
              claim.cents = cents

          def approve(self, claim_id, manager):
              """A manager has seen the claim and agrees to it."""
              claim = self._claims[claim_id]
              if claim.person == manager:
                  raise NotAllowed("Your own claims need another manager.")
              claim.approved_by = manager

          def pay_out(self):
              """Pay everything that is approved. Returns {person: cents}."""
              total = Counter()
              for claim in self._claims.values():
                  if claim.approved_by and not claim.paid:
                      claim.paid = True
                      total[claim.person] += claim.cents
              return dict(total)
    `,
    tests: {
      path: 'tests/test_claims.py',
      text: code`
        import pytest

        from expenses.claims import Claim, Claims, NotAllowed


        def test_the_corrected_amount_is_paid():
            claims = Claims([Claim(7, "ana", "Taxi", 45000)])
            claims.correct(7, "ana", "Taxi to the airport", 4500)
            claims.approve(7, "bo")
            assert claims.pay_out() == {"ana": 4500}


        def test_the_claim_of_somebody_else():
            claims = Claims([Claim(7, "ana", "Taxi", 4500)])
            with pytest.raises(NotAllowed):
                claims.correct(7, "cy", "Taxi", 0)


        def test_a_paid_claim_stays_as_it_is():
            claims = Claims([Claim(7, "ana", "Taxi", 4500)])
            claims.approve(7, "bo")
            claims.pay_out()
            with pytest.raises(NotAllowed):
                claims.correct(7, "ana", "Taxi", 9000)
      `,
    },
    verdict: 'reject',
    culprit: 'claim.cents = cents',
    also: ['claim.text = text', 'if claim.paid:'],
    proof: {
      setup: code`
        from expenses.claims import Claim, Claims

        claims = Claims([Claim(7, "ana", "Taxi to the airport", 4500)])
        claims.approve(7, manager="bo")
        claims.correct(7, "ana", "Taxi to the airport", 450000)
      `,
      call: 'claims.pay_out()',
      want: '{}',
      got: "{'ana': 450000}",
    },
    fix: [{ find: 'claim.cents = cents', put: 'claim.cents = cents\n        claim.approved_by = None' }],
    why: 'The approval stays on the claim when the amount changes. Ana gets a taxi for 45.00 approved, changes the claim to 4,500.00 and is paid that, and no manager has seen it. In the tests the correction comes before the approval, so they never notice.',
    theme: 'security',
    rating: 1300,
  },
  {
    id: 'shelter-same-person',
    title: 'Find people who are in our books twice',
    ask: 'The animal shelter has the same person in its books more than once. Two records belong together when they share an email address or a phone number. When a record shares its address with one and its number with another, all three are one person. A blank field says nothing.',
    claim: '`same_person` goes through the records once and returns the ids that belong together. Addresses are compared in lower case, and blank fields are left out.',
    path: 'shelter/people.py',
    before: code`
      """The people in our books: who adopts, who fosters, who gives money."""

      from dataclasses import dataclass


      @dataclass(frozen=True)
      class Record:
          """The form trims both contact fields and writes every number the same way."""

          id: int
          name: str
          email: str = ""
          phone: str = ""


      def mailing_list(records):
          """Every address once, for the newsletter."""
          return sorted({record.email.lower() for record in records if record.email})
    `,
    after: code`
      """The people in our books: who adopts, who fosters, who gives money."""

      from dataclasses import dataclass


      @dataclass(frozen=True)
      class Record:
          """The form trims both contact fields and writes every number the same way."""

          id: int
          name: str
          email: str = ""
          phone: str = ""


      def mailing_list(records):
          """Every address once, for the newsletter."""
          return sorted({record.email.lower() for record in records if record.email})


      def contacts(record):
          """The address and the number on a record, without the blank ones."""
          return {value for value in (record.email.lower(), record.phone) if value}


      def same_person(records):
          """The ids that belong together, one list per person."""
          people = []
          for record in records:
              keys, ids = contacts(record), [record.id]
              others = []
              for known, known_ids in people:
                  if keys & known:
                      keys |= known
                      ids += known_ids
                  else:
                      others.append((known, known_ids))
              people = [*others, (keys, ids)]
          return sorted(sorted(ids) for _, ids in people)
    `,
    tests: {
      path: 'tests/test_people.py',
      text: code`
        from shelter.people import Record, same_person


        def test_the_same_address():
            records = [
                Record(1, "Ana Ruiz", email="ana@mail.example"),
                Record(2, "Ben Cole", email="ben@mail.example"),
                Record(3, "A. Ruiz", email="Ana@mail.example"),
            ]
            assert same_person(records) == [[1, 3], [2]]


        def test_the_same_number():
            records = [Record(1, "Ana Ruiz", phone="5550142"), Record(2, "Ana", phone="5550142")]
            assert same_person(records) == [[1, 2]]


        def test_blank_fields():
            records = [Record(1, "Ana Ruiz"), Record(2, "Ben Cole"), Record(3, "Cy", phone="5550173")]
            assert same_person(records) == [[1], [2], [3]]
      `,
    },
    verdict: 'merge',
    proof: {
      setup: code`
        from shelter.people import Record, same_person

        records = [
            Record(1, "Ana Ruiz", email="ana@mail.example"),
            Record(2, "A. Ruiz", phone="5550142"),
            Record(3, "Ana", email="ana@mail.example", phone="5550142"),
        ]
      `,
      call: 'same_person(records)',
      want: '[[1, 2, 3]]',
      got: '[[1, 2, 3]]',
    },
    why: 'It looks as if one pass is not enough, because records 1 and 2 have nothing in common until record 3 comes along. But the inner loop does not stop at the first match. It takes in everybody who shares something with the new record, so 1 and 2 end up in one list with 3.',
    theme: 'data',
    rating: 1600,
  },
  {
    id: 'ship-last-position',
    title: 'Show every ship where it was last seen',
    ask: 'The map shows a ship where the last report that came in puts it, and some reports come in late. Show the position with the latest time instead.',
    claim: '`latest_positions` compares the times when a ship has more than one report, so the order they come in no longer matters. `dots` is as it was.',
    path: 'fleet/map.py',
    before: code`
      """Where our ships are.

      Stations on the coast report them in their local time, such as
      2026-05-04T09:30+02:00.
      """


      def latest_positions(reports):
          """{ship: report}, with the last report that came in for each ship."""
          return {report["ship"]: report for report in reports}


      def dots(reports):
          """(ship, latitude, longitude) for each dot on the map, by name."""
          latest = latest_positions(reports)
          return [(ship, latest[ship]["lat"], latest[ship]["lon"]) for ship in sorted(latest)]
    `,
    after: code`
      """Where our ships are.

      Stations on the coast report them in their local time, such as
      2026-05-04T09:30+02:00.
      """


      def latest_positions(reports):
          """{ship: report}, with the newest report of each ship."""
          latest = {}
          for report in reports:
              known = latest.get(report["ship"])
              if known is None or report["at"] > known["at"]:
                  latest[report["ship"]] = report
          return latest


      def dots(reports):
          """(ship, latitude, longitude) for each dot on the map, by name."""
          latest = latest_positions(reports)
          return [(ship, latest[ship]["lat"], latest[ship]["lon"]) for ship in sorted(latest)]
    `,
    tests: {
      path: 'tests/test_map.py',
      text: code`
        from fleet.map import dots


        def report(ship, at, lat, lon):
            return {"ship": ship, "at": at, "lat": lat, "lon": lon}


        def test_a_late_report_does_not_move_a_ship_back():
            reports = [
                report("Aurora", "2026-05-04T11:00+02:00", 52.4, 3.1),
                report("Aurora", "2026-05-04T09:30+01:00", 51.9, 4.0),
            ]
            assert dots(reports) == [("Aurora", 52.4, 3.1)]


        def test_one_dot_per_ship():
            reports = [
                report("Vela", "2026-05-04T08:15+02:00", 54.1, 7.9),
                report("Aurora", "2026-05-04T09:30+02:00", 51.9, 4.0),
                report("Vela", "2026-05-05T08:15+01:00", 55.0, 8.2),
            ]
            assert dots(reports) == [("Aurora", 51.9, 4.0), ("Vela", 55.0, 8.2)]
      `,
    },
    verdict: 'reject',
    culprit: 'if known is None or report["at"] > known["at"]:',
    proof: {
      setup: code`
        from fleet.map import latest_positions

        reports = [
            {"ship": "Aurora", "station": "Rotterdam", "at": "2026-05-04T09:30+02:00"},
            {"ship": "Aurora", "station": "Felixstowe", "at": "2026-05-04T09:10+01:00"},
        ]
      `,
      call: 'latest_positions(reports)["Aurora"]["station"]',
      want: "'Felixstowe'",
      got: "'Rotterdam'",
    },
    fix: [
      { find: '2026-05-04T09:30+02:00.\n"""', put: '2026-05-04T09:30+02:00.\n"""\n\nfrom datetime import datetime' },
      {
        find: 'report["at"] > known["at"]',
        put: 'datetime.fromisoformat(report["at"]) > datetime.fromisoformat(known["at"])',
      },
    ],
    why: 'The times are compared as text, and the offset at the end never gets a say. 9:30 in Rotterdam is 7:30 UTC and 9:10 in Felixstowe is 8:10, but as text 9:30 comes later, so the map keeps the Aurora in the place it left 40 minutes earlier. The tests have two offsets as well, but there the text comes out in the right order.',
    theme: 'time',
    rating: 1300,
  },
  {
    id: 'insurance-quote-limit',
    title: 'Count free quotes per visitor again',
    ask: 'Everybody gets 20 free quotes an hour, so that rivals cannot copy our whole price list. Since the site moved behind a load balancer, all visitors seem to have the same address and use up those 20 together. Count them per visitor again.',
    claim: 'The limit goes by the address in `X-Forwarded-For` now, not by `peer`. The number of quotes and the hour work as before.',
    path: 'insurance/quote_limit.py',
    before: code`
      """Quotes are free, but nobody gets the whole price list."""

      from collections import Counter

      PER_HOUR = 20


      class QuoteLimit:
          def __init__(self):
              self._hour = None
              self._given = Counter()

          def allow(self, request, hour):
              """Whether this visitor gets another quote in this hour."""
              if hour != self._hour:
                  self._hour, self._given = hour, Counter()
              if self._given[request.peer] >= PER_HOUR:
                  return False
              self._given[request.peer] += 1
              return True
    `,
    after: code`
      """Quotes are free, but nobody gets the whole price list."""

      from collections import Counter

      PER_HOUR = 20


      def visitor(request):
          """The address of whoever sent the request."""
          return request.headers["X-Forwarded-For"].split(",")[-1].strip()


      class QuoteLimit:
          def __init__(self):
              self._hour = None
              self._given = Counter()

          def allow(self, request, hour):
              """Whether this visitor gets another quote in this hour."""
              if hour != self._hour:
                  self._hour, self._given = hour, Counter()
              address = visitor(request)
              if self._given[address] >= PER_HOUR:
                  return False
              self._given[address] += 1
              return True
    `,
    context: {
      path: 'web/request.py',
      text: code`
        from dataclasses import dataclass


        @dataclass(frozen=True)
        class Request:
            """One request, as our load balancer hands it over. Every request comes through it.

            The balancer writes the address that called it at the end of
            X-Forwarded-For, after a comma if the client sent that header itself.
            """

            peer: str
            headers: dict[str, str]
      `,
    },
    tests: {
      path: 'tests/test_quote_limit.py',
      text: code`
        from insurance.quote_limit import QuoteLimit
        from web.request import Request


        def quotes(limit, address, count, hour=9):
            request = Request("10.0.0.2", {"X-Forwarded-For": address})
            return sum(limit.allow(request, hour) for _ in range(count))


        def test_twenty_an_hour():
            limit = QuoteLimit()
            assert quotes(limit, "203.0.113.9", 25) == 20
            assert quotes(limit, "203.0.113.9", 25, hour=10) == 20


        def test_visitors_do_not_share():
            limit = QuoteLimit()
            quotes(limit, "203.0.113.9", 20)
            assert quotes(limit, "203.0.113.80", 5) == 5
      `,
    },
    verdict: 'merge',
    proof: {
      setup: code`
        from insurance.quote_limit import QuoteLimit
        from web.request import Request

        def quotes_for_a_rival(requests):
            """Every request claims to come from somewhere else."""
            limit = QuoteLimit()
            headers = [f"198.51.100.{number}, 203.0.113.9" for number in range(requests)]
            sent = [Request("10.0.0.2", {"X-Forwarded-For": header}) for header in headers]
            return sum(limit.allow(request, hour=9) for request in sent)
      `,
      call: 'quotes_for_a_rival(requests=100)',
      want: '20',
      got: '20',
    },
    why: 'Most code takes the first address in `X-Forwarded-For`, so `[-1]` looks like the wrong end. But a client can send that header itself, with anything in it, and only the last entry comes from our balancer. A rival who makes up a new address for every request is still one visitor and gets 20 quotes.',
    theme: 'security',
    rating: 1400,
  },
  {
    id: 'flood-warnings',
    title: 'Warn about the highest water of the day',
    ask: 'A flood warning only looks at the last reading, so nobody hears about a wave that passes at night. Warn a town when the river was over its limit at any time in the last 24 hours, and say how high it got. A gauge sends `?` for an hour it has missed, and that hour does not count.',
    claim: 'Added `highest`. `warnings` compares that level with the limit, and the line for the town says how high the water got.',
    path: 'river/warnings.py',
    before: code`
      """Flood warnings for the towns along the river."""

      import math
      from dataclasses import dataclass


      @dataclass(frozen=True)
      class Gauge:
          town: str
          limit: float
          levels: list[float]
          """In meters, one for each of the last 24 hours, the oldest first."""


      def read_levels(line):
          """The levels in a line from a gauge, such as "1.92 1.95 ? 2.01"."""
          return [math.nan if cell == "?" else float(cell) for cell in line.split()]


      def warnings(gauges):
          """A line for each town where the river is over its limit now."""
          return [f"{gauge.town}: flood" for gauge in gauges if gauge.levels[-1] > gauge.limit]
    `,
    after: code`
      """Flood warnings for the towns along the river."""

      import math
      from dataclasses import dataclass


      @dataclass(frozen=True)
      class Gauge:
          town: str
          limit: float
          levels: list[float]
          """In meters, one for each of the last 24 hours, the oldest first."""


      def read_levels(line):
          """The levels in a line from a gauge, such as "1.92 1.95 ? 2.01"."""
          return [math.nan if cell == "?" else float(cell) for cell in line.split()]


      def highest(levels):
          """The highest level of the last 24 hours."""
          return max(levels)


      def warnings(gauges):
          """A line for each town where the river was over its limit in the last 24 hours."""
          lines = []
          for gauge in gauges:
              level = highest(gauge.levels)
              if level > gauge.limit:
                  lines.append(f"{gauge.town}: flood, up to {level:.2f} m")
          return lines
    `,
    tests: {
      path: 'tests/test_warnings.py',
      text: code`
        from river.warnings import Gauge, read_levels, warnings


        def gauge(line):
            return Gauge("Aboyne", 4.0, read_levels(line))


        def test_a_wave_in_the_night():
            assert warnings([gauge("2.10 4.60 3.20")]) == ["Aboyne: flood, up to 4.60 m"]


        def test_a_quiet_day():
            assert warnings([gauge("2.10 2.20 2.10")]) == []


        def test_an_hour_without_a_reading():
            assert warnings([gauge("2.10 ? 4.60 3.20")]) == ["Aboyne: flood, up to 4.60 m"]
            assert warnings([gauge("2.10 ? 2.20")]) == []
      `,
    },
    verdict: 'reject',
    culprit: 'return max(levels)',
    also: ['level = highest(gauge.levels)', 'if level > gauge.limit:'],
    proof: {
      setup: code`
        from river.warnings import Gauge, read_levels, warnings

        levels = read_levels("? 4.60 3.90")
      `,
      call: 'warnings([Gauge("Aboyne", 4.0, levels)])',
      want: "['Aboyne: flood, up to 4.60 m']",
      got: '[]',
    },
    fix: [{ find: 'max(levels)', put: 'max((level for level in levels if not math.isnan(level)), default=0)' }],
    why: 'A missed hour is read as `nan`, and no number counts as larger than that. `max` starts with the first value, so when the oldest hour is the missing one, the highest level is `nan`, `nan > 4.0` is false, and Aboyne hears nothing with the water at 4.60. In the test the gap is in the middle, where `max` steps over it.',
    theme: 'data',
    rating: 1700,
  },
  {
    id: 'dry-cleaner-lockers',
    title: 'Let customers pick up dry cleaning at night',
    ask: 'Let customers of the dry cleaner pick up their clothes at night, from a wall of lockers. They type the number of their order and the last four digits of their phone number. Order numbers go up by one and are easy to guess, so the digits have to be right.',
    claim: 'Added `open`, which returns the locker and takes the order off the list. Wrong digits look the same as an order that does not exist.',
    path: 'laundry/lockers.py',
    before: code`
      """The lockers outside the shop, with clothes that are ready."""

      from dataclasses import dataclass


      @dataclass(frozen=True)
      class Order:
          number: int
          phone: str
          locker: int


      class Lockers:
          def __init__(self, orders):
              self._orders = {order.number: order for order in orders}

          def waiting(self):
              """The orders that nobody has picked up yet, the oldest first."""
              return sorted(self._orders)
    `,
    after: code`
      """The lockers outside the shop, with clothes that are ready."""

      from dataclasses import dataclass


      class NoMatch(Exception):
          """The number and the digits do not go together."""


      @dataclass(frozen=True)
      class Order:
          number: int
          phone: str
          locker: int


      class Lockers:
          def __init__(self, orders):
              self._orders = {order.number: order for order in orders}

          def open(self, number, digits):
              """The locker to open for a customer. Raises NoMatch."""
              order = self._orders.get(number)
              if order is None or not order.phone.endswith(digits):
                  raise NoMatch(number)
              del self._orders[number]
              return order.locker

          def waiting(self):
              """The orders that nobody has picked up yet, the oldest first."""
              return sorted(self._orders)
    `,
    tests: {
      path: 'tests/test_lockers.py',
      text: code`
        import pytest

        from laundry.lockers import Lockers, NoMatch, Order


        def wall():
            return Lockers([Order(4120, "+15550100142", 17), Order(4121, "+447700900173", 3)])


        def test_the_right_digits():
            lockers = wall()
            assert lockers.open(4120, "0142") == 17
            assert lockers.waiting() == [4121]


        def test_the_digits_of_another_customer():
            with pytest.raises(NoMatch):
                wall().open(4120, "0173")


        def test_an_order_that_does_not_exist():
            with pytest.raises(NoMatch):
                wall().open(9999, "0142")
      `,
    },
    verdict: 'reject',
    culprit: 'if order is None or not order.phone.endswith(digits):',
    proof: {
      setup: code`
        from laundry.lockers import Lockers, Order

        lockers = Lockers([Order(4120, "+15550100142", locker=17)])
      `,
      call: 'lockers.open(4120, digits="")',
      want: 'raises NoMatch',
      got: '17',
    },
    fix: [{ find: 'not order.phone.endswith(digits)', put: 'digits != order.phone[-4:]' }],
    why: 'Every text ends with the empty text, so with nothing typed in `endswith` says yes. Whoever tries a few order numbers and leaves the digits blank walks off with the clothes of a stranger. The tests always type four digits.',
    theme: 'security',
    rating: 1150,
  },
  {
    id: 'young-driver-fee',
    title: 'Charge young drivers a fee per day',
    ask: 'Nobody under 21 gets a car, and drivers under 25 pay 15.00 more per day. What counts is the age on the day of pickup. Somebody born on February 29 turns a year older on March 1 when the year has no February 29.',
    claim: '`age_on` gives the age on a day, and `quote` uses it for the minimum age and for the fee. Prices stay in whole cents.',
    path: 'rental/quote.py',
    before: code`
      """What it costs to rent a car."""

      from dataclasses import dataclass


      @dataclass(frozen=True)
      class Car:
          model: str
          cents_per_day: int


      def quote(car, days):
          """The price of a rental in cents."""
          return car.cents_per_day * days
    `,
    after: code`
      """What it costs to rent a car."""

      from dataclasses import dataclass

      YOUNG_DRIVER = 1500  # cents per day


      class TooYoung(Exception):
          """Nobody under 21 gets a car."""


      @dataclass(frozen=True)
      class Car:
          model: str
          cents_per_day: int


      def age_on(day, born):
          """How old somebody is on a day."""
          return day.year - born.year - ((day.month, day.day) < (born.month, born.day))


      def quote(car, days, pickup, born):
          """The price of a rental in cents, for a driver born on \`born\`."""
          age = age_on(pickup, born)
          if age < 21:
              raise TooYoung
          fee = YOUNG_DRIVER if age < 25 else 0
          return (car.cents_per_day + fee) * days
    `,
    tests: {
      path: 'tests/test_quote.py',
      text: code`
        from datetime import date

        import pytest

        from rental.quote import Car, TooYoung, quote

        CAR = Car("Fiat 500", 4000)
        PICKUP = date(2026, 7, 10)


        def test_a_young_driver_pays_the_fee():
            assert quote(CAR, 3, PICKUP, born=date(2003, 2, 1)) == 16500


        def test_no_fee_from_25_on():
            assert quote(CAR, 3, PICKUP, born=date(1988, 11, 30)) == 12000


        def test_no_car_under_21():
            with pytest.raises(TooYoung):
                quote(CAR, 3, PICKUP, born=date(2006, 12, 24))
      `,
    },
    verdict: 'merge',
    proof: {
      setup: code`
        from datetime import date
        from rental.quote import age_on

        leap_day = date(2004, 2, 29)
      `,
      call: '[age_on(day, leap_day) for day in (date(2025, 2, 28), date(2025, 3, 1))]',
      want: '[20, 21]',
      got: '[20, 21]',
    },
    why: 'Subtracting a comparison looks like a slip. In Python `True` counts as 1, so one year comes off as long as the birthday is still ahead. The pairs go by the month and then by the day, and `(2, 28) < (2, 29)` still holds, so somebody born on a leap day turns 21 on March 1, as asked.',
    theme: 'time',
    rating: 1150,
  },
  {
    id: 'attendee-list-upload',
    title: 'Let organizers upload their attendee list',
    ask: 'Let conference organizers upload their attendee list, so that we can print the badges. It is a CSV file in UTF-8, with commas and the columns `name` and `company`. Excel puts an invisible mark in front of the text and Google Sheets does not, and both have to work.',
    claim: 'Added `read_attendees`. It takes the file as bytes, reads the rows with `csv.DictReader` and returns an `Attendee` for each.',
    path: 'conference/attendees.py',
    before: code`
      """The people who come to a conference."""

      from dataclasses import dataclass


      @dataclass(frozen=True)
      class Attendee:
          name: str
          company: str


      def badge(attendee):
          """The text on a badge: the name in capitals, the company below it."""
          return f"{attendee.name.upper()}\n{attendee.company}"
    `,
    after: code`
      """The people who come to a conference."""

      import csv
      import io
      from dataclasses import dataclass


      @dataclass(frozen=True)
      class Attendee:
          name: str
          company: str


      def read_attendees(upload):
          """Everybody in an uploaded CSV file. \`upload\` is the file as bytes."""
          text = upload.decode("utf-8-sig")
          rows = csv.DictReader(io.StringIO(text, newline=""))
          return [Attendee(row["name"], row["company"]) for row in rows]


      def badge(attendee):
          """The text on a badge: the name in capitals, the company below it."""
          return f"{attendee.name.upper()}\n{attendee.company}"
    `,
    tests: {
      path: 'tests/test_attendees.py',
      text: code`
        from conference.attendees import Attendee, badge, read_attendees

        EXCEL = b"\xef\xbb\xbfname,company\r\nAna Ruiz,Northwind\r\nBen Cole,Tidewater\r\n"


        def test_a_file_from_excel():
            assert read_attendees(EXCEL) == [
                Attendee("Ana Ruiz", "Northwind"),
                Attendee("Ben Cole", "Tidewater"),
            ]


        def test_a_badge_for_the_first_row():
            assert badge(read_attendees(EXCEL)[0]) == "ANA RUIZ\nNorthwind"
      `,
    },
    verdict: 'merge',
    proof: {
      setup: code`
        from conference.attendees import read_attendees

        google_sheets = b"name,company\r\nAna Ruiz,Northwind\r\n"
      `,
      call: 'read_attendees(google_sheets)',
      want: "[Attendee(name='Ana Ruiz', company='Northwind')]",
      got: "[Attendee(name='Ana Ruiz', company='Northwind')]",
    },
    why: 'The name `utf-8-sig` sounds as if every file needs the mark, so that one from Google Sheets would fail or lose its first letters. Python skips the mark when it is there and reads on as usual when it is not. With plain `utf-8` the first column of an Excel file would not be called `name`, and the upload would fail.',
    theme: 'data',
    rating: 1200,
  },
  {
    id: 'yoga-calendar-feed',
    title: 'Offer the weekly classes as a calendar feed',
    ask: 'Members want our weekly online classes in their own calendar. Make an entry for every class, with the times in UTC, because that is what calendar files use. The studio is in Berlin, and a class starts at the same time every week.',
    claim: 'Added `entries`, which gives the start, the end and the title of every class, and `stamp`, which writes a time the way calendar files do. Berlin time comes from `berlin.py`.',
    path: 'studio/feed.py',
    before: code`
      """The online classes of the studio."""

      from dataclasses import dataclass
      from datetime import date, time


      @dataclass(frozen=True)
      class Course:
          """A class that meets once a week. \`starts\` is the time in Berlin."""

          title: str
          first_day: date
          starts: time
          minutes: int
          weeks: int
    `,
    after: code`
      """The online classes of the studio."""

      from dataclasses import dataclass
      from datetime import UTC, date, datetime, time, timedelta

      from studio.berlin import BERLIN

      WEEK = timedelta(weeks=1)


      @dataclass(frozen=True)
      class Course:
          """A class that meets once a week. \`starts\` is the time in Berlin."""

          title: str
          first_day: date
          starts: time
          minutes: int
          weeks: int


      def stamp(moment):
          """A moment the way calendar files write it, such as 20260504T160000Z."""
          return moment.strftime("%Y%m%dT%H%M%SZ")


      def entries(course):
          """(start, end, title) for every class of a course, in UTC."""
          first = datetime.combine(course.first_day, course.starts, BERLIN).astimezone(UTC)
          length = timedelta(minutes=course.minutes)
          starts = [first + number * WEEK for number in range(course.weeks)]
          return [(stamp(start), stamp(start + length), course.title) for start in starts]
    `,
    context: {
      path: 'studio/berlin.py',
      text: code`
        """The time in Berlin, written out because the server has no zone data."""

        from datetime import datetime, timedelta, tzinfo

        HOUR = timedelta(hours=1)


        def last_sunday(year, month):
            """One in the morning on the last Sunday of a month that has 31 days."""
            last = datetime(year, month, 31, 1)
            return last - timedelta(days=last.isoweekday() % 7)


        class Berlin(tzinfo):
            def dst(self, when):
                utc = when.replace(tzinfo=None) - HOUR
                summer = last_sunday(when.year, 3) <= utc < last_sunday(when.year, 10)
                return HOUR if summer else 0 * HOUR

            def utcoffset(self, when):
                return HOUR + self.dst(when)

            def tzname(self, when):
                return "CEST" if self.dst(when) else "CET"


        BERLIN = Berlin()
      `,
    },
    tests: {
      path: 'tests/test_feed.py',
      text: code`
        from datetime import date, time

        from studio.feed import Course, entries


        def test_two_weeks_of_a_morning_class():
            course = Course("Morning flow", date(2026, 6, 1), time(8, 30), minutes=60, weeks=2)
            assert entries(course) == [
                ("20260601T063000Z", "20260601T073000Z", "Morning flow"),
                ("20260608T063000Z", "20260608T073000Z", "Morning flow"),
            ]


        def test_a_single_evening():
            course = Course("Slow yoga", date(2026, 1, 12), time(18), minutes=75, weeks=1)
            assert entries(course) == [("20260112T170000Z", "20260112T181500Z", "Slow yoga")]
      `,
    },
    verdict: 'reject',
    culprit: 'starts = [first + number * WEEK for number in range(course.weeks)]',
    also: ['first = datetime.combine(course.first_day, course.starts, BERLIN).astimezone(UTC)'],
    proof: {
      setup: code`
        from datetime import date, time
        from studio.feed import Course, entries

        course = Course("Slow yoga", date(2026, 3, 23), time(18), minutes=75, weeks=2)
      `,
      call: '[start for start, end, title in entries(course)]',
      want: "['20260323T170000Z', '20260330T160000Z']",
      got: "['20260323T170000Z', '20260330T170000Z']",
    },
    fix: [
      { find: 'BERLIN).astimezone(UTC)', put: 'BERLIN)' },
      { find: '[first + number * WEEK for', put: '[(first + number * WEEK).astimezone(UTC) for' },
    ],
    why: 'The first class is turned into UTC, and the weeks are added there. UTC has no summer time, so after the clocks change on March 29 the class is still listed at 17:00 UTC, which by then is 19:00 in Berlin, and whoever goes by the feed comes an hour late. Neither test runs across a change of the clocks.',
    theme: 'time',
    rating: 1500,
  },
  {
    id: 'lost-password-page',
    title: 'Stop telling strangers who has an account',
    ask: 'Type an address into the lost password page of our dating site, and it tells you whether that person is a member. People look up their partners that way. The page must not give that away.',
    claim: '`send_link` has one text for everybody now, and `UnknownAddress` is gone. The link still goes to the address on the account.',
    path: 'dating/lost_password.py',
    before: code`
      """A way back in for members who lost their password."""


      class UnknownAddress(Exception):
          """The page says that there is no such member."""


      class LostPassword:
          """\`outbox\` sends its mail in the background."""

          def __init__(self, accounts, outbox, new_token):
              self._accounts = accounts
              self._outbox = outbox
              self._new_token = new_token

          def send_link(self, email):
              """Mail a link that signs a member in. Returns the text for the page."""
              account = self._accounts.find(email)
              if account is None:
                  raise UnknownAddress(email)
              self._outbox.add(account.email, self._link(account))
              return f"We sent a link to {account.email}."

          def _link(self, account):
              return f"https://hearts.example/in/{self._new_token(account.id)}"
    `,
    after: code`
      """A way back in for members who lost their password."""


      class LostPassword:
          """\`outbox\` sends its mail in the background."""

          def __init__(self, accounts, outbox, new_token):
              self._accounts = accounts
              self._outbox = outbox
              self._new_token = new_token

          def send_link(self, email):
              """Mail a link that signs a member in. Returns the text for the page."""
              account = self._accounts.find(email)
              if account is not None:
                  email = account.email
                  self._outbox.add(email, self._link(account))
              return f"If {email} has an account, a link is on its way."

          def _link(self, account):
              return f"https://hearts.example/in/{self._new_token(account.id)}"
    `,
    context: {
      path: 'dating/accounts.py',
      text: code`
        from dataclasses import dataclass


        @dataclass(frozen=True)
        class Account:
            id: int
            email: str


        class Accounts:
            """Everybody on the site."""

            def __init__(self, accounts):
                self._by_email = {account.email.lower(): account for account in accounts}

            def find(self, email):
                """The account with this address, or None."""
                return self._by_email.get(email.strip().lower())
      `,
    },
    tests: {
      path: 'tests/test_lost_password.py',
      text: code`
        from dating.accounts import Account, Accounts
        from dating.lost_password import LostPassword


        class Outbox:
            def __init__(self):
                self.mail = []

            def add(self, email, link):
                self.mail.append((email, link))


        def test_a_member_gets_a_link():
            outbox = Outbox()
            page = LostPassword(Accounts([Account(4, "ana@mail.example")]), outbox, lambda id: f"t{id}")
            text = page.send_link("ana@mail.example")
            assert text == "If ana@mail.example has an account, a link is on its way."
            assert outbox.mail == [("ana@mail.example", "https://hearts.example/in/t4")]


        def test_a_stranger_reads_the_same():
            outbox = Outbox()
            page = LostPassword(Accounts([Account(4, "ana@mail.example")]), outbox, lambda id: f"t{id}")
            text = page.send_link("zoe@mail.example")
            assert text == "If zoe@mail.example has an account, a link is on its way."
            assert outbox.mail == []
      `,
    },
    verdict: 'reject',
    culprit: 'email = account.email',
    also: ['return f"If {email} has an account, a link is on its way."'],
    proof: {
      setup: code`
        from dating.accounts import Account, Accounts
        from dating.lost_password import LostPassword

        class Outbox:
            def add(self, email, link):
                pass

        def text_for(typed, members):
            return LostPassword(Accounts(members), Outbox(), str).send_link(typed)

        ana, typed = Account(4, "ana@mail.example"), "ANA@mail.example"
      `,
      call: 'text_for(typed, members=[ana]) == text_for(typed, members=[])',
      want: 'True',
      got: 'False',
    },
    fix: [
      {
        find: '            email = account.email\n            self._outbox.add(email, self._link(account))',
        put: '            self._outbox.add(account.email, self._link(account))',
      },
    ],
    why: 'With an account, `email` is replaced by the address on file, and the text repeats that one. Somebody who types `ANA@mail.example` reads it back in small letters when Ana is a member, and in capitals when she is not. The page still tells, only more quietly.',
    theme: 'security',
    rating: 1800,
  },
]
