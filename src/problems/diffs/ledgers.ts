import { code } from './types'
import type { DiffPuzzle } from './types'

/** Amounts, limits, order and work: what has to add up, and how much it takes to get there. */
export const ledgers: DiffPuzzle[] = [
  {
    id: 'parking-garage-prices',
    title: 'Keep the parking prices in a table',
    ask: 'The garage gets a new price, 5.50 for a stay of up to 3 hours. `fee` is one long `if` by now, so put the prices in a table. The other prices stay as the sign at the entrance has them: up to 1 hour is 2.50, up to 2 hours is 4.00, and more than 5 hours is the day price.',
    claim: '`LIMITS` and `PRICES` are the table now, and `fee` finds the place with `bisect_left`. The price for three hours is in there, and the next one takes two numbers and no new code.',
    path: 'garage/prices.py',
    before: code`
      """What a stay in the garage costs."""


      def fee(minutes):
          """The price of a stay, in cents."""
          if minutes <= 15:
              return 0
          if minutes <= 60:
              return 250
          if minutes <= 120:
              return 400
          if minutes <= 300:
              return 800
          return 1200


      def screen(minutes):
          """What the screen at the exit says."""
          cents = fee(minutes)
          return f"Please pay {cents / 100:.2f}" if cents else "Free of charge"
    `,
    after: code`
      """What a stay in the garage costs."""

      from bisect import bisect_left

      LIMITS = (15, 60, 120, 180, 300)  # minutes
      PRICES = (0, 250, 400, 550, 800, 1200)  # cents, and the last one is the day price


      def fee(minutes):
          """The price of a stay, in cents."""
          return PRICES[bisect_left(LIMITS, minutes)]


      def screen(minutes):
          """What the screen at the exit says."""
          cents = fee(minutes)
          return f"Please pay {cents / 100:.2f}" if cents else "Free of charge"
    `,
    tests: {
      path: 'tests/test_prices.py',
      text: code`
        import pytest

        from garage.prices import fee, screen


        @pytest.mark.parametrize("minutes, cents", [(45, 250), (100, 400), (250, 800), (700, 1200)])
        def test_prices_on_the_sign(minutes, cents):
            assert fee(minutes) == cents


        def test_up_to_three_hours():
            assert fee(150) == 550


        def test_screen():
            assert screen(9) == "Free of charge"
            assert screen(150) == "Please pay 5.50"
      `,
    },
    verdict: 'merge',
    proof: {
      setup: 'from garage.prices import fee',
      call: '[fee(minutes) for minutes in (60, 61, 301)]',
      want: '[250, 400, 1200]',
      got: '[250, 400, 1200]',
    },
    why: 'The recipe most people know has `bisect`, so `bisect_left` looks like a slip. The two only differ on a limit itself: `bisect_left` stops in front of an equal number, so 60 minutes give place 1 and 2.50, as on the sign. With `bisect`, exactly one hour would cost 4.00. Past 300 the place is 5, and there are six prices.',
    theme: 'boundaries',
    rating: 1200,
  },
  {
    id: 'ferry-ticket-currencies',
    title: 'Sell ferry tickets in the local currency',
    ask: 'Every crossing is sold in dollars. The new ones in Japan are priced in yen and the ones in Norway in kroner, so give each crossing its own currency. Passengers pay exactly the price on the timetable.',
    claim: '`Crossing` has a `currency` now, dollars unless it says otherwise. The timetable shows it behind the price, and `book` passes it on to the gateway.',
    path: 'ferry/booking.py',
    before: code`
      from dataclasses import dataclass
      from decimal import Decimal


      @dataclass(frozen=True)
      class Crossing:
          route: str
          price: Decimal


      def timetable_row(crossing):
          """One row of the timetable."""
          return f"{crossing.route}: {crossing.price} USD"


      def book(gateway, card, crossing, seats=1):
          """Charge a card for some seats. Returns the receipt."""
          total = crossing.price * seats
          return gateway.charge(card, int(total * 100), "USD")
    `,
    after: code`
      from dataclasses import dataclass
      from decimal import Decimal


      @dataclass(frozen=True)
      class Crossing:
          route: str
          price: Decimal
          currency: str = "USD"


      def timetable_row(crossing):
          """One row of the timetable."""
          return f"{crossing.route}: {crossing.price} {crossing.currency}"


      def book(gateway, card, crossing, seats=1):
          """Charge a card for some seats. Returns the receipt."""
          total = crossing.price * seats
          return gateway.charge(card, int(total * 100), crossing.currency)
    `,
    context: {
      path: 'payments/gateway.py',
      text: code`
        class Gateway:
            """The company that charges the cards."""

            def __init__(self, post):
                self._post = post

            def charge(self, card, amount, currency):
                """Charge a card and return the receipt.

                \`amount\` counts the smallest units of the currency, such as cents or yen.
                """
                return self._post("/charges", {"card": card, "amount": amount, "currency": currency})
      `,
    },
    tests: {
      path: 'tests/test_booking.py',
      text: code`
        from decimal import Decimal

        from ferry.booking import Crossing, book, timetable_row
        from payments.gateway import Gateway

        GATEWAY = Gateway(lambda path, charge: charge)
        ASKOY = Crossing("Bergen - Askoy", Decimal("62.50"), "NOK")


        def test_timetable():
            assert timetable_row(ASKOY) == "Bergen - Askoy: 62.50 NOK"
            assert timetable_row(Crossing("Uno - Naoshima", Decimal(300), "JPY")) == "Uno - Naoshima: 300 JPY"


        def test_charge_in_kroner():
            receipt = book(GATEWAY, "card_1", ASKOY, seats=2)
            assert (receipt["amount"], receipt["currency"]) == (12500, "NOK")


        def test_dollars_unless_told_otherwise():
            receipt = book(GATEWAY, "card_1", Crossing("Anacortes - Orcas", Decimal("18.75")))
            assert (receipt["amount"], receipt["currency"]) == (1875, "USD")
      `,
    },
    verdict: 'reject',
    culprit: 'return gateway.charge(card, int(total * 100), crossing.currency)',
    proof: {
      setup: code`
        from decimal import Decimal
        from ferry.booking import Crossing, book
        from payments.gateway import Gateway

        gateway = Gateway(lambda path, charge: charge)
        naoshima = Crossing("Uno - Naoshima", Decimal(300), "JPY")
      `,
      call: 'book(gateway, "card_1", naoshima, seats=2)["amount"]',
      want: '600',
      got: '60000',
    },
    fix: [
      {
        find: '    return gateway.charge(card, int(total * 100), crossing.currency)',
        put: '    units = 1 if crossing.currency == "JPY" else 100\n    return gateway.charge(card, int(total * units), crossing.currency)',
      },
    ],
    why: 'Nothing is smaller than a yen, so the gateway reads 60000 as 60,000 yen. The code multiplies every price by 100, as if all currencies had cents. Two tickets to Naoshima for 600 yen put about 400 dollars on the card. Kroner do have a hundred parts, which is why the test with them passes.',
    theme: 'money',
    rating: 1000,
  },
  {
    id: 'blood-drive-call-list',
    title: 'Load the clinics of a call list at once',
    ask: 'The call list for a blood drive shows 4,000 donors, each with the name of their clinic. Every row loads its clinic from the database, and the page takes a minute and a half. There are only 30 clinics, so one query for the whole list has to be enough.',
    claim: '`call_list` loads all clinics with `db.clinics()` first, and each row takes the name from there. Who is on the list, and in which order, has not changed.',
    path: 'donors/call_list.py',
    before: code`
      """The people to call before a blood drive."""

      from datetime import timedelta

      PAUSE = timedelta(weeks=8)


      def may_give(donor, today):
          """Whether enough time has gone by since the last donation."""
          return donor.last_gave is None or today - donor.last_gave >= PAUSE


      def call_list(donors, today):
          """(clinic, donor, phone) of everybody who may give blood, clinic by clinic."""
          return sorted(
              (donor.clinic.name, donor.name, donor.phone)
              for donor in donors
              if may_give(donor, today)
          )
    `,
    after: code`
      """The people to call before a blood drive."""

      from datetime import timedelta

      PAUSE = timedelta(weeks=8)


      def may_give(donor, today):
          """Whether enough time has gone by since the last donation."""
          return donor.last_gave is None or today - donor.last_gave >= PAUSE


      def call_list(donors, today, db):
          """(clinic, donor, phone) of everybody who may give blood, clinic by clinic."""
          names = {clinic.id: clinic.name for clinic in db.clinics()}
          return sorted(
              (names[donor.clinic.id], donor.name, donor.phone)
              for donor in donors
              if may_give(donor, today)
          )
    `,
    context: {
      path: 'donors/models.py',
      text: code`
        from dataclasses import dataclass, field
        from datetime import date


        @dataclass(frozen=True)
        class Clinic:
            id: int
            name: str


        @dataclass(frozen=True)
        class Donor:
            name: str
            phone: str
            clinic_id: int
            last_gave: date | None
            db: object = field(repr=False)

            @property
            def clinic(self):
                """The clinic this donor goes to."""
                return self.db.clinic(self.clinic_id)
      `,
    },
    tests: {
      path: 'tests/test_call_list.py',
      text: code`
        from datetime import date

        from donors.call_list import call_list
        from donors.models import Clinic, Donor


        class Database:
            rows = {1: Clinic(1, "Riverside"), 2: Clinic(2, "Hill Street")}

            def clinic(self, clinic_id):
                return self.rows[clinic_id]

            def clinics(self):
                return list(self.rows.values())


        DB = Database()
        TODAY = date(2026, 5, 4)


        def test_clinic_by_clinic():
            donors = [Donor("Ida", "555-0101", 1, None, DB), Donor("Tom", "555-0102", 2, None, DB)]
            assert call_list(donors, TODAY, DB) == [
                ("Hill Street", "Tom", "555-0102"),
                ("Riverside", "Ida", "555-0101"),
            ]


        def test_eight_weeks_between_donations():
            donors = [
                Donor("Ida", "555-0101", 1, date(2026, 4, 20), DB),
                Donor("Tom", "555-0102", 2, date(2026, 3, 9), DB),
            ]
            assert [name for _, name, _ in call_list(donors, TODAY, DB)] == ["Tom"]
      `,
    },
    verdict: 'reject',
    culprit: '(names[donor.clinic.id], donor.name, donor.phone)',
    proof: {
      setup: code`
        from datetime import date
        from donors.call_list import call_list
        from donors.models import Clinic, Donor

        class Database:
            queries = 0

            def clinic(self, clinic_id):
                self.queries += 1
                return Clinic(clinic_id, "Riverside")

            def clinics(self):
                self.queries += 1
                return [Clinic(n, "Riverside") for n in range(30)]

        def queries_for(donors):
            db = Database()
            people = [Donor("Ida", "555-0101", n % 30, None, db) for n in range(donors)]
            call_list(people, date(2026, 5, 4), db)
            return db.queries
      `,
      call: 'queries_for(donors=4000)',
      want: '1',
      got: '4001',
    },
    fix: [{ find: 'names[donor.clinic.id]', put: 'names[donor.clinic_id]' }],
    why: '`donor.clinic` is a property that runs a query, and `donor.clinic.id` loads the whole clinic just to read a number the donor already has in `clinic_id`. The page still sends 4,000 queries, and one more for the clinics. The tests only look at the rows, and those are right.',
    theme: 'performance',
    rating: 1250,
  },
  {
    id: 'league-table-ties',
    title: 'Break ties in the league table',
    ask: 'Teams that are level on points stand in no order at all. The league ranks by points and then by goal difference, the highest first. Teams that are still level after that go by their three letter code, from A to Z.',
    claim: '`table` sorts the teams by code and then by points and goal difference, from high to low. `printed` numbers them the way it did before.',
    path: 'league/table.py',
    before: code`
      """The league table in the match program."""


      def table(teams):
          """The teams from first to last."""
          return sorted(teams, key=lambda team: team.points, reverse=True)


      def printed(teams):
          """One line per team, such as "1. ARD 19 +11"."""
          return [
              f"{place}. {team.code} {team.points} {team.difference:+}"
              for place, team in enumerate(table(teams), start=1)
          ]
    `,
    after: code`
      """The league table in the match program."""


      def table(teams):
          """The teams from first to last: points, goal difference, code."""
          rows = sorted(teams, key=lambda team: team.code)
          rows.sort(key=lambda team: (team.points, team.difference), reverse=True)
          return rows


      def printed(teams):
          """One line per team, such as "1. ARD 19 +11"."""
          return [
              f"{place}. {team.code} {team.points} {team.difference:+}"
              for place, team in enumerate(table(teams), start=1)
          ]
    `,
    context: {
      path: 'league/teams.py',
      text: code`
        from dataclasses import dataclass


        @dataclass(frozen=True)
        class Team:
            code: str
            """Three capital letters, such as ARD."""
            won: int
            drawn: int
            scored: int
            conceded: int

            @property
            def points(self):
                return 3 * self.won + self.drawn

            @property
            def difference(self):
                """Goals scored minus goals conceded."""
                return self.scored - self.conceded
      `,
    },
    tests: {
      path: 'tests/test_table.py',
      text: code`
        from league.table import printed, table
        from league.teams import Team

        ARDEN = Team("ARD", won=6, drawn=1, scored=20, conceded=9)
        CORBY = Team("COR", won=5, drawn=2, scored=17, conceded=11)
        WICK = Team("WIC", won=6, drawn=1, scored=18, conceded=4)


        def test_goal_difference_breaks_a_tie():
            assert table([ARDEN, CORBY, WICK]) == [WICK, ARDEN, CORBY]


        def test_match_program():
            assert printed([CORBY, WICK]) == ["1. WIC 19 +14", "2. COR 17 +6"]
      `,
    },
    verdict: 'merge',
    proof: {
      setup: code`
        from league.table import table
        from league.teams import Team

        level = [Team(code, 6, 1, 18, 4) for code in ("WIC", "ARD", "COR")]
      `,
      call: '[team.code for team in table(level)]',
      want: "['ARD', 'COR', 'WIC']",
      got: "['ARD', 'COR', 'WIC']",
    },
    why: 'It looks as if the second sort throws the codes away, or as if `reverse=True` turns them around. But sorting in Python is stable: teams that compare equal keep the order they were in, and the documentation promises that for `reverse=True` as well. Whatever is sorted last counts first, so the codes only decide a full tie.',
    theme: 'ordering',
    rating: 1300,
  },
  {
    id: 'pill-box-limit',
    title: 'Say no to one painkiller too many',
    ask: 'People tell the app about every painkiller they take, and it says yes until the box is empty. The label allows four in any 24 hours. When a pill would be one too many, `take` has to return False and leave it in the box.',
    claim: '`Medicine` takes the number on the label as `allowed` and counts the pills. One that is refused stays in the box, and an empty box says no as before.',
    path: 'pills/box.py',
    before: code`
      class Medicine:
          """A box of pills in the app. All times are UTC."""

          def __init__(self, name, pills):
              self.name = name
              self.pills = pills

          def take(self, now):
              """Take a pill out of the box. Returns False when it is empty."""
              if not self.pills:
                  return False
              self.pills -= 1
              return True
    `,
    after: code`
      from datetime import timedelta

      DAY = timedelta(hours=24)


      class Medicine:
          """A box of pills in the app. All times are UTC."""

          def __init__(self, name, pills, allowed):
              self.name = name
              self.pills = pills
              self.allowed = allowed
              self._since = None
              self._count = 0

          def take(self, now):
              """Take a pill out of the box. Returns False when it is empty or too soon."""
              if self._since is None or now - self._since >= DAY:
                  self._since, self._count = now, 0
              if not self.pills or self._count == self.allowed:
                  return False
              self._count += 1
              self.pills -= 1
              return True
    `,
    tests: {
      path: 'tests/test_box.py',
      text: code`
        from datetime import datetime

        from pills.box import Medicine


        def test_no_fifth_pill():
            box = Medicine("Ibuprofen", pills=20, allowed=4)
            assert [box.take(datetime(2026, 3, 2, hour)) for hour in (8, 12, 16, 20)] == [True] * 4
            assert box.take(datetime(2026, 3, 2, 23)) is False
            assert box.pills == 16


        def test_the_next_morning():
            box = Medicine("Ibuprofen", pills=20, allowed=4)
            for hour in (8, 12, 16, 20):
                box.take(datetime(2026, 3, 2, hour))
            assert box.take(datetime(2026, 3, 3, 8)) is True


        def test_empty_box():
            assert Medicine("Ibuprofen", pills=0, allowed=4).take(datetime(2026, 3, 2, 8)) is False
      `,
    },
    verdict: 'reject',
    culprit: 'if self._since is None or now - self._since >= DAY:',
    also: ['self._since, self._count = now, 0'],
    proof: {
      setup: code`
        from datetime import datetime, timedelta
        from pills.box import Medicine

        box = Medicine("Ibuprofen", pills=20, allowed=4)

        def pills_taken(*hours):
            """Ask for a pill at each of these hours after midnight on Monday."""
            monday = datetime(2026, 3, 2)
            return sum(box.take(monday + timedelta(hours=hour)) for hour in hours)
      `,
      call: 'pills_taken(8, 26, 29, 31, 32, 34, 36, 38)',
      want: '5',
      got: '8',
    },
    fix: [
      { find: 'self._since = None\n        self._count = 0', put: 'self._taken = []' },
      {
        find: 'if self._since is None or now - self._since >= DAY:\n            self._since, self._count = now, 0',
        put: 'self._taken = [then for then in self._taken if now - then < DAY]',
      },
      { find: 'self._count == self.allowed', put: 'len(self._taken) == self.allowed' },
      { find: 'self._count += 1', put: 'self._taken.append(now)' },
    ],
    why: 'The count goes back to zero 24 hours after the first pill, however fresh the others are. Somebody takes one on Monday at 8:00 and three more by 7:00 on Tuesday. At 8:00 the app allows four new ones, which makes seven within twelve hours. The box has to remember when each pill was taken.',
    theme: 'boundaries',
    rating: 1350,
  },
  {
    id: 'player-market-offers',
    title: 'Fill an order from several offers',
    ask: 'To get 500 iron ore, a player has to buy offer after offer by hand and ends up with too much. Let `buy` take a number of units and fill it from several offers, in the order they sell now, as far as they go. What it does not need of the last one stays on the market.',
    claim: '`buy` works through the offers until it has enough, the cheapest first, and splits the last one when it has to. It returns a line for each offer, so that every seller gets paid.',
    path: 'market/offers.py',
    before: code`
      import heapq
      from itertools import count


      class Market:
          """The offers for one item in the game, such as iron ore.

          The cheapest sells first. At the same price, it is the one put up first.
          """

          def __init__(self):
              self._offers = []
              self._numbers = count(1)

          def put_up(self, seller, units, price):
              """Add an offer. \`price\` is in coins for one unit."""
              heapq.heappush(self._offers, (price, next(self._numbers), seller, units))

          def buy(self):
              """Buy all of the first offer. Returns (seller, units, coins)."""
              price, _, seller, units = heapq.heappop(self._offers)
              return seller, units, units * price
    `,
    after: code`
      import heapq
      from itertools import count


      class Market:
          """The offers for one item in the game, such as iron ore.

          The cheapest sells first. At the same price, it is the one put up first.
          """

          def __init__(self):
              self._offers = []
              self._numbers = count(1)

          def put_up(self, seller, units, price):
              """Add an offer. \`price\` is in coins for one unit."""
              heapq.heappush(self._offers, (price, next(self._numbers), seller, units))

          def buy(self, wanted):
              """Buy up to \`wanted\` units. Returns (seller, units, coins) for each offer used."""
              sales = []
              while wanted > 0 and self._offers:
                  price, _, seller, units = heapq.heappop(self._offers)
                  sold = min(units, wanted)
                  sales.append((seller, sold, sold * price))
                  wanted -= sold
                  if sold < units:
                      self.put_up(seller, units - sold, price)
              return sales
    `,
    tests: {
      path: 'tests/test_offers.py',
      text: code`
        from market.offers import Market


        def test_cheapest_first():
            market = Market()
            market.put_up("ana", 40, price=5)
            market.put_up("ben", 40, price=3)
            assert market.buy(60) == [("ben", 40, 120), ("ana", 20, 100)]


        def test_same_price():
            market = Market()
            market.put_up("ana", 10, price=5)
            market.put_up("ben", 10, price=5)
            assert market.buy(15) == [("ana", 10, 50), ("ben", 5, 25)]


        def test_the_rest_stays_on_the_market():
            market = Market()
            market.put_up("ana", 40, price=5)
            market.buy(15)
            assert market.buy(100) == [("ana", 25, 125)]
      `,
    },
    verdict: 'reject',
    culprit: 'self.put_up(seller, units - sold, price)',
    also: ['price, _, seller, units = heapq.heappop(self._offers)'],
    proof: {
      setup: code`
        from market.offers import Market

        market = Market()
        market.put_up("ana", 100, price=5)
        market.put_up("ben", 100, price=5)
        market.buy(30)
      `,
      call: 'market.buy(30)',
      want: "[('ana', 30, 150)]",
      got: "[('ben', 30, 150)]",
    },
    fix: [
      { find: 'price, _, seller, units', put: 'price, number, seller, units' },
      {
        find: 'self.put_up(seller, units - sold, price)',
        put: 'heapq.heappush(self._offers, (price, number, seller, units - sold))',
      },
    ],
    why: '`put_up` gives the rest of an offer a new number, and with it a place behind everybody who asks the same price. Ana came first with 100 ore. After a player buys 30 of them, Ben sells next, and her other 70 wait at the end of the line. A large offer goes to the back with every small purchase.',
    theme: 'ordering',
    rating: 1550,
  },
  {
    id: 'group-seat-refunds',
    title: 'Let groups return some of their seats',
    ask: 'A group pays one price for all its theater seats and can only cancel all of them. Let it return some, as often as it likes. The refund is their share of the price, in whole cents. Once every seat is back, the refunds add up to exactly what the group paid.',
    claim: '`give_back` takes some of the seats back and returns the refund for them. `cancel` uses it for all the seats that are left, and returning more than that raises `ValueError`.',
    path: 'theater/refunds.py',
    before: code`
      """Refunds for group bookings."""


      def cancel(booking):
          """Take all the seats back. Returns the refund in cents."""
          booking.returned = booking.seats
          return booking.paid
    `,
    after: code`
      """Refunds for group bookings."""


      def price_of(booking, seats):
          """What so many seats of a booking cost, in whole cents."""
          return booking.paid * seats // booking.seats


      def give_back(booking, count):
          """Take some seats back. Returns the refund in cents."""
          left = booking.seats - booking.returned
          if not 0 <= count <= left:
              raise ValueError(f"{booking.name} has {left} seats to return, not {count}")
          refunded = price_of(booking, booking.returned)
          booking.returned += count
          return price_of(booking, booking.returned) - refunded


      def cancel(booking):
          """Take back all the seats that are left. Returns the refund in cents."""
          return give_back(booking, booking.seats - booking.returned)
    `,
    context: {
      path: 'theater/bookings.py',
      text: code`
        from dataclasses import dataclass


        @dataclass
        class GroupBooking:
            name: str
            seats: int
            """How many the group booked, at least one. Stays the same when some come back."""
            paid: int
            """Cents for all the seats together."""
            returned: int = 0
            """How many seats have come back so far."""
      `,
    },
    tests: {
      path: 'tests/test_refunds.py',
      text: code`
        import pytest

        from theater.bookings import GroupBooking
        from theater.refunds import cancel, give_back


        def test_two_seats_of_ten():
            choir = GroupBooking("Choir", seats=10, paid=25000)
            assert give_back(choir, 2) == 5000
            assert choir.returned == 2


        def test_cancel_the_rest():
            choir = GroupBooking("Choir", seats=10, paid=25000)
            give_back(choir, 4)
            assert cancel(choir) == 15000


        def test_more_seats_than_they_have():
            with pytest.raises(ValueError):
                give_back(GroupBooking("Choir", seats=10, paid=25000), 11)
      `,
    },
    verdict: 'merge',
    proof: {
      setup: code`
        from theater.bookings import GroupBooking
        from theater.refunds import give_back

        trio = GroupBooking("Trio", seats=3, paid=10000)
      `,
      call: '[give_back(trio, 1) for _ in range(3)]',
      want: '[3333, 3333, 3334]',
      got: '[3333, 3333, 3334]',
    },
    why: '`//` drops part of a cent, and doing it twice for every refund looks like losing money each time. But only the running total is rounded, never a refund by itself, so what one of them leaves out the next one picks up. After the last seat the total is `paid * seats // seats`, which is exactly what the group paid.',
    theme: 'money',
    rating: 1500,
  },
  {
    id: 'tv-channel-buttons',
    title: 'Let the channel buttons go round',
    ask: 'On the last channel of the TV box the Up button does nothing, and neither does Down on the first. Let the channels go round, in both directions. The banner always shows the number and the name, such as `2 City News`.',
    claim: 'Both buttons go through `_move` now, which takes the new position modulo the number of channels. The two checks for the ends are gone.',
    path: 'tvbox/tuner.py',
    before: code`
      class Tuner:
          """The channels of one TV box. There is always at least one."""

          def __init__(self, channels):
              self.channels = channels
              self.at = 0

          def banner(self):
              """What comes up at the bottom of the picture, such as "2 City News"."""
              return f"{self.at + 1} {self.channels[self.at]}"

          def up(self):
              """The Up button."""
              if self.at < len(self.channels) - 1:
                  self.at += 1

          def down(self):
              """The Down button."""
              if self.at > 0:
                  self.at -= 1
    `,
    after: code`
      class Tuner:
          """The channels of one TV box. There is always at least one."""

          def __init__(self, channels):
              self.channels = channels
              self.at = 0

          def banner(self):
              """What comes up at the bottom of the picture, such as "2 City News"."""
              return f"{self.at + 1} {self.channels[self.at]}"

          def _move(self, step):
              """Go up, or down when \`step\` is negative."""
              self.at = (self.at + step) % len(self.channels)

          def up(self):
              """The Up button."""
              self._move(1)

          def down(self):
              """The Down button."""
              self._move(-1)
    `,
    tests: {
      path: 'tests/test_tuner.py',
      text: code`
        from tvbox.tuner import Tuner

        CHANNELS = ["Sports One", "City News", "Movies", "Kids"]


        def test_up_and_down():
            tuner = Tuner(CHANNELS)
            tuner.up()
            tuner.up()
            assert tuner.banner() == "3 Movies"
            tuner.down()
            assert tuner.banner() == "2 City News"


        def test_once_around():
            tuner = Tuner(CHANNELS)
            for _ in CHANNELS:
                tuner.up()
            assert tuner.banner() == "1 Sports One"
      `,
    },
    verdict: 'merge',
    proof: {
      setup: code`
        from tvbox.tuner import Tuner

        tuner = Tuner(["Sports One", "City News", "Movies"])
        tuner.down()
      `,
      call: 'tuner.banner()',
      want: "'3 Movies'",
      got: "'3 Movies'",
    },
    why: 'Down on the first of three channels works out `-1 % 3`. In JavaScript, Java and C that is -1, and the banner would say channel 0. In Python the result of `%` takes the sign of the number on the right, so it is 2, the place of the last channel. Neither end needs a check of its own.',
    theme: 'boundaries',
    rating: 900,
  },
  {
    id: 'food-recall-batches',
    title: 'Follow a bad batch through the whole plant',
    ask: 'When flour turns out to be bad, the recall lists only what was made with it directly. It has to follow the dough into the bread, the bread into the sandwiches, and so on. Leftovers of a batch also go into the next two. A week has 3,000 batches, a lookup in the ledger takes 20 ms, and the list has to be ready within two minutes.',
    claim: '`affected` follows the ledger step by step with a queue and gathers what it finds in a set. The notice only changed where it gets the batches.',
    path: 'plant/recall.py',
    before: code`
      """Taking food back when an ingredient was bad."""


      def notice(batch, ledger):
          """The text that goes out to the shops."""
          batches = sorted(ledger.made_with(batch))
          return f"Take back {len(batches)} batches: {', '.join(batches)}"
    `,
    after: code`
      """Taking food back when an ingredient was bad."""

      from collections import deque


      def affected(batch, ledger):
          """Every batch with some of \`batch\` in it, however many steps later."""
          found = set()
          waiting = deque([batch])
          while waiting:
              current = waiting.popleft()
              found.add(current)
              for made in ledger.made_with(current):
                  if made not in found:
                      waiting.append(made)
          return found - {batch}


      def notice(batch, ledger):
          """The text that goes out to the shops."""
          batches = sorted(affected(batch, ledger))
          return f"Take back {len(batches)} batches: {', '.join(batches)}"
    `,
    context: {
      path: 'plant/ledger.py',
      text: code`
        class Ledger:
            """Which batches went into which, written down at every step."""

            def __init__(self, query):
                self._query = query

            def made_with(self, batch):
                """The batches that \`batch\` was mixed into. One query, about 20 ms."""
                return self._query("SELECT made FROM mixes WHERE ingredient = ?", batch)
      `,
    },
    tests: {
      path: 'tests/test_recall.py',
      text: code`
        from plant.ledger import Ledger
        from plant.recall import affected, notice

        MIXES = {
            "flour-7": ["dough-1", "dough-2"],
            "dough-1": ["bread-1"],
            "dough-2": ["bread-1", "rolls-1"],
            "bread-1": ["sandwiches-1"],
        }
        LEDGER = Ledger(lambda sql, batch: MIXES.get(batch, []))


        def test_follows_every_step():
            assert affected("dough-2", LEDGER) == {"bread-1", "rolls-1", "sandwiches-1"}


        def test_a_batch_is_listed_once():
            assert notice("flour-7", LEDGER) == (
                "Take back 5 batches: bread-1, dough-1, dough-2, rolls-1, sandwiches-1"
            )


        def test_nothing_was_made_with_it():
            assert affected("rolls-1", LEDGER) == set()
      `,
    },
    verdict: 'reject',
    culprit: 'waiting.append(made)',
    also: ['if made not in found:', 'found.add(current)'],
    proof: {
      setup: code`
        from plant.ledger import Ledger
        from plant.recall import affected

        def lookups_for(batches):
            """The leftovers of every batch go into the next two."""
            asked = []

            def query(sql, batch):
                asked.append(batch)
                number = int(batch)
                return [str(made) for made in (number + 1, number + 2) if made < batches]

            affected("0", Ledger(query))
            return len(asked)
      `,
      call: 'lookups_for(batches=30)',
      want: '30',
      got: '1255',
    },
    fix: [{ find: 'waiting.append(made)', put: 'found.add(made)\n                waiting.append(made)' }],
    why: 'A batch only counts as found when its turn comes. Until then, every batch it was mixed from puts it in the queue again, and every copy is looked up and queues its own products again. With leftovers in the next two, 30 batches take 1,255 lookups. The list is right, but with 3,000 batches it never gets done.',
    theme: 'performance',
    rating: 1800,
  },
  {
    id: 'taxi-recent-addresses',
    title: 'Offer each recent address once',
    ask: 'Before anybody types, the taxi app offers the last five addresses they went to. For most people that is home and work, over and over. List each address once, with the one they went to last at the top.',
    claim: '`dict.fromkeys` drops the repeats and keeps the addresses in order. The list is turned around at the end and cut to five.',
    path: 'taxi/recent.py',
    before: code`
      """What the taxi app shows before somebody types an address."""

      SHOWN = 5


      def recent(rides):
          """The addresses to offer. \`rides\` has the oldest ride first."""
          return [ride["to"] for ride in reversed(rides)][:SHOWN]


      def rows(rides, names):
          """One row for each address, with the name somebody gave it, such as Home."""
          return [names.get(address, address) for address in recent(rides)]
    `,
    after: code`
      """What the taxi app shows before somebody types an address."""

      SHOWN = 5


      def recent(rides):
          """The addresses to offer, each one once. \`rides\` has the oldest ride first."""
          addresses = dict.fromkeys(ride["to"] for ride in rides)
          return list(reversed(addresses))[:SHOWN]


      def rows(rides, names):
          """One row for each address, with the name somebody gave it, such as Home."""
          return [names.get(address, address) for address in recent(rides)]
    `,
    tests: {
      path: 'tests/test_recent.py',
      text: code`
        from taxi.recent import recent, rows


        def rides(*addresses):
            """Rides to these addresses, the oldest first."""
            return [{"to": address} for address in addresses]


        def test_each_address_once():
            went = rides("4 Oak St", "9 Pier Rd", "9 Pier Rd", "Airport", "Airport")
            assert recent(went) == ["Airport", "9 Pier Rd", "4 Oak St"]


        def test_five_at_most():
            assert recent(rides(*"ABCDEFG")) == ["G", "F", "E", "D", "C"]


        def test_rows_have_names():
            went = rides("4 Oak St", "Airport")
            assert rows(went, {"4 Oak St": "Home"}) == ["Airport", "Home"]
      `,
    },
    verdict: 'reject',
    culprit: 'addresses = dict.fromkeys(ride["to"] for ride in rides)',
    also: ['return list(reversed(addresses))[:SHOWN]'],
    proof: {
      setup: code`
        from taxi.recent import recent

        rides = [{"to": address} for address in ("Work", "Gym", "Airport", "Work")]
      `,
      call: 'recent(rides)',
      want: "['Work', 'Airport', 'Gym']",
      got: "['Airport', 'Gym', 'Work']",
    },
    fix: [
      { find: 'for ride in rides)', put: 'for ride in reversed(rides))' },
      { find: 'list(reversed(addresses))', put: 'list(addresses)' },
    ],
    why: 'A dictionary keeps a key where it first went in, and a repeat does not move it. So an address counts from the first ride there, not from the last one. Work sinks to the bottom of the list, although somebody goes there every day, and after five newer addresses it is gone. With the latest ride first, the first time an address comes up is the one that counts.',
    theme: 'ordering',
    rating: 1250,
  },
  {
    id: 'crane-wind-gusts',
    title: 'Speed up the gust display of a crane',
    ask: 'The mast of a crane sends the wind speed twice a second, and the cab shows the strongest gust of the last ten minutes. The small computer up there is too slow to go through 1,200 readings each time. Averaged over an hour, a reading should take only a few steps.',
    claim: '`GustMeter` uses a `deque` now. A new reading removes the weaker ones that came before it, and readings that are too old leave at the other end.',
    path: 'crane/wind.py',
    before: code`
      class GustMeter:
          """The strongest gust of the last ten minutes, for the screen in the cab."""

          def __init__(self, seconds=600):
              self.seconds = seconds
              self._readings = []

          def add(self, at, speed):
              """Take a reading, the newest there is, and return the strongest gust."""
              self._readings.append((at, speed))
              while self._readings[0][0] <= at - self.seconds:
                  self._readings.pop(0)
              return max(speed for _, speed in self._readings)


      def lamp(gust):
          """The color of the lamp in the cab, for a gust in km/h."""
          return "red" if gust > 72 else "yellow" if gust > 50 else "green"
    `,
    after: code`
      from collections import deque


      class GustMeter:
          """The strongest gust of the last ten minutes, for the screen in the cab."""

          def __init__(self, seconds=600):
              self.seconds = seconds
              self._peaks = deque()

          def add(self, at, speed):
              """Take a reading, the newest there is, and return the strongest gust."""
              while self._peaks and self._peaks[-1][1] <= speed:
                  self._peaks.pop()
              self._peaks.append((at, speed))
              while self._peaks[0][0] <= at - self.seconds:
                  self._peaks.popleft()
              return self._peaks[0][1]


      def lamp(gust):
          """The color of the lamp in the cab, for a gust in km/h."""
          return "red" if gust > 72 else "yellow" if gust > 50 else "green"
    `,
    tests: {
      path: 'tests/test_wind.py',
      text: code`
        from crane.wind import GustMeter, lamp


        def test_strongest_so_far():
            meter = GustMeter()
            assert [meter.add(at, speed) for at, speed in enumerate([20, 35, 28, 41])] == [20, 35, 35, 41]


        def test_a_gust_counts_for_ten_minutes():
            meter = GustMeter()
            for at, speed in [(0, 80), (200, 55), (400, 30), (599, 12)]:
                assert meter.add(at, speed) == 80
            assert meter.add(600, 10) == 55


        def test_lamp():
            assert [lamp(gust) for gust in (50, 51, 73)] == ["green", "yellow", "red"]
      `,
    },
    verdict: 'merge',
    proof: {
      setup: code`
        from crane.wind import GustMeter

        class Speed(int):
            looks = 0

            def __le__(self, other):
                Speed.looks += 1
                return int(self) <= int(other)

        def looks_per_reading(readings):
            """The wind drops for ten minutes, then comes a gust, over and over."""
            meter = GustMeter()
            for n in range(readings):
                meter.add(n / 2, Speed(1200 - n % 1200))
            return round(Speed.looks / readings, 1)
      `,
      call: 'looks_per_reading(readings=7200)',
      want: '1.8',
      got: '1.8',
    },
    why: 'A loop inside a method that runs for every reading looks as slow as before, and one gust can throw out 1,000 readings at once. But a reading goes in once and comes out once, so an hour takes about two looks per reading. What is thrown out is older than the new reading and no stronger, so it could never be the strongest again.',
    theme: 'performance',
    rating: 1700,
  },
  {
    id: 'rescue-gift-fees',
    title: 'Let donors cover the card fee',
    ask: 'The card company keeps 1.5 percent of every charge, so a gift of 200.00 brings the mountain rescue team 197.00. Add a checkbox for donors who want to pay the fee on top of their gift. When it is ticked, the team gets the full gift.',
    claim: '`Gift` has a `covers_fee` flag. When it is set, the fee is added to what the card is charged, and the thank you note says how much that was. Other gifts work as before.',
    path: 'rescue/gifts.py',
    before: code`
      from dataclasses import dataclass

      FEE = 150  # what the card company keeps, in hundredths of a percent


      def card_fee(charged):
          """The fee on a charge of so many cents, to the nearest cent."""
          return (charged * FEE + 5000) // 10000


      @dataclass(frozen=True)
      class Gift:
          """What somebody gives to the rescue team. All amounts are in cents."""

          donor: str
          cents: int

          @property
          def received(self):
              """What the team gets, once the card company has taken its fee."""
              return self.cents - card_fee(self.cents)


      def thank_you(gift):
          """The first line of the note to a donor."""
          return f"Thank you for your gift of {gift.cents / 100:.2f}, {gift.donor}!"
    `,
    after: code`
      from dataclasses import dataclass

      FEE = 150  # what the card company keeps, in hundredths of a percent


      def card_fee(charged):
          """The fee on a charge of so many cents, to the nearest cent."""
          return (charged * FEE + 5000) // 10000


      @dataclass(frozen=True)
      class Gift:
          """What somebody gives to the rescue team. All amounts are in cents."""

          donor: str
          cents: int
          covers_fee: bool = False

          @property
          def charged(self):
              """What goes on the donor's card."""
              if self.covers_fee:
                  return self.cents + card_fee(self.cents)
              return self.cents

          @property
          def received(self):
              """What the team gets, once the card company has taken its fee."""
              return self.charged - card_fee(self.charged)


      def thank_you(gift):
          """The first line of the note to a donor."""
          note = f"Thank you for your gift of {gift.cents / 100:.2f}, {gift.donor}!"
          if gift.covers_fee:
              note += f" You also covered the card fee of {(gift.charged - gift.cents) / 100:.2f}."
          return note
    `,
    tests: {
      path: 'tests/test_gifts.py',
      text: code`
        from rescue.gifts import Gift, thank_you


        def test_the_fee_comes_off_a_gift():
            gift = Gift("Ana", 20000)
            assert (gift.charged, gift.received) == (20000, 19700)


        def test_a_donor_covers_the_fee():
            gift = Gift("Ben", 1000, covers_fee=True)
            assert (gift.charged, gift.received) == (1015, 1000)


        def test_thank_you():
            assert thank_you(Gift("Cleo", 2000, covers_fee=True)) == (
                "Thank you for your gift of 20.00, Cleo! You also covered the card fee of 0.30."
            )
      `,
    },
    verdict: 'reject',
    culprit: 'return self.cents + card_fee(self.cents)',
    proof: {
      setup: 'from rescue.gifts import Gift',
      call: 'Gift("Dora", 20000, covers_fee=True).received',
      want: '20000',
      got: '19995',
    },
    fix: [{ find: 'self.cents + card_fee(self.cents)', put: 'round(self.cents * 10000 / (10000 - FEE))' }],
    why: 'The card company takes its 1.5 percent from the whole charge, and the added fee is part of that. Of 203.00 it keeps 3.05, so the team gets 199.95 instead of 200.00. The charge has to be the gift divided by 0.985, which is 203.05. On the small gifts in the tests the difference is lost in the rounding.',
    theme: 'money',
    rating: 1350,
  },
]
