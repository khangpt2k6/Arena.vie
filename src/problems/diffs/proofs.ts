import { code } from './types'
import type { DiffPuzzle } from './types'

/** Tests that can or cannot fail, what the standard library really promises, and doing what was asked. */
export const proofs: DiffPuzzle[] = [
  {
    id: 'fuel-prices-decimal',
    title: 'Keep fuel prices exact',
    ask: 'Some receipts are a cent short, because the prices of a station go through a float on their way in. A price has to count with exactly the digits in the file, always three after the point, like `{"prices": {"diesel": 1.819}}`.',
    claim: '`read_prices` makes a `Decimal` of every price while it reads the file, so `amount_due` can multiply right away. The rounding is the same as before.',
    path: 'fuel/pump.py',
    before: code`
      """Prices at the pump, and what a customer pays."""

      import json
      from decimal import ROUND_HALF_UP, Decimal

      CENT = Decimal("0.01")


      def read_prices(text):
          """The price of a liter by fuel, from the file of a station."""
          return json.loads(text)["prices"]


      def amount_due(prices, fuel, liters):
          """What to pay, with half a cent going up. \`liters\` is a Decimal."""
          total = Decimal(prices[fuel]) * liters
          return total.quantize(CENT, rounding=ROUND_HALF_UP)


      def receipt(prices, fuel, liters):
          """The line on the receipt."""
          return f"{liters} liters of {fuel}: {amount_due(prices, fuel, liters)}"
    `,
    after: code`
      """Prices at the pump, and what a customer pays."""

      import json
      from decimal import ROUND_HALF_UP, Decimal

      CENT = Decimal("0.01")


      def read_prices(text):
          """The price of a liter by fuel, from the file of a station."""
          return json.loads(text, parse_float=Decimal)["prices"]


      def amount_due(prices, fuel, liters):
          """What to pay, with half a cent going up. \`liters\` is a Decimal."""
          total = prices[fuel] * liters
          return total.quantize(CENT, rounding=ROUND_HALF_UP)


      def receipt(prices, fuel, liters):
          """The line on the receipt."""
          return f"{liters} liters of {fuel}: {amount_due(prices, fuel, liters)}"
    `,
    tests: {
      path: 'tests/test_pump.py',
      text: code`
        from decimal import Decimal

        from fuel.pump import amount_due, read_prices, receipt

        PRICES = read_prices('{"prices": {"diesel": 1.819, "regular": 1.709}}')


        def test_amount_due():
            assert amount_due(PRICES, "diesel", Decimal("40")) == Decimal("72.76")


        def test_receipt():
            assert receipt(PRICES, "regular", Decimal("31.25")) == "31.25 liters of regular: 53.41"
      `,
    },
    verdict: 'merge',
    proof: {
      setup: code`
        from decimal import Decimal
        from fuel.pump import amount_due, read_prices

        prices = read_prices('{"prices": {"diesel": 1.819}}')
      `,
      call: 'str(amount_due(prices, "diesel", Decimal(5)))',
      want: "'9.10'",
      got: "'9.10'",
    },
    why: 'It looks as if the float is still there, only one function earlier. But `json` gives `parse_float` the text from the file, `"1.819"`, so no float is ever made. Five liters come to exactly 9.095, which goes up to 9.10. With the float it was a hair less, and the receipt said 9.09.',
    theme: 'library',
    rating: 1300,
  },
  {
    id: 'campsite-season-end',
    title: 'Test that the campsite takes no late arrivals',
    ask: 'The campsite is open from May 1 to September 30, but the booking page took arrivals after the last day. That is fixed. Add a test that fails when it happens again.',
    claim: 'Added two tests for the end of the season, built like the two for the first day: one arrival that is fine, and one that has to raise `ValueError`.',
    path: 'tests/test_season.py',
    before: code`
      """The days on which somebody can arrive."""

      from datetime import date

      import pytest

      from camp.bookings import book


      def test_first_day():
          assert book("A12", date(2026, 5, 1), nights=2)["arrival"] == date(2026, 5, 1)


      def test_the_day_before_is_too_early():
          with pytest.raises(ValueError):
              book("A12", date(2026, 4, 30), nights=2)
    `,
    after: code`
      """The days on which somebody can arrive."""

      from datetime import date

      import pytest

      from camp.bookings import book


      def test_first_day():
          assert book("A12", date(2026, 5, 1), nights=2)["arrival"] == date(2026, 5, 1)


      def test_the_day_before_is_too_early():
          with pytest.raises(ValueError):
              book("A12", date(2026, 4, 30), nights=2)


      def test_last_day():
          assert book("A12", date(2026, 9, 30), nights=2)["arrival"] == date(2026, 9, 30)


      def test_the_day_after_is_too_late():
          with pytest.raises(ValueError):
              book("A12", date(2026, 9, 31), nights=2)
    `,
    context: {
      path: 'camp/bookings.py',
      text: code`
        """Bookings for the campsite at the lake."""

        from datetime import timedelta

        # Month and day of the first and the last arrival.
        OPENS = (5, 1)
        CLOSES = (9, 30)


        def book(pitch, arrival, nights):
            """A booking for one pitch. Raises ValueError when it cannot be made."""
            if nights < 1:
                raise ValueError("a stay is one night or more")
            if not OPENS <= (arrival.month, arrival.day) <= CLOSES:
                raise ValueError("the campsite is closed on that day")
            return {"pitch": pitch, "arrival": arrival, "departure": arrival + timedelta(days=nights)}
      `,
    },
    tests: {
      path: 'tests/test_stays.py',
      text: code`
        from datetime import date

        import pytest

        from camp.bookings import book


        def test_departure():
            assert book("A12", date(2026, 7, 30), nights=3)["departure"] == date(2026, 8, 2)


        def test_a_stay_of_no_nights():
            with pytest.raises(ValueError):
                book("A12", date(2026, 7, 30), nights=0)
      `,
    },
    verdict: 'reject',
    culprit: 'book("A12", date(2026, 9, 31), nights=2)',
    proof: {
      setup: code`
        from camp import bookings
        from tests.test_season import test_the_day_after_is_too_late

        bookings.CLOSES = (12, 31)  # no last day, as before the fix

        def catches(test):
            try:
                test()
            except Exception:
                return True
            return False
      `,
      call: 'catches(test_the_day_after_is_too_late)',
      want: 'True',
      got: 'False',
    },
    fix: [{ find: 'date(2026, 9, 31)', put: 'date(2026, 10, 1)' }],
    why: 'September has 30 days, so `date(2026, 9, 31)` raises a `ValueError` of its own. `book` is never called, and `raises` is happy with any `ValueError`. With the old code back, somebody can book a pitch for October and every test still passes.',
    theme: 'tests',
    rating: 1300,
  },
  {
    id: 'movie-database-address',
    title: 'Read the address of the movie database from the settings',
    ask: 'The address of the movie database is written into the code, so a laptop asks the live one. Take it from the settings, which have it for both. The live site has to request the same addresses as before.',
    claim: 'Both requests go through the new `_ask`, which joins the address in the settings with the path. The address is no longer in this file.',
    path: 'movies/catalog.py',
    before: code`
      """What the site shows about a movie."""

      from urllib.parse import urljoin


      class Catalog:
          def __init__(self, get, settings):
              self._get = get
              self._settings = settings

          def poster(self, movie):
              """The address of the poster of a movie."""
              return urljoin(self._settings.POSTERS, f"large/{movie}.jpg")

          def details(self, movie):
              """The title, the director and the length of a movie."""
              return self._get(f"https://api.moviebase.example/v2/movies/{movie}")

          def reviews(self, movie):
              """What the critics wrote about a movie."""
              return self._get(f"https://api.moviebase.example/v2/movies/{movie}/reviews")
    `,
    after: code`
      """What the site shows about a movie."""

      from urllib.parse import urljoin


      class Catalog:
          def __init__(self, get, settings):
              self._get = get
              self._settings = settings

          def _ask(self, path):
              """The answer of the movie database to one request."""
              return self._get(urljoin(self._settings.DATABASE, path))

          def poster(self, movie):
              """The address of the poster of a movie."""
              return urljoin(self._settings.POSTERS, f"large/{movie}.jpg")

          def details(self, movie):
              """The title, the director and the length of a movie."""
              return self._ask(f"movies/{movie}")

          def reviews(self, movie):
              """What the critics wrote about a movie."""
              return self._ask(f"movies/{movie}/reviews")
    `,
    context: {
      path: 'movies/settings.py',
      text: code`
        """Where the site finds everything."""


        class Live:
            DATABASE = "https://api.moviebase.example/v2"
            POSTERS = "https://posters.moviebase.example"


        class Laptop:
            DATABASE = "http://localhost:8040"
            POSTERS = "http://localhost:8041"
      `,
    },
    tests: {
      path: 'tests/test_catalog.py',
      text: code`
        from movies.catalog import Catalog
        from movies.settings import Laptop

        # Each answer is the address that was asked for.
        catalog = Catalog(get=lambda address: address, settings=Laptop)


        def test_details():
            assert catalog.details(417) == "http://localhost:8040/movies/417"


        def test_reviews():
            assert catalog.reviews(417) == "http://localhost:8040/movies/417/reviews"


        def test_poster():
            assert catalog.poster(417) == "http://localhost:8041/large/417.jpg"
      `,
    },
    verdict: 'reject',
    culprit: 'return self._get(urljoin(self._settings.DATABASE, path))',
    proof: {
      setup: code`
        from movies.catalog import Catalog
        from movies.settings import Live

        site = Catalog(get=lambda address: address, settings=Live)
      `,
      call: 'site.details(417)',
      want: "'https://api.moviebase.example/v2/movies/417'",
      got: "'https://api.moviebase.example/movies/417'",
    },
    fix: [{ find: 'urljoin(self._settings.DATABASE, path)', put: 'f"{self._settings.DATABASE}/{path}"' }],
    why: '`urljoin` works like a link on a web page: when the address does not end in a slash, its last part is replaced. On the live site `/v2` is gone, and the page of every movie stays empty. The address on a laptop has no path to lose, and neither does the one for the posters.',
    theme: 'library',
    rating: 1300,
  },
  {
    id: 'floor-plan-copies',
    title: 'Let people duplicate a floor plan',
    ask: 'Let people duplicate a floor plan and try things out in the copy: move a wall, rename a room, add another one. The original stays as it is, and the copy has to work like any other plan.',
    claim: 'Added `duplicate`. It makes deep copies of the rooms and their walls, and puts the new owner and a new name on the plan.',
    path: 'planner/plan.py',
    before: code`
      """Floor plans that people draw on our site."""

      from dataclasses import dataclass


      @dataclass
      class Wall:
          """In centimeters. A wall between two rooms is in the list of both."""

          x: int
          y: int
          length: int


      @dataclass
      class Room:
          name: str
          walls: list[Wall]


      @dataclass
      class Plan:
          name: str
          owner: str
          rooms: list[Room]


      def blank(name, owner):
          """A plan with nothing in it."""
          return Plan(name, owner, rooms=[])
    `,
    after: code`
      """Floor plans that people draw on our site."""

      import copy
      from dataclasses import dataclass


      @dataclass
      class Wall:
          """In centimeters. A wall between two rooms is in the list of both."""

          x: int
          y: int
          length: int


      @dataclass
      class Room:
          name: str
          walls: list[Wall]


      @dataclass
      class Plan:
          name: str
          owner: str
          rooms: list[Room]


      def blank(name, owner):
          """A plan with nothing in it."""
          return Plan(name, owner, rooms=[])


      def duplicate(plan, owner):
          """A copy of \`plan\` that \`owner\` can change without touching the original."""
          return Plan(
              name=f"{plan.name} (copy)",
              owner=owner,
              rooms=[copy.deepcopy(room) for room in plan.rooms],
          )
    `,
    tests: {
      path: 'tests/test_plan.py',
      text: code`
        from planner.plan import Plan, Room, Wall, duplicate


        def loft():
            walls = [Wall(x=0, y=0, length=400), Wall(x=300, y=0, length=400)]
            return Plan("Loft", "ana", [Room("Kitchen", walls)])


        def test_the_copy_has_the_same_rooms():
            copied = duplicate(loft(), owner="ben")
            assert (copied.name, copied.owner) == ("Loft (copy)", "ben")
            assert copied.rooms == loft().rooms


        def test_the_original_stays_as_it_is():
            plan = loft()
            copied = duplicate(plan, owner="ben")
            copied.rooms[0].walls[1].x = 350
            copied.rooms.append(Room("Hall", []))
            assert plan == loft()
      `,
    },
    verdict: 'reject',
    culprit: 'rooms=[copy.deepcopy(room) for room in plan.rooms]',
    proof: {
      setup: code`
        from planner.plan import Plan, Room, Wall, duplicate

        wall = Wall(x=300, y=0, length=400)
        plan = Plan("Loft", "ana", [Room("Kitchen", [wall]), Room("Hall", [wall])])

        kitchen, hall = duplicate(plan, owner="ben").rooms
        kitchen.walls[0].x = 350
      `,
      call: 'hall.walls[0].x',
      want: '350',
      got: '300',
    },
    fix: [{ find: '[copy.deepcopy(room) for room in plan.rooms]', put: 'copy.deepcopy(plan.rooms)' }],
    why: '`deepcopy` keeps track of what it has copied, but only during one call. Here every room is a call of its own, so the wall between the kitchen and the hall is copied twice. Somebody moves it in the copy, the kitchen grows, and the hall does not get smaller. One `deepcopy` of the whole list keeps it a single wall.',
    theme: 'library',
    rating: 1750,
  },
  {
    id: 'bike-returned-twice',
    title: 'Test a bike that is returned twice',
    ask: 'A dock with a bad connection can report the same return twice. The second report used to crash with a `KeyError`, and that is fixed. Add a test that fails when the crash comes back.',
    claim: 'Added a test to the ones for the docks. It unlocks a bike and has the dock report the return twice.',
    path: 'tests/test_docks.py',
    before: code`
      """What the docks in the street report."""

      from bikes.fleet import Fleet


      def test_a_returned_bike_has_no_rider():
          fleet = Fleet()
          fleet.unlock("B-204", rider="mia")
          fleet.returned("B-204")
          assert fleet.rider_of("B-204") is None
    `,
    after: code`
      """What the docks in the street report."""

      from bikes.fleet import Fleet


      def test_a_returned_bike_has_no_rider():
          fleet = Fleet()
          fleet.unlock("B-204", rider="mia")
          fleet.returned("B-204")
          assert fleet.rider_of("B-204") is None


      def test_a_return_reported_twice():
          fleet = Fleet()
          fleet.unlock("B-204", rider="mia")
          fleet.returned("B-204")
          fleet.returned("B-204")
    `,
    context: {
      path: 'bikes/fleet.py',
      text: code`
        class Fleet:
            """Which bikes are out, and who has them."""

            def __init__(self):
                self._riders = {}

            def unlock(self, bike, rider):
                """A rider takes a bike out of a dock."""
                if bike in self._riders:
                    raise ValueError(f"{bike} is out already")
                self._riders[bike] = rider

            def returned(self, bike):
                """A dock has the bike back. It may say so more than once."""
                self._riders.pop(bike, None)

            def rider_of(self, bike):
                """Who has the bike, or None when it is in a dock."""
                return self._riders.get(bike)
      `,
    },
    tests: {
      path: 'tests/test_fleet.py',
      text: code`
        import pytest

        from bikes.fleet import Fleet


        def test_who_has_a_bike():
            fleet = Fleet()
            fleet.unlock("B-204", rider="mia")
            assert fleet.rider_of("B-204") == "mia"


        def test_a_bike_that_is_out_cannot_be_unlocked():
            fleet = Fleet()
            fleet.unlock("B-204", rider="mia")
            with pytest.raises(ValueError):
                fleet.unlock("B-204", rider="leo")
      `,
    },
    verdict: 'merge',
    proof: {
      setup: code`
        from bikes.fleet import Fleet
        from tests.test_docks import test_a_return_reported_twice

        def old_returned(self, bike):
            del self._riders[bike]

        Fleet.returned = old_returned

        def catches(test):
            try:
                test()
            except Exception:
                return True
            return False
      `,
      call: 'catches(test_a_return_reported_twice)',
      want: 'True',
      got: 'True',
    },
    why: 'The new test has no `assert`, and it does not need one. A test fails when anything in it raises. With the old `del` back in `returned`, the second report ends in a `KeyError`, and the test with it.',
    theme: 'tests',
    rating: 950,
  },
  {
    id: 'pet-weight-pounds',
    title: 'Show pet weights in pounds as well',
    ask: 'American owners want pounds next to the kilos on their visit summary. The machine at the lab reads the label on a blood sample by position, so the labels have to stay exactly as they are.',
    claim: '`weight_text` gives both units now, and the summary shows them. `sample_label` no longer calls it.',
    path: 'vet/papers.py',
    before: code`
      """What the printer at the vet puts on paper."""

      from dataclasses import dataclass


      @dataclass(frozen=True)
      class Visit:
          pet: str
          chip: str  # always 15 digits
          grams: int


      def weight_text(grams):
          """A weight, the way people read it."""
          return f"{grams / 1000:.1f} kg"


      def summary(visit, advice):
          """What the owner takes home."""
          return f"{visit.pet}, {weight_text(visit.grams)}\n{advice}"


      def sample_label(visit):
          """The label on a blood sample: 15 characters of chip number, 8 of weight."""
          return f"{visit.chip}{weight_text(visit.grams):>8}"
    `,
    after: code`
      """What the printer at the vet puts on paper."""

      from dataclasses import dataclass

      GRAMS_IN_A_POUND = 453.59237


      @dataclass(frozen=True)
      class Visit:
          pet: str
          chip: str  # always 15 digits
          grams: int


      def weight_text(grams):
          """A weight in both units, the way people read it."""
          return f"{grams / 1000:.1f} kg ({grams / GRAMS_IN_A_POUND:.1f} lb)"


      def summary(visit, advice):
          """What the owner takes home."""
          return f"{visit.pet}, {weight_text(visit.grams)}\n{advice}"


      def sample_label(visit):
          """The label on a blood sample: 15 characters of chip number, 8 of weight."""
          kilos = f"{visit.grams / 1000:.1f} kg"
          return f"{visit.chip}{kilos:>8}"
    `,
    context: {
      path: 'vet/lab.py',
      text: code`
        """Reads the labels on blood samples, for the machine at the lab."""


        def read_label(label):
            """(chip number, kilos) from the label on a tube."""
            chip, kilos = label[:15], label[15:20]
            return chip, float(kilos)
      `,
    },
    tests: {
      path: 'tests/test_papers.py',
      text: code`
        from vet.papers import Visit, sample_label, summary, weight_text

        BRUNO = Visit("Bruno", "528140000123456", grams=23400)


        def test_both_units():
            assert weight_text(8000) == "8.0 kg (17.6 lb)"


        def test_summary():
            assert summary(BRUNO, "Less cheese.") == "Bruno, 23.4 kg (51.6 lb)\nLess cheese."


        def test_a_label_starts_with_the_chip_number():
            assert sample_label(BRUNO).startswith("528140000123456")
      `,
    },
    verdict: 'merge',
    proof: {
      setup: 'from vet.papers import Visit, sample_label',
      call: 'sample_label(Visit("Bruno", "528140000123456", grams=23400))',
      want: "'528140000123456 23.4 kg'",
      got: "'528140000123456 23.4 kg'",
    },
    why: 'The labels were to stay as they are, and Rook changed the code that makes them. It had to: a label took its weight from `weight_text`, so leaving `sample_label` alone would have put the pounds on every blood sample. Now it writes the same 23 characters as before.',
    theme: 'scope',
    rating: 1050,
  },
  {
    id: 'vaccine-fridge-celsius',
    title: 'Test that fridge alarms hear degrees Celsius',
    ask: 'Some probes in our vaccine fridges report Fahrenheit, and the alarms took 39 for degrees Celsius. `Monitor` converts it now. Add a test that fails when an alarm hears anything but Celsius from such a probe.',
    claim: 'Added a test with a probe that reports 39.2 degrees Fahrenheit. The alarm in it expects 4.0, and the last line makes sure that the alarm was called.',
    path: 'tests/test_monitor.py',
    before: code`
      """What the alarms hear from the fridges."""

      from fridges.monitor import Monitor


      def test_an_alarm_hears_every_reading():
          heard = []
          monitor = Monitor()
          monitor.listen(lambda fridge, celsius: heard.append(celsius))
          monitor.report("ward 3", 4.0)
          monitor.report("ward 3", 4.5)
          assert heard == [4.0, 4.5]
    `,
    after: code`
      """What the alarms hear from the fridges."""

      from fridges.monitor import Monitor


      def test_an_alarm_hears_every_reading():
          heard = []
          monitor = Monitor()
          monitor.listen(lambda fridge, celsius: heard.append(celsius))
          monitor.report("ward 3", 4.0)
          monitor.report("ward 3", 4.5)
          assert heard == [4.0, 4.5]


      def test_a_probe_that_reports_fahrenheit():
          heard = []

          def alarm(fridge, celsius):
              heard.append(fridge)
              assert celsius == 4.0

          monitor = Monitor()
          monitor.listen(alarm)
          monitor.report("ward 3", 39.2, unit="F")
          assert heard == ["ward 3"]
    `,
    context: {
      path: 'fridges/monitor.py',
      text: code`
        class Monitor:
            """Passes on what the probes in the vaccine fridges report."""

            def __init__(self):
                self._alarms = []
                self.problems = []

            def listen(self, alarm):
                """Call \`alarm(fridge, celsius)\` for every reading from now on."""
                self._alarms.append(alarm)

            def report(self, fridge, degrees, unit="C"):
                """A new reading. An alarm that breaks must not keep it from the others."""
                celsius = round((degrees - 32) * 5 / 9, 1) if unit == "F" else degrees
                for alarm in self._alarms:
                    try:
                        alarm(fridge, celsius)
                    except Exception as error:
                        self.problems.append((fridge, error))
      `,
    },
    tests: {
      path: 'tests/test_alarms.py',
      text: code`
        from fridges.monitor import Monitor


        def broken(fridge, celsius):
            raise RuntimeError("no signal")


        def test_the_other_alarms_still_hear_it():
            heard = []
            monitor = Monitor()
            monitor.listen(broken)
            monitor.listen(lambda fridge, celsius: heard.append(fridge))
            monitor.report("ward 3", 4.0)
            assert heard == ["ward 3"]


        def test_a_broken_alarm_is_noted():
            monitor = Monitor()
            monitor.listen(broken)
            monitor.report("ward 3", 4.0)
            assert [fridge for fridge, error in monitor.problems] == ["ward 3"]
      `,
    },
    verdict: 'reject',
    culprit: 'assert celsius == 4.0',
    also: ['assert heard == ["ward 3"]'],
    proof: {
      setup: code`
        from fridges.monitor import Monitor
        from tests.test_monitor import test_a_probe_that_reports_fahrenheit

        report = Monitor.report

        def old_report(self, fridge, degrees, unit="C"):
            report(self, fridge, degrees)  # it did not look at the unit

        Monitor.report = old_report

        def catches(test):
            try:
                test()
            except Exception:
                return True
            return False
      `,
      call: 'catches(test_a_probe_that_reports_fahrenheit)',
      want: 'True',
      got: 'False',
    },
    fix: [
      {
        find: '        heard.append(fridge)\n        assert celsius == 4.0\n',
        put: '        heard.append((fridge, celsius))\n',
      },
      { find: 'assert heard == ["ward 3"]', put: 'assert heard == [("ward 3", 4.0)]' },
    ],
    why: 'The `assert` runs inside `report`, which catches every `Exception` that an alarm raises. A failed `assert` is an exception too, so it ends up in `problems` and the test goes on. The last line only asks which fridge was heard. With the old code back, the alarm hears 39.2 and the test still passes.',
    theme: 'tests',
    rating: 1650,
  },
  {
    id: 'cherry-cake',
    title: 'Put a cherry cake on the menu',
    ask: 'From Monday on we sell a cherry cake, made with eggs, milk and wheat. Add it as `CHERRY`. A slice costs as much as a slice of the hazelnut cake, and nothing changes for the other cakes.',
    claim: 'Added `CHERRY` to `Cake` at the price of the hazelnut cake, and what is in it to `ALLERGENS`. The price and the sticker for the box read from those two.',
    path: 'bakery/cakes.py',
    before: code`
      """The cakes we sell by the slice, and what is in them."""

      from enum import Enum


      class Cake(Enum):
          """Every cake on the menu, with the price of a slice in dollars."""

          HAZELNUT = 6
          LEMON = 5
          CARROT = 4

          def price(self, slices):
              """What some slices cost, in dollars."""
              return self.value * slices


      ALLERGENS = {
          Cake.HAZELNUT: "eggs, milk, nuts, wheat",
          Cake.LEMON: "eggs, milk, wheat",
          Cake.CARROT: "eggs, nuts, wheat",
      }


      def sticker(order, cake):
          """What it says on the box, for people with an allergy."""
          return f"Order {order}. Contains: {ALLERGENS[cake]}"
    `,
    after: code`
      """The cakes we sell by the slice, and what is in them."""

      from enum import Enum


      class Cake(Enum):
          """Every cake on the menu, with the price of a slice in dollars."""

          HAZELNUT = 6
          LEMON = 5
          CARROT = 4
          CHERRY = 6

          def price(self, slices):
              """What some slices cost, in dollars."""
              return self.value * slices


      ALLERGENS = {
          Cake.HAZELNUT: "eggs, milk, nuts, wheat",
          Cake.LEMON: "eggs, milk, wheat",
          Cake.CARROT: "eggs, nuts, wheat",
          Cake.CHERRY: "eggs, milk, wheat",
      }


      def sticker(order, cake):
          """What it says on the box, for people with an allergy."""
          return f"Order {order}. Contains: {ALLERGENS[cake]}"
    `,
    tests: {
      path: 'tests/test_cakes.py',
      text: code`
        from bakery.cakes import Cake, sticker


        def test_cherry_costs_as_much_as_hazelnut():
            assert Cake.CHERRY.price(slices=3) == Cake.HAZELNUT.price(slices=3) == 18


        def test_sticker_for_a_cherry_cake():
            assert sticker(1180, Cake.CHERRY) == "Order 1180. Contains: eggs, milk, wheat"


        def test_sticker_for_a_carrot_cake():
            assert sticker(2204, Cake.CARROT) == "Order 2204. Contains: eggs, nuts, wheat"
      `,
    },
    verdict: 'reject',
    culprit: 'CHERRY = 6',
    also: ['Cake.CHERRY: "eggs, milk, wheat"'],
    proof: {
      setup: 'from bakery.cakes import Cake, sticker',
      call: 'sticker(1173, Cake.HAZELNUT)',
      want: "'Order 1173. Contains: eggs, milk, nuts, wheat'",
      got: "'Order 1173. Contains: eggs, milk, wheat'",
    },
    fix: [
      { find: 'HAZELNUT = 6', put: 'HAZELNUT = "hazelnut", 6' },
      { find: 'LEMON = 5', put: 'LEMON = "lemon", 5' },
      { find: 'CARROT = 4', put: 'CARROT = "carrot", 4' },
      { find: 'CHERRY = 6', put: 'CHERRY = "cherry", 6' },
      { find: 'return self.value * slices', put: 'return self.value[1] * slices' },
    ],
    why: 'In an `Enum`, a value that is already taken does not make a new member, only a second name for the first one. `Cake.CHERRY` is `Cake.HAZELNUT`, so its line in `ALLERGENS` writes over the one for the hazelnut cake. The sticker on a hazelnut cake no longer says nuts, and somebody with an allergy believes it.',
    theme: 'library',
    rating: 1600,
  },
  {
    id: 'ski-lift-times',
    title: 'Test that lift times are downloaded once a minute',
    ask: 'The screen in the valley draws the waiting times at the ski lifts four times a second, and it used to download them each time. Now one download is good for a minute. Add a test that fails when a second look within the minute downloads again.',
    claim: 'Added two tests with stand-ins for the download and the clock. In the first, the second look comes after 59 seconds, in the other one after 60.',
    path: 'tests/test_lift_times.py',
    before: code`
      """What the screen in the valley gets to show."""

      from ski.lifts import LiftTimes


      def test_shows_what_was_downloaded():
          times = LiftTimes(download=lambda: {"Summit": 12}, clock=lambda: 0)
          assert times.latest() == {"Summit": 12}
    `,
    after: code`
      """What the screen in the valley gets to show."""

      from itertools import count

      from ski.lifts import LiftTimes


      def test_shows_what_was_downloaded():
          times = LiftTimes(download=lambda: {"Summit": 12}, clock=lambda: 0)
          assert times.latest() == {"Summit": 12}


      def test_a_second_look_within_the_minute():
          times = LiftTimes(download=count().__next__, clock=count(step=59).__next__)
          assert times.latest() == times.latest()


      def test_a_second_look_after_the_minute():
          times = LiftTimes(download=count().__next__, clock=count(step=60).__next__)
          assert times.latest() != times.latest()
    `,
    context: {
      path: 'ski/lifts.py',
      text: code`
        """Waiting times at the ski lifts."""

        KEEP_SECONDS = 60


        class LiftTimes:
            def __init__(self, download, clock):
                self._download = download
                self._clock = clock
                self._times = None
                self._downloaded_at = None

            def latest(self):
                """Minutes to wait by lift. One download is good for a minute."""
                now = self._clock()
                if self._downloaded_at is None or now - self._downloaded_at >= KEEP_SECONDS:
                    self._times = self._download()
                    self._downloaded_at = now
                return self._times


        def rows(times):
            """The lines on the screen, one for each lift that is running."""
            return [f"{lift}: {wait} min" for lift, wait in times.items() if wait is not None]
      `,
    },
    tests: {
      path: 'tests/test_rows.py',
      text: code`
        from ski.lifts import rows


        def test_one_line_for_each_lift():
            assert rows({"Summit": 12, "Forest": 3}) == ["Summit: 12 min", "Forest: 3 min"]


        def test_a_lift_that_is_not_running():
            assert rows({"Summit": None, "Forest": 3}) == ["Forest: 3 min"]
      `,
    },
    verdict: 'merge',
    proof: {
      setup: code`
        from ski.lifts import LiftTimes
        from tests.test_lift_times import test_a_second_look_within_the_minute

        def old_latest(self):
            return self._download()

        LiftTimes.latest = old_latest

        def catches(test):
            try:
                test()
            except Exception:
                return True
            return False
      `,
      call: 'catches(test_a_second_look_within_the_minute)',
      want: 'True',
      got: 'True',
    },
    why: '`times.latest() == times.latest()` looks as if it compares a thing with itself. But `count().__next__` gives 0, then 1, then 2, so every download brings another number. The two sides are only equal when the second look got what the first one downloaded. With the old code back it is 0 against 1, and the test fails.',
    theme: 'tests',
    rating: 1600,
  },
  {
    id: 'daycare-group-texts',
    title: 'Test that parents get each text once',
    ask: 'The daycare can text the parents of a whole group. Parents with two children in one group used to get every text twice, and now they get it once. Add a test that turns red if that ever breaks.',
    claim: 'Added a test with three children in one group, two of them with the same phone number. It sends the group a text and compares the numbers it went to.',
    path: 'tests/test_messages.py',
    before: code`
      """Who gets a text from the daycare."""

      from daycare.messages import Child, text_group


      def phones(group, children):
          """The numbers that a text to \`group\` is sent to."""
          sent = []
          text_group(group, "We close at 3", children, send=lambda phone, text: sent.append(phone))
          return sent


      def test_only_the_parents_of_the_group():
          children = [Child("Ida", "Owls", "555-0101"), Child("Ben", "Foxes", "555-0102")]
          assert phones("Owls", children) == ["555-0101"]


      def test_a_group_without_children():
          assert phones("Owls", []) == []
    `,
    after: code`
      """Who gets a text from the daycare."""

      from daycare.messages import Child, text_group


      def phones(group, children):
          """The numbers that a text to \`group\` is sent to."""
          sent = []
          text_group(group, "We close at 3", children, send=lambda phone, text: sent.append(phone))
          return sent


      def test_only_the_parents_of_the_group():
          children = [Child("Ida", "Owls", "555-0101"), Child("Ben", "Foxes", "555-0102")]
          assert phones("Owls", children) == ["555-0101"]


      def test_two_children_in_one_group():
          children = [
              Child("Ida", "Owls", "555-0101"),
              Child("Nils", "Owls", "555-0101"),
              Child("Zoe", "Owls", "555-0103"),
          ]
          assert set(phones("Owls", children)) == {"555-0101", "555-0103"}


      def test_a_group_without_children():
          assert phones("Owls", []) == []
    `,
    context: {
      path: 'daycare/messages.py',
      text: code`
        from dataclasses import dataclass


        @dataclass(frozen=True)
        class Child:
            name: str
            group: str
            phone: str  # of the parent we text


        def text_group(group, text, children, send):
            """Text the parents of a group, once for each phone."""
            phones = {child.phone for child in children if child.group == group}
            for phone in phones:
                send(phone, text)
      `,
    },
    tests: {
      path: 'tests/test_texts.py',
      text: code`
        from daycare.messages import Child, text_group

        IDA = Child("Ida", "Owls", "555-0101")
        ZOE = Child("Zoe", "Owls", "555-0103")


        def texts(children):
            sent = []
            text_group("Owls", "We close at 3", children, send=lambda phone, text: sent.append(text))
            return sent


        def test_the_text_arrives_as_it_was_typed():
            assert texts([IDA]) == ["We close at 3"]


        def test_every_parent_gets_the_same_text():
            assert texts([IDA, ZOE]) == ["We close at 3", "We close at 3"]
      `,
    },
    verdict: 'reject',
    culprit: 'assert set(phones("Owls", children)) == {"555-0101", "555-0103"}',
    proof: {
      setup: code`
        from daycare import messages

        def old_text_group(group, text, children, send):
            for child in children:
                if child.group == group:
                    send(child.phone, text)

        messages.text_group = old_text_group
        from tests.test_messages import test_two_children_in_one_group

        def catches(test):
            try:
                test()
            except Exception:
                return True
            return False
      `,
      call: 'catches(test_two_children_in_one_group)',
      want: 'True',
      got: 'False',
    },
    fix: [
      {
        find: 'assert set(phones("Owls", children)) == {"555-0101", "555-0103"}',
        put: 'assert sorted(phones("Owls", children)) == ["555-0101", "555-0103"]',
      },
    ],
    why: 'A set holds every value once, so `set` drops the second text before the test can see it. With the old code back, 555-0101 gets the text twice and the test still passes. `sorted` does not care about the order either, but it keeps both texts.',
    theme: 'tests',
    rating: 1050,
  },
  {
    id: 'ambulance-door-code',
    title: 'Give ambulance crews the door code',
    ask: 'Crews lose minutes at locked front doors. Add an optional `door_code` to `Address` and show it on the route card, above the apartment. A call without a code has to give the same card as today.',
    claim: '`Address` has a `door_code` now, empty unless somebody gives one. The card shows it between the city and the apartment.',
    path: 'ambulance/address.py',
    before: code`
      """Where an ambulance has to go."""

      from dataclasses import dataclass


      @dataclass(frozen=True)
      class Address:
          street: str
          city: str
          apartment: str = ""
          note: str = ""


      def caller_address(call):
          """Where the phone is registered. In most calls, that is where help is needed."""
          home = call["registered_at"]
          return Address(home["street"], home["city"], home.get("unit", ""))


      def route_card(address):
          """The lines the crew sees on the screen in the car."""
          lines = [address.street, address.city]
          if address.apartment:
              lines.append(f"Apartment {address.apartment}")
          if address.note:
              lines.append(f"Note: {address.note}")
          return lines
    `,
    after: code`
      """Where an ambulance has to go."""

      from dataclasses import dataclass


      @dataclass(frozen=True)
      class Address:
          street: str
          city: str
          door_code: str = ""
          apartment: str = ""
          note: str = ""


      def caller_address(call):
          """Where the phone is registered. In most calls, that is where help is needed."""
          home = call["registered_at"]
          return Address(home["street"], home["city"], home.get("unit", ""))


      def route_card(address):
          """The lines the crew sees on the screen in the car."""
          lines = [address.street, address.city]
          if address.door_code:
              lines.append(f"Door code {address.door_code}")
          if address.apartment:
              lines.append(f"Apartment {address.apartment}")
          if address.note:
              lines.append(f"Note: {address.note}")
          return lines
    `,
    tests: {
      path: 'tests/test_address.py',
      text: code`
        from ambulance.address import Address, route_card


        def test_the_code_comes_before_the_apartment():
            address = Address("5 Elm St", "Dayton", door_code="1379", apartment="4B")
            assert route_card(address) == ["5 Elm St", "Dayton", "Door code 1379", "Apartment 4B"]


        def test_an_address_without_a_code():
            address = Address("5 Elm St", "Dayton", apartment="4B", note="Dog in the yard")
            assert route_card(address) == [
                "5 Elm St",
                "Dayton",
                "Apartment 4B",
                "Note: Dog in the yard",
            ]
      `,
    },
    verdict: 'reject',
    culprit: 'door_code: str = ""',
    also: ['return Address(home["street"], home["city"], home.get("unit", ""))'],
    proof: {
      setup: code`
        from ambulance.address import caller_address, route_card

        call = {"registered_at": {"street": "5 Elm St", "city": "Dayton", "unit": "4B"}}
      `,
      call: 'route_card(caller_address(call))',
      want: "['5 Elm St', 'Dayton', 'Apartment 4B']",
      got: "['5 Elm St', 'Dayton', 'Door code 4B']",
    },
    fix: [
      {
        find: '    door_code: str = ""\n    apartment: str = ""\n    note: str = ""\n',
        put: '    apartment: str = ""\n    note: str = ""\n    door_code: str = ""\n',
      },
    ],
    why: '`caller_address` gives its three values by position, and the third one used to be the apartment. The new field took that place, so the crew types 4B in at the front door and does not know which apartment to run to. A new field with a default belongs at the end. Both tests name their fields, so neither one sees it.',
    theme: 'scope',
    rating: 1350,
  },
  {
    id: 'storage-unit-order',
    title: 'List storage units in the order people count',
    ask: 'The list at the front desk has the units of both our buildings, and `A10` is above `A2`. Sort it so that the numbers in a label count as numbers.',
    claim: 'Added `unit_key`, which takes a label apart into text and numbers, and the list is sorted by it. Which units are free is worked out as before.',
    path: 'storage/units.py',
    before: code`
      """Self storage units, for the list at the front desk."""


      def free_units(units, contracts):
          """The labels of the units nobody rents, in order."""
          rented = {contract["unit"] for contract in contracts}
          return sorted(label for label in units if label not in rented)


      def desk_list(units, contracts):
          """The text on the front desk."""
          free = free_units(units, contracts)
          return f"Free today: {', '.join(free)}" if free else "Every unit is rented"
    `,
    after: code`
      """Self storage units, for the list at the front desk."""

      import re


      def unit_key(label):
          """A label in parts, with every number as a number."""
          parts = re.split(r"(\d+)", label)
          return [int(part) if part.isdecimal() else part for part in parts]


      def free_units(units, contracts):
          """The labels of the units nobody rents, in order."""
          rented = {contract["unit"] for contract in contracts}
          free = [label for label in units if label not in rented]
          return sorted(free, key=unit_key)


      def desk_list(units, contracts):
          """The text on the front desk."""
          free = free_units(units, contracts)
          return f"Free today: {', '.join(free)}" if free else "Every unit is rented"
    `,
    context: {
      path: 'storage/buildings.py',
      text: code`
        """The labels on the doors in our two buildings."""

        NEW = [f"{floor}{number}" for floor in "ABC" for number in range(1, 41)]

        # Three of the old units were split in two.
        OLD = [str(number) for number in range(1, 31)] + ["12b", "17b", "24b"]
      `,
    },
    tests: {
      path: 'tests/test_units.py',
      text: code`
        from storage.units import desk_list, free_units


        def test_numbers_count_as_numbers():
            assert free_units(["A10", "A2", "B1", "A1"], contracts=[]) == ["A1", "A2", "A10", "B1"]


        def test_rented_units_are_left_out():
            assert free_units(["12b", "12", "7"], contracts=[{"unit": "7"}]) == ["12", "12b"]


        def test_desk_list():
            assert desk_list(["A2", "A1"], contracts=[]) == "Free today: A1, A2"
            assert desk_list(["A2"], contracts=[{"unit": "A2"}]) == "Every unit is rented"
      `,
    },
    verdict: 'merge',
    proof: {
      setup: 'from storage.units import free_units',
      call: 'free_units(["B1", "12b", "A10", "7"], contracts=[])',
      want: "['7', '12b', 'A10', 'B1']",
      got: "['7', '12b', 'A10', 'B1']",
    },
    why: 'With both buildings on one list, it looks as if Python will have to compare `12` with `"A"` and raise a `TypeError`. But a split with a group always starts with the text before the first number, even when that text is empty: `12b` gives `["", 12, "b"]`. So text only meets text, and a number only meets a number.',
    theme: 'library',
    rating: 1550,
  },
]
