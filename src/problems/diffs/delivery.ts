import { code } from './types'
import type { DiffPuzzle } from './types'

/** What is left behind when a call fails, runs twice, overlaps with another one or is answered from a cache. */
export const delivery: DiffPuzzle[] = [
  {
    id: 'guest-review-translations',
    title: 'Translate each guest review once',
    ask: 'The hotel page translates every review again for every visitor, and the service charges by the character. Keep the translations in memory, so that a review is translated once per language. Guests correct a review now and then, and after that every visitor has to see the new text.',
    claim: 'Translations are kept in memory by review and language, so each one is paid for once. Visitors who read the language of the guest get the original text, as before.',
    path: 'hotel/reviews.py',
    before: code`
      """Guest reviews on the hotel page, in the language of the visitor."""


      class Reviews:
          """The reviews of one hotel. \`rows\` holds the language and the text of each."""

          def __init__(self, rows, translator):
              self._rows = rows
              self._translator = translator

          def text(self, review_id, language):
              """One review in \`language\`."""
              row = self._rows[review_id]
              if row["language"] == language:
                  return row["text"]
              return self._translator.translate(row["text"], language)

          def edit(self, review_id, text):
              """Save a review after its guest has corrected it."""
              self._rows[review_id]["text"] = text
    `,
    after: code`
      """Guest reviews on the hotel page, in the language of the visitor."""


      class Reviews:
          """The reviews of one hotel. \`rows\` holds the language and the text of each."""

          def __init__(self, rows, translator):
              self._rows = rows
              self._translator = translator
              self._translations = {}

          def text(self, review_id, language):
              """One review in \`language\`."""
              row = self._rows[review_id]
              if row["language"] == language:
                  return row["text"]
              key = (review_id, language)
              if key not in self._translations:
                  self._translations[key] = self._translator.translate(row["text"], language)
              return self._translations[key]

          def edit(self, review_id, text):
              """Save a review after its guest has corrected it."""
              self._rows[review_id]["text"] = text
              self._translations.pop(review_id, None)
    `,
    tests: {
      path: 'tests/test_reviews.py',
      text: code`
        from hotel.reviews import Reviews


        class Translator:
            """Marks a text with the language, and counts how often it is asked."""

            def __init__(self):
                self.asked = 0

            def translate(self, text, language):
                self.asked += 1
                return f"{text} [{language}]"


        def test_a_review_is_translated_once_per_language():
            translator = Translator()
            reviews = Reviews({31: {"language": "de", "text": "Tolle Aussicht"}}, translator)
            for language in ("en", "fr", "en", "fr"):
                assert reviews.text(31, language) == f"Tolle Aussicht [{language}]"
            assert translator.asked == 2


        def test_a_guest_corrects_a_review():
            reviews = Reviews({31: {"language": "de", "text": "Tole Ausicht"}}, Translator())
            reviews.edit(31, "Tolle Aussicht")
            assert reviews.text(31, "de") == "Tolle Aussicht"
      `,
    },
    verdict: 'reject',
    culprit: 'self._translations.pop(review_id, None)',
    also: ['key = (review_id, language)'],
    proof: {
      setup: code`
        from hotel.reviews import Reviews

        class Translator:
            def translate(self, text, language):
                return {"Tolle Aussicht": "Great view", "Keine Aussicht": "No view"}[text]

        reviews = Reviews({31: {"language": "de", "text": "Tolle Aussicht"}}, Translator())
        reviews.text(31, "en")
        reviews.edit(31, "Keine Aussicht")
      `,
      call: 'reviews.text(31, "en")',
      want: "'No view'",
      got: "'Great view'",
    },
    fix: [
      {
        find: '        self._translations.pop(review_id, None)',
        put: '        for key in list(self._translations):\n            if key[0] == review_id:\n                del self._translations[key]',
      },
    ],
    why: 'A translation is kept under the review and the language, but `edit` asks for the review alone. There is no such key, and with `None` as the default `pop` says nothing about it. The guest changes "Tolle Aussicht" to "Keine Aussicht", and English visitors go on reading "Great view" until the server restarts.',
    theme: 'caching',
    rating: 1200,
  },
  {
    id: 'airport-bag-list',
    title: 'Hand the crew the list of bags on board',
    ask: 'Add `close_flight`: it returns the bags on board and makes the belt ready for the next flight. The crew keeps that list until they land, so a bag that is scanned later must not turn up on it.',
    claim: 'Added `close_flight`. It returns the list of bags, and the belt goes on with an empty one. `scan` and `unload` are unchanged.',
    path: 'airport/belt.py',
    before: code`
      class Belt:
          """The loading belt at one gate. It serves one flight after the other."""

          def __init__(self, gate):
              self.gate = gate
              self._bags = []

          @property
          def count(self):
              """Bags on board, for the screen next to the belt."""
              return len(self._bags)

          def scan(self, tag):
              """A bag goes on board."""
              self._bags.append(tag)

          def unload(self, tag):
              """A bag comes back out, because its owner did not show up."""
              self._bags.remove(tag)
    `,
    after: code`
      class Belt:
          """The loading belt at one gate. It serves one flight after the other."""

          def __init__(self, gate):
              self.gate = gate
              self._bags = []

          @property
          def count(self):
              """Bags on board, for the screen next to the belt."""
              return len(self._bags)

          def scan(self, tag):
              """A bag goes on board."""
              self._bags.append(tag)

          def unload(self, tag):
              """A bag comes back out, because its owner did not show up."""
              self._bags.remove(tag)

          def close_flight(self):
              """The bags on board, in loading order. The next scan belongs to the next flight."""
              loaded, self._bags = self._bags, []
              return loaded
    `,
    tests: {
      path: 'tests/test_belt.py',
      text: code`
        from airport.belt import Belt


        def test_the_crew_gets_the_bags_on_board():
            belt = Belt("B7")
            for tag in ("LH-401", "LH-402", "LH-403"):
                belt.scan(tag)
            belt.unload("LH-402")
            assert belt.close_flight() == ["LH-401", "LH-403"]


        def test_the_belt_is_empty_for_the_next_flight():
            belt = Belt("B7")
            belt.scan("LH-401")
            belt.close_flight()
            assert belt.count == 0
      `,
    },
    verdict: 'merge',
    proof: {
      setup: code`
        from airport.belt import Belt

        belt = Belt("B7")
        belt.scan("LH-401")
        belt.scan("LH-402")
        on_board = belt.close_flight()
        belt.scan("TK-118")  # the next flight
      `,
      call: 'on_board',
      want: "['LH-401', 'LH-402']",
      got: "['LH-401', 'LH-402']",
    },
    why: '`close_flight` gives away the list of the belt itself, without a copy, and that looks like a leak. But the same line hands the belt a new, empty list. From then on only the crew holds the old one, so no later scan can reach it.',
    theme: 'state',
    rating: 1000,
  },
  {
    id: 'water-meter-readings',
    title: 'Send refused meter readings again',
    ask: 'When it is busy, the water board refuses some of the readings in a request. Send those again, up to three requests in all, and raise `Refused` with the readings that are left. The board bills every reading it takes, so none may be sent again once it was taken.',
    claim: '`upload` makes the next request from the positions that come back, and stops as soon as nothing is refused. After the third request it raises `Refused`, with the readings on it.',
    path: 'metering/upload.py',
    before: code`
      """Sends the readings of the water meters to the board, which bills them."""


      def reading(meter, day, liters):
          """One reading, in the form the board wants."""
          return {"meter": meter, "day": day, "liters": liters}


      def upload(board, readings):
          """Send the readings of one day."""
          board.submit(readings)
    `,
    after: code`
      """Sends the readings of the water meters to the board, which bills them."""

      REQUESTS = 3


      class Refused(Exception):
          """The board did not take these \`readings\`."""

          def __init__(self, readings):
              super().__init__(f"{len(readings)} readings were refused {REQUESTS} times")
              self.readings = readings


      def reading(meter, day, liters):
          """One reading, in the form the board wants."""
          return {"meter": meter, "day": day, "liters": liters}


      def upload(board, readings):
          """Send the readings of one day. Raises Refused when some are left."""
          left = readings
          for _ in range(REQUESTS):
              refused = board.submit(left)
              if not refused:
                  return
              left = [readings[position] for position in refused]
          raise Refused(left)
    `,
    context: {
      path: 'metering/board.py',
      text: code`
        class WaterBoard:
            """The interface for sending many readings at once."""

            def __init__(self, post):
                self._post = post

            def submit(self, readings):
                """Send readings. Returns the positions of those that were refused.

                Position 0 is the first reading of this request. All the others
                are taken, and a reading that is sent twice is billed twice.
                """
                return self._post("/readings", {"readings": readings})["refused"]
      `,
    },
    tests: {
      path: 'tests/test_upload.py',
      text: code`
        import pytest

        from metering.upload import Refused, reading, upload

        READINGS = [reading(f"M{n}", "2026-03-02", 1000 * n) for n in range(1, 5)]


        class Board:
            """Answers every request with the next list of positions."""

            def __init__(self, *answers):
                self.answers = list(answers)
                self.requests = []

            def submit(self, readings):
                self.requests.append([reading["meter"] for reading in readings])
                return self.answers.pop(0)


        def test_only_refused_readings_are_sent_again():
            board = Board([1, 3], [])
            upload(board, READINGS)
            assert board.requests == [["M1", "M2", "M3", "M4"], ["M2", "M4"]]


        def test_gives_up_after_three_requests():
            board = Board([0, 1, 2, 3], [0, 1, 2, 3], [0, 1, 2, 3])
            with pytest.raises(Refused) as caught:
                upload(board, READINGS)
            assert caught.value.readings == READINGS
            assert len(board.requests) == 3
      `,
    },
    verdict: 'reject',
    culprit: 'left = [readings[position] for position in refused]',
    proof: {
      setup: code`
        from metering.upload import upload

        billed = []
        busy = ["M3", "M3"]  # the board refuses this meter twice

        class Board:
            def submit(self, meters):
                refused = []
                for position, meter in enumerate(meters):
                    if meter in busy:
                        busy.remove(meter)
                        refused.append(position)
                    else:
                        billed.append(meter)
                return refused

        upload(Board(), ["M1", "M2", "M3"])
      `,
      call: 'billed',
      want: "['M1', 'M2', 'M3']",
      got: "['M1', 'M2', 'M1']",
    },
    fix: [{ find: 'readings[position]', put: 'left[position]' }],
    why: 'A position counts from the start of the request it answers, but the code always looks it up in the full list. When M3 is refused twice, the second answer is position 0, and in the full list that is M1. The household with M1 pays twice, and M3 is never sent again.',
    theme: 'errors',
    rating: 1500,
  },
  {
    id: 'family-tree-conflicts',
    title: 'Save family tree edits that overlap',
    ask: 'Relatives edit the same tree at the same time. Whoever saves second gets an error page that says `Conflict` and has to type it all again. Try again for them until it works. Nobody\'s edit may get lost on the way.',
    claim: 'When `save` raises `Conflict`, `change` tries again with the current version, as often as it has to. `add_person` and `remove_person` did not need a change.',
    path: 'family/edits.py',
    before: code`
      """Edits that relatives make to a shared family tree."""


      async def change(store, tree_id, edit):
          """Apply one edit to a tree. Raises Conflict when somebody else saved first."""
          version, people = await store.load(tree_id)
          await store.save(tree_id, edit(people), version)


      async def add_person(store, tree_id, name, parents=()):
          """Put somebody on the tree, below their parents."""
          await change(store, tree_id, lambda people: {**people, name: list(parents)})


      async def remove_person(store, tree_id, name):
          """Take somebody off the tree."""

          def without(people):
              return {who: parents for who, parents in people.items() if who != name}

          await change(store, tree_id, without)
    `,
    after: code`
      """Edits that relatives make to a shared family tree."""

      from family.store import Conflict


      async def change(store, tree_id, edit):
          """Apply one edit to a tree, also when somebody else saves first."""
          version, people = await store.load(tree_id)
          while True:
              try:
                  await store.save(tree_id, edit(people), version)
                  return
              except Conflict as conflict:
                  version = conflict.version


      async def add_person(store, tree_id, name, parents=()):
          """Put somebody on the tree, below their parents."""
          await change(store, tree_id, lambda people: {**people, name: list(parents)})


      async def remove_person(store, tree_id, name):
          """Take somebody off the tree."""

          def without(people):
              return {who: parents for who, parents in people.items() if who != name}

          await change(store, tree_id, without)
    `,
    context: {
      path: 'family/store.py',
      text: code`
        class Conflict(Exception):
            """Somebody else saved first. \`version\` is the one the tree is at now."""

            def __init__(self, version):
                super().__init__(f"the tree is at version {version}")
                self.version = version


        class TreeStore:
            """Family trees. Every save replaces the whole tree and adds one to its version."""

            def __init__(self):
                self._trees = {}

            async def load(self, tree_id):
                """The version and the people of a tree. A new one is at version 0."""
                return self._trees.get(tree_id, (0, {}))

            async def save(self, tree_id, people, version):
                """Save a tree that was loaded at \`version\`. Raises Conflict."""
                current, _ = await self.load(tree_id)
                if version != current:
                    raise Conflict(current)
                self._trees[tree_id] = (current + 1, people)
      `,
    },
    tests: {
      path: 'tests/test_edits.py',
      text: code`
        from family.edits import add_person, remove_person
        from family.store import TreeStore


        def run(coroutine):
            """The result of a coroutine that never has to wait."""
            try:
                coroutine.send(None)
            except StopIteration as done:
                return done.value


        class BusyStore(TreeStore):
            """Somebody else saves first, a few times in a row."""

            def __init__(self, conflicts):
                super().__init__()
                self.conflicts = conflicts

            async def save(self, tree_id, people, version):
                if self.conflicts:
                    self.conflicts -= 1
                    current, theirs = await self.load(tree_id)
                    await super().save(tree_id, theirs, current)
                await super().save(tree_id, people, version)


        def test_tries_again_until_it_works():
            store = BusyStore(conflicts=3)
            run(add_person(store, "ruiz", "Rosa"))
            assert run(store.load("ruiz")) == (4, {"Rosa": []})


        def test_somebody_is_taken_off_the_tree():
            store = TreeStore()
            run(add_person(store, "ruiz", "Rosa"))
            run(add_person(store, "ruiz", "Teo", parents=["Rosa"]))
            run(remove_person(store, "ruiz", "Teo"))
            assert run(store.load("ruiz")) == (3, {"Rosa": []})
      `,
    },
    verdict: 'reject',
    culprit: 'version = conflict.version',
    also: ['version, people = await store.load(tree_id)', 'await store.save(tree_id, edit(people), version)'],
    proof: {
      setup: code`
        from family.edits import add_person
        from family.store import TreeStore

        class Store(TreeStore):
            others = ["Teo"]

            async def save(self, *args):
                if self.others:  # a cousin saves first
                    await add_person(self, "ruiz", self.others.pop())
                await super().save(*args)

        def run(coroutine):
            try:
                coroutine.send(None)
            except StopIteration as done:
                return done.value

        store = Store()
        run(add_person(store, "ruiz", "Rosa"))
        version, people = run(store.load("ruiz"))
      `,
      call: 'sorted(people)',
      want: "['Rosa', 'Teo']",
      got: "['Rosa']",
    },
    fix: [
      {
        find: '        except Conflict as conflict:\n            version = conflict.version',
        put: '        except Conflict:\n            version, people = await store.load(tree_id)',
      },
    ],
    why: 'The second try has the current version, but `people` is still the tree from before the other save. The store checks only the version, so it takes the old copy without complaint. A cousin who adds Teo while Rosa is being saved finds him gone a second later, and nobody gets an error.',
    theme: 'concurrency',
    rating: 1600,
  },
  {
    id: 'party-room-codes',
    title: 'Free the room code when a room does not open',
    ask: 'Friends join a party game with a code such as WOLF. When loading the cards fails, or the host closes the app in the meantime, the code stays taken until a restart. Free it in both cases. The server runs on asyncio and cancels `open` when the host is gone.',
    claim: '`open` gives the code back when the cards do not arrive, and the error goes on to the caller. A room that did open keeps its code.',
    path: 'party/lobby.py',
    before: code`
      """Party game rooms, found by the code the host picked."""

      from dataclasses import dataclass, field


      class CodeTaken(Exception):
          """Another room has this code."""


      class NoRoom(Exception):
          """There is no open room with this code."""


      @dataclass
      class Room:
          host: str
          cards: list
          players: list = field(default_factory=list)


      class Lobby:
          def __init__(self, load_cards):
              self._load_cards = load_cards
              self._rooms = {}

          def codes(self):
              """Every code that is taken."""
              return sorted(self._rooms)

          async def open(self, code, host, deck):
              """Open a room under a code. Raises CodeTaken."""
              if code in self._rooms:
                  raise CodeTaken(code)
              self._rooms[code] = None  # nobody else gets it while the cards load
              cards = await self._load_cards(deck)
              self._rooms[code] = Room(host, cards)

          def join(self, code, player):
              """Add a player to an open room. Raises NoRoom."""
              room = self._rooms.get(code)
              if room is None:
                  raise NoRoom(code)
              room.players.append(player)
    `,
    after: code`
      """Party game rooms, found by the code the host picked."""

      from dataclasses import dataclass, field


      class CodeTaken(Exception):
          """Another room has this code."""


      class NoRoom(Exception):
          """There is no open room with this code."""


      @dataclass
      class Room:
          host: str
          cards: list
          players: list = field(default_factory=list)


      class Lobby:
          def __init__(self, load_cards):
              self._load_cards = load_cards
              self._rooms = {}

          def codes(self):
              """Every code that is taken."""
              return sorted(self._rooms)

          async def open(self, code, host, deck):
              """Open a room under a code. Raises CodeTaken."""
              if code in self._rooms:
                  raise CodeTaken(code)
              self._rooms[code] = None  # nobody else gets it while the cards load
              try:
                  cards = await self._load_cards(deck)
              except BaseException:
                  del self._rooms[code]
                  raise
              self._rooms[code] = Room(host, cards)

          def join(self, code, player):
              """Add a player to an open room. Raises NoRoom."""
              room = self._rooms.get(code)
              if room is None:
                  raise NoRoom(code)
              room.players.append(player)
    `,
    tests: {
      path: 'tests/test_lobby.py',
      text: code`
        import pytest

        from party.lobby import CodeTaken, Lobby


        def run(coroutine):
            """Run a coroutine that never has to wait."""
            with pytest.raises(StopIteration):
                coroutine.send(None)


        async def movies(deck):
            return ["Jaws", "Alien"]


        async def no_answer(deck):
            raise ConnectionError("no answer")


        def test_a_code_belongs_to_one_room():
            lobby = Lobby(movies)
            run(lobby.open("WOLF", "Ana", "movies"))
            with pytest.raises(CodeTaken):
                lobby.open("WOLF", "Ben", "movies").send(None)


        def test_a_room_that_fails_to_open_frees_its_code():
            lobby = Lobby(no_answer)
            with pytest.raises(ConnectionError):
                lobby.open("WOLF", "Ana", "movies").send(None)
            assert lobby.codes() == []
      `,
    },
    verdict: 'merge',
    proof: {
      setup: code`
        import types
        from asyncio import CancelledError
        from party.lobby import Lobby

        @types.coroutine
        def load_cards(deck):
            yield  # still loading

        lobby = Lobby(load_cards)
        opening = lobby.open("WOLF", "Ana", "movies")
        opening.send(None)
        try:
            opening.throw(CancelledError())  # Ana closes the app
        except CancelledError:
            pass
      `,
      call: 'lobby.codes()',
      want: '[]',
      got: '[]',
    },
    why: '`except BaseException` is usually a warning sign, and here it is needed. asyncio stops a coroutine with a `CancelledError`, which is not an `Exception`, so the usual `except Exception` would let it pass and WOLF would stay taken. The bare `raise` sends every error on, so nothing is swallowed.',
    theme: 'concurrency',
    rating: 1550,
  },
  {
    id: 'balloon-ride-cancel',
    title: 'Let guests cancel a balloon ride',
    ask: 'Let guests cancel their seat on a balloon ride in the app, so that somebody else can have it. The signal out in the field is bad and people tap Cancel twice, which must not give an error. We never sell more seats than the basket has.',
    claim: 'Added `cancel`. It takes the guest off the list and puts the seat back on sale. A second tap goes through without an error.',
    path: 'balloon/ride.py',
    before: code`
      class SoldOut(Exception):
          """Every seat on this ride is taken."""


      class Ride:
          """One morning in the balloon."""

          def __init__(self, seats):
              self.free = seats
              self._guests = set()

          def book(self, guest):
              """Give a guest a seat. Booking again changes nothing."""
              if guest in self._guests:
                  return
              if self.free == 0:
                  raise SoldOut
              self._guests.add(guest)
              self.free -= 1

          def guest_list(self):
              """The names the pilot checks before takeoff."""
              return sorted(self._guests)
    `,
    after: code`
      class SoldOut(Exception):
          """Every seat on this ride is taken."""


      class Ride:
          """One morning in the balloon."""

          def __init__(self, seats):
              self.free = seats
              self._guests = set()

          def book(self, guest):
              """Give a guest a seat. Booking again changes nothing."""
              if guest in self._guests:
                  return
              if self.free == 0:
                  raise SoldOut
              self._guests.add(guest)
              self.free -= 1

          def cancel(self, guest):
              """Put the seat of a guest back on sale. Canceling again is not an error."""
              self._guests.discard(guest)
              self.free += 1

          def guest_list(self):
              """The names the pilot checks before takeoff."""
              return sorted(self._guests)
    `,
    tests: {
      path: 'tests/test_ride.py',
      text: code`
        from balloon.ride import Ride


        def test_a_canceled_seat_is_for_sale_again():
            ride = Ride(seats=1)
            ride.book("Ana")
            ride.cancel("Ana")
            ride.book("Ben")
            assert ride.guest_list() == ["Ben"]


        def test_a_second_tap_is_not_an_error():
            ride = Ride(seats=12)
            ride.book("Ana")
            ride.book("Ben")
            ride.cancel("Ana")
            ride.cancel("Ana")
            assert ride.guest_list() == ["Ben"]
      `,
    },
    verdict: 'reject',
    culprit: 'self.free += 1',
    also: ['self._guests.discard(guest)'],
    proof: {
      setup: code`
        from balloon.ride import Ride

        ride = Ride(seats=12)
        ride.book("Ana")
        ride.cancel("Ana")
        ride.cancel("Ana")  # the second tap
      `,
      call: 'ride.free',
      want: '12',
      got: '13',
    },
    fix: [
      {
        find: '        self._guests.discard(guest)\n        self.free += 1',
        put: '        if guest in self._guests:\n            self._guests.remove(guest)\n            self.free += 1',
      },
    ],
    why: '`discard` says nothing when the guest is already off the list, and the next line runs all the same. Every extra tap puts a seat on sale that does not exist. A basket for 12 takes 13 bookings, and somebody is left standing in the field.',
    theme: 'state',
    rating: 900,
  },
  {
    id: 'audio-guide-lengths',
    title: 'Open the audio guide faster',
    ask: 'The list of stops shows how long each recording is, and measuring 60 of them takes 30 seconds. Keep the lengths, and measure again only what was swapped. Curators fix titles and swap recordings all day, and the list has to show that the next time it opens.',
    claim: 'The length of a recording is measured once and then kept by stop number. `put` and `swap_recording` drop it, so a new recording is measured again.',
    path: 'museum/guide.py',
    before: code`
      class AudioGuide:
          """The stops of a museum tour. Each has a title and a recording of its own."""

          def __init__(self, recordings):
              self._recordings = recordings
              self._stops = {}

          def put(self, number, title, file):
              """Add a stop, or replace the one with that number."""
              self._stops[number] = {"title": title, "file": file}

          def rename(self, number, title):
              self._stops[number]["title"] = title

          def swap_recording(self, number, file):
              self._stops[number]["file"] = file

          def rows(self):
              """The list of stops, with rows such as "7 The Lighthouse, 2:05"."""
              return [self._row(number) for number in sorted(self._stops)]

          def _row(self, number):
              stop = self._stops[number]
              minutes, seconds = divmod(self._recordings.seconds(stop["file"]), 60)
              return f"{number} {stop['title']}, {minutes}:{seconds:02}"
    `,
    after: code`
      class AudioGuide:
          """The stops of a museum tour. Each has a title and a recording of its own."""

          def __init__(self, recordings):
              self._recordings = recordings
              self._stops = {}
              self._seconds = {}

          def put(self, number, title, file):
              """Add a stop, or replace the one with that number."""
              self._stops[number] = {"title": title, "file": file}
              self._seconds.pop(number, None)

          def rename(self, number, title):
              self._stops[number]["title"] = title

          def swap_recording(self, number, file):
              self._stops[number]["file"] = file
              self._seconds.pop(number, None)

          def rows(self):
              """The list of stops, with rows such as "7 The Lighthouse, 2:05"."""
              return [self._row(number) for number in sorted(self._stops)]

          def _row(self, number):
              stop = self._stops[number]
              if number not in self._seconds:
                  self._seconds[number] = self._recordings.seconds(stop["file"])
              minutes, seconds = divmod(self._seconds[number], 60)
              return f"{number} {stop['title']}, {minutes}:{seconds:02}"
    `,
    context: {
      path: 'museum/recordings.py',
      text: code`
        class Recordings:
            """The sound files of the museum."""

            def __init__(self, decode):
                self._decode = decode

            def seconds(self, file):
                """How long a recording is, in whole seconds. Decoding it takes half a second."""
                samples, rate = self._decode(file)
                return round(len(samples) / rate)
      `,
    },
    tests: {
      path: 'tests/test_guide.py',
      text: code`
        from museum.guide import AudioGuide


        class Recordings:
            """Remembers which files it had to measure."""

            LENGTHS = {"7.mp3": 125, "7-new.mp3": 58, "8.mp3": 90}

            def __init__(self):
                self.measured = []

            def seconds(self, file):
                self.measured.append(file)
                return self.LENGTHS[file]


        def test_a_recording_is_measured_once():
            recordings = Recordings()
            guide = AudioGuide(recordings)
            guide.put(8, "Whales", "8.mp3")
            guide.put(7, "The Lighthouse", "7.mp3")
            for _ in range(3):
                assert guide.rows() == ["7 The Lighthouse, 2:05", "8 Whales, 1:30"]
            assert recordings.measured == ["7.mp3", "8.mp3"]


        def test_a_new_recording_shows_its_own_length():
            guide = AudioGuide(Recordings())
            guide.put(7, "The Lighthouse", "7.mp3")
            guide.rows()
            guide.swap_recording(7, "7-new.mp3")
            assert guide.rows() == ["7 The Lighthouse, 0:58"]
      `,
    },
    verdict: 'merge',
    proof: {
      setup: code`
        from museum.guide import AudioGuide

        class Recordings:
            def seconds(self, file):
                return 125

        guide = AudioGuide(Recordings())
        guide.put(7, "Lighthouse", "7.mp3")
        guide.rows()
        guide.rename(7, "The Lighthouse")
      `,
      call: 'guide.rows()',
      want: "['7 The Lighthouse, 2:05']",
      got: "['7 The Lighthouse, 2:05']",
    },
    why: 'Of the three methods that change a stop, only `rename` drops nothing, which looks forgotten. But a title has no say in how long a recording is, and only the seconds are kept. The title is read again for every row, so a corrected one shows right away.',
    theme: 'caching',
    rating: 1250,
  },
  {
    id: 'hike-climb',
    title: 'Work out the climb of a hike once',
    ask: 'A recorded hike has up to 40,000 points, and one view of its page reads `climb` and `distance` 30 times. Work each of them out once per hike. Many hikers cut off the walk from the car, and then both numbers have to be those of the shorter hike.',
    claim: '`climb` and `distance` are a `cached_property` now. Each is worked out the first time it is read and then kept on the hike, so there is no cache to clear. `cut` is unchanged.',
    path: 'hikes/hike.py',
    before: code`
      """Hikes that people record with their phone."""

      from dataclasses import dataclass, replace
      from itertools import pairwise
      from math import dist


      @dataclass(frozen=True)
      class Hike:
          """A title and the points on the way. A point is (east, north, height) in meters."""

          title: str
          points: tuple[tuple[float, float, float], ...]

          @property
          def distance(self):
              """Meters walked, as measured on a map."""
              return sum(dist(here[:2], there[:2]) for here, there in pairwise(self.points))

          @property
          def climb(self):
              """Meters gained uphill. The way down does not count."""
              return sum(max(0, there[2] - here[2]) for here, there in pairwise(self.points))

          def cut(self, first, last):
              """The same hike from one point to another, both included."""
              return replace(self, points=self.points[first : last + 1])
    `,
    after: code`
      """Hikes that people record with their phone."""

      from dataclasses import dataclass, replace
      from functools import cached_property
      from itertools import pairwise
      from math import dist


      @dataclass(frozen=True)
      class Hike:
          """A title and the points on the way. A point is (east, north, height) in meters."""

          title: str
          points: tuple[tuple[float, float, float], ...]

          @cached_property
          def distance(self):
              """Meters walked, as measured on a map."""
              return sum(dist(here[:2], there[:2]) for here, there in pairwise(self.points))

          @cached_property
          def climb(self):
              """Meters gained uphill. The way down does not count."""
              return sum(max(0, there[2] - here[2]) for here, there in pairwise(self.points))

          def cut(self, first, last):
              """The same hike from one point to another, both included."""
              return replace(self, points=self.points[first : last + 1])
    `,
    context: {
      path: 'hikes/page.py',
      text: code`
        """What the page of a hike shows."""


        def headline(hike):
            """The line at the top."""
            return f"{hike.title}, {hike.distance / 1000:.1f} km, {hike.climb:.0f} m up"


        def nearby(hike, others):
            """Hikes close by, each with how much more or less it climbs."""
            return [f"{other.title}: {other.climb - hike.climb:+.0f} m" for other in others]
      `,
    },
    tests: {
      path: 'tests/test_hike.py',
      text: code`
        from hikes.hike import Hike

        POINTS = ((0, 0, 400), (0, 900, 800), (0, 1500, 650), (0, 2600, 1300))


        def test_distance_and_climb():
            hike = Hike("Rigi", POINTS)
            assert hike.distance == 2600
            assert hike.climb == 400 + 650


        def test_cut_keeps_both_ends():
            hike = Hike("Rigi", POINTS).cut(1, 3)
            assert (hike.title, hike.points) == ("Rigi", POINTS[1:])
            assert hike.distance == 1700
      `,
    },
    verdict: 'merge',
    proof: {
      setup: code`
        from hikes.hike import Hike

        hike = Hike("Rigi", ((0, 0, 400), (0, 900, 800), (0, 2600, 1300)))
      `,
      call: '(hike.climb, hike.cut(1, 2).climb)',
      want: '(900, 500)',
      got: '(900, 500)',
    },
    why: 'A frozen dataclass refuses `hike.climb = 900`, but `cached_property` writes the number straight into the `__dict__` of the object, past that check. And `cut` cannot carry an old number along: `replace` builds a new `Hike` from the title and the points alone, so the shorter one works out its own.',
    theme: 'caching',
    rating: 1700,
  },
  {
    id: 'stadium-gate-scans',
    title: 'Send ticket scans to the office in batches',
    ask: 'Every gate of the stadium sends each ticket scan on its own, and before kickoff the office cannot keep up. Collect the scans and send them together. A timer calls `flush` every second and waits for it to end. No scan may go missing, not even when a request fails.',
    claim: '`scan` only puts the ticket on a list now, and `flush` sends what is on it. After a failed request the scans are still there for the next one.',
    path: 'stadium/gate.py',
    before: code`
      class Gate:
          """One entrance of the stadium. It tells the office who came in."""

          def __init__(self, name, send):
              self.name = name
              self._send = send

          async def scan(self, ticket):
              """Let somebody in."""
              await self._send([{"gate": self.name, "ticket": ticket}])
    `,
    after: code`
      class Gate:
          """One entrance of the stadium. It tells the office who came in."""

          def __init__(self, name, send):
              self.name = name
              self._send = send
              self._waiting = []

          async def scan(self, ticket):
              """Let somebody in. The office hears about it with the next \`flush\`."""
              self._waiting.append({"gate": self.name, "ticket": ticket})

          async def flush(self):
              """Send the scans that are waiting. They stay when the request fails."""
              if not self._waiting:
                  return
              batch = list(self._waiting)
              await self._send(batch)
              self._waiting.clear()
    `,
    tests: {
      path: 'tests/test_gate.py',
      text: code`
        import pytest

        from stadium.gate import Gate


        class Office:
            """Keeps the tickets it hears about, and is down for the first few requests."""

            def __init__(self, failures=0):
                self.failures = failures
                self.requests = []

            async def send(self, batch):
                if self.failures:
                    self.failures -= 1
                    raise ConnectionError("no answer")
                self.requests.append([scan["ticket"] for scan in batch])


        def run(coroutine):
            """Run a coroutine that never has to wait."""
            with pytest.raises(StopIteration):
                coroutine.send(None)


        def test_scans_go_out_together():
            office = Office()
            gate = Gate("north", office.send)
            run(gate.scan("T-1"))
            run(gate.scan("T-2"))
            run(gate.flush())
            run(gate.flush())
            assert office.requests == [["T-1", "T-2"]]


        def test_a_failed_request_is_made_again():
            office = Office(failures=1)
            gate = Gate("north", office.send)
            run(gate.scan("T-1"))
            with pytest.raises(ConnectionError):
                gate.flush().send(None)
            run(gate.scan("T-2"))
            run(gate.flush())
            assert office.requests == [["T-1", "T-2"]]
      `,
    },
    verdict: 'reject',
    culprit: 'self._waiting.clear()',
    also: ['await self._send(batch)', 'batch = list(self._waiting)'],
    proof: {
      setup: code`
        from stadium.gate import Gate

        heard = []

        async def send(batch):
            heard.extend(scan["ticket"] for scan in batch)
            if heard == ["T-1"]:
                await gate.scan("T-2")  # comes in before the office has answered

        def run(coroutine):
            try:
                coroutine.send(None)
            except StopIteration:
                pass

        gate = Gate("north", send)
        for call in (gate.scan("T-1"), gate.flush(), gate.flush()):
            run(call)
      `,
      call: 'heard',
      want: "['T-1', 'T-2']",
      got: "['T-1']",
    },
    fix: [{ find: 'self._waiting.clear()', put: 'del self._waiting[: len(batch)]' }],
    why: 'People keep walking in while `flush` waits for the office, and their scans go on the same list. `clear` then throws away everything on it, not only the batch that was sent. The fuller the gate, the more guests the office never hears about.',
    theme: 'concurrency',
    rating: 1500,
  },
  {
    id: 'observatory-domes',
    title: 'Give the dome back when an observation fails',
    ask: 'When an observation fails, its dome stays reserved and nobody gets in until the morning. Give it back in that case too. The night script runs one plan after the other, and writes the error of a failed plan in its log before it goes on.',
    claim: 'Added `Reservation`, which takes the dome when a `with` block begins and gives it back when the block ends, with or without an error. `run_plan` does its work inside one.',
    path: 'observatory/plans.py',
    before: code`
      """Runs observing plans in the domes of the observatory."""


      def run_plan(domes, dome, observer, targets, observe):
          """Take an image of every target. Returns the images in that order."""
          domes.take(dome, observer)
          images = [observe(dome, target) for target in targets]
          domes.give_back(dome, observer)
          return images
    `,
    after: code`
      """Runs observing plans in the domes of the observatory."""


      class Reservation:
          """Keeps a dome for one observer during a \`with\` block."""

          def __init__(self, domes, dome, observer):
              self._domes = domes
              self._dome = dome
              self._observer = observer

          def __enter__(self):
              self._domes.take(self._dome, self._observer)
              return self

          def __exit__(self, *error):
              return self._domes.give_back(self._dome, self._observer)


      def run_plan(domes, dome, observer, targets, observe):
          """Take an image of every target. Returns the images in that order."""
          with Reservation(domes, dome, observer):
              return [observe(dome, target) for target in targets]
    `,
    context: {
      path: 'observatory/domes.py',
      text: code`
        class DomeTaken(Exception):
            """Somebody else is observing in there."""


        class Domes:
            """Who has which dome. The website and the night script share it."""

            def __init__(self):
                self._observers = {}

            def take(self, dome, observer):
                """Reserve a dome. Raises DomeTaken."""
                if dome in self._observers:
                    raise DomeTaken(dome)
                self._observers[dome] = observer

            def give_back(self, dome, observer):
                """Free a dome. Returns whether this observer had it."""
                if self._observers.get(dome) != observer:
                    return False
                del self._observers[dome]
                return True
      `,
    },
    tests: {
      path: 'tests/test_plans.py',
      text: code`
        from contextlib import suppress

        from observatory.domes import Domes
        from observatory.plans import run_plan


        def test_one_image_per_target():
            def observe(dome, target):
                return f"{dome}/{target}.fits"

            images = run_plan(Domes(), "north", "Ana", ["M31", "M42"], observe)
            assert images == ["north/M31.fits", "north/M42.fits"]


        def test_the_dome_is_free_after_a_failure():
            def observe(dome, target):
                raise TimeoutError("the camera does not answer")

            domes = Domes()
            with suppress(TimeoutError):
                run_plan(domes, "north", "Ana", ["M31"], observe)
            domes.take("north", "Ben")
      `,
    },
    verdict: 'reject',
    culprit: 'return self._domes.give_back(self._dome, self._observer)',
    also: ['def __exit__(self, *error):'],
    proof: {
      setup: code`
        from observatory.domes import Domes
        from observatory.plans import run_plan

        def observe(dome, target):
            raise TimeoutError("the camera does not answer")
      `,
      call: 'run_plan(Domes(), "north", "Ana", ["M31"], observe)',
      want: 'raises TimeoutError',
      got: 'None',
    },
    fix: [{ find: 'return self._domes.give_back(', put: 'self._domes.give_back(' }],
    why: 'When `__exit__` returns something true, Python takes the error as dealt with and drops it. `give_back` returns `True` when it worked, so the timeout ends right there. The night script gets `None` and logs nothing, and the astronomer finds out in the morning that there are no images.',
    theme: 'errors',
    rating: 1800,
  },
  {
    id: 'birdwatching-notebooks',
    title: 'Import a field notebook',
    ask: 'Birdwatchers type their field notebooks into a file, one sighting per line. Add `import_notebook`. When a line cannot be read, raise `BadLine` with the number of that line and add nothing: people correct it and then import the whole file again.',
    claim: 'Added `import_notebook`, which reads every line with `parse` and adds the sightings to the rest. A `BadLine` says which line it was and shows what is in it.',
    path: 'birds/sightings.py',
    before: code`
      """The sightings of a birdwatching club."""


      class Sightings:
          def __init__(self):
              self.rows = []

          def add(self, day, species, count):
              """One sighting, from the form on the website."""
              self.rows.append((day, species, count))

          def total(self, species):
              """Birds of one species, over all days."""
              return sum(count for _, name, count in self.rows if name == species)
    `,
    after: code`
      """The sightings of a birdwatching club."""

      from datetime import date


      class BadLine(ValueError):
          """A line of a notebook that cannot be read."""


      def parse(number, line):
          """The sighting in a line such as "2026-04-18; Kingfisher; 2"."""
          try:
              day, species, count = line.split(";")
              return date.fromisoformat(day.strip()), species.strip(), int(count)
          except ValueError:
              raise BadLine(f"line {number}: {line}") from None


      class Sightings:
          def __init__(self):
              self.rows = []

          def add(self, day, species, count):
              """One sighting, from the form on the website."""
              self.rows.append((day, species, count))

          def import_notebook(self, lines):
              """Add all sightings of a notebook. Raises BadLine."""
              self.rows += [parse(number, line) for number, line in enumerate(lines, start=1)]

          def total(self, species):
              """Birds of one species, over all days."""
              return sum(count for _, name, count in self.rows if name == species)
    `,
    tests: {
      path: 'tests/test_sightings.py',
      text: code`
        import pytest

        from birds.sightings import BadLine, Sightings


        def test_a_notebook_is_added_to_the_rest():
            sightings = Sightings()
            sightings.import_notebook(["2026-04-18; Kingfisher; 2", "2026-04-18; Gray heron; 1"])
            sightings.import_notebook(["2026-04-25; Kingfisher; 3"])
            assert sightings.total("Kingfisher") == 5
            assert len(sightings.rows) == 3


        @pytest.mark.parametrize("line", ["2026-04-18; Kingfisher", "18.4.2026; Kingfisher; 2"])
        def test_a_bad_line_is_named(line):
            with pytest.raises(BadLine) as caught:
                Sightings().import_notebook([line])
            assert str(caught.value) == f"line 1: {line}"
      `,
    },
    verdict: 'merge',
    proof: {
      setup: code`
        from birds.sightings import BadLine, Sightings

        sightings = Sightings()
        try:
            sightings.import_notebook(["2026-04-18; Kingfisher; 2", "2026-04-18; Gray heron; one"])
        except BadLine:
            pass
      `,
      call: 'sightings.rows',
      want: '[]',
      got: '[]',
    },
    why: 'It looks as if the kingfishers are in by the time the second line fails. But Python builds the whole list in the brackets first, and `+=` only runs once every line could be read. With `extend` and a generator the rows would go in one by one, and the second import would count those birds twice.',
    theme: 'errors',
    rating: 1200,
  },
  {
    id: 'school-bus-routes',
    title: 'Turn the bus route into a dataclass',
    ask: 'Every new field on `Route` has to go into `__init__`, `__repr__` and `__eq__`, and one of them is always forgotten. Let a dataclass write all three. For the code that works with routes nothing may change.',
    claim: '`Route` is a dataclass now. The arguments keep their names and their order, and a route prints and compares the way it did.',
    path: 'buses/route.py',
    before: code`
      """The routes of the school buses."""


      class Route:
          """The stops of one bus on one day."""

          def __init__(self, day, driver, stops):
              self.day = day
              self.driver = driver
              self.stops = list(stops)

          def __repr__(self):
              return f"Route(day={self.day!r}, driver={self.driver!r}, stops={self.stops!r})"

          def __eq__(self, other):
              if other.__class__ is not self.__class__:
                  return NotImplemented
              return (self.day, self.driver, self.stops) == (other.day, other.driver, other.stops)

          def add_stop(self, stop, after):
              """Put in a stop right behind another one."""
              self.stops.insert(self.stops.index(after) + 1, stop)

          def skip_stop(self, stop):
              """Leave out a stop."""
              self.stops.remove(stop)
    `,
    after: code`
      """The routes of the school buses."""

      from dataclasses import dataclass


      @dataclass
      class Route:
          """The stops of one bus on one day."""

          day: str
          driver: str
          stops: list[str]

          def add_stop(self, stop, after):
              """Put in a stop right behind another one."""
              self.stops.insert(self.stops.index(after) + 1, stop)

          def skip_stop(self, stop):
              """Leave out a stop."""
              self.stops.remove(stop)
    `,
    context: {
      path: 'buses/planner.py',
      text: code`
        from buses.route import Route

        DAYS = ("Mon", "Tue", "Wed", "Thu", "Fri")


        def plan_week(driver, stops):
            """A route for every school day. The office then changes them one by one."""
            return {day: Route(day, driver, stops) for day in DAYS}
      `,
    },
    tests: {
      path: 'tests/test_route.py',
      text: code`
        from buses.planner import plan_week
        from buses.route import Route


        def test_prints_and_compares():
            route = Route("Mon", "Ana", ["Elm St", "School"])
            assert repr(route) == "Route(day='Mon', driver='Ana', stops=['Elm St', 'School'])"
            assert route == Route("Mon", "Ana", ["Elm St", "School"])
            assert route != Route("Tue", "Ana", ["Elm St", "School"])


        def test_a_stop_goes_in_behind_another():
            route = Route("Mon", "Ana", ["Elm St", "School"])
            route.add_stop("Pool", after="Elm St")
            assert route.stops == ["Elm St", "Pool", "School"]


        def test_a_week_has_a_route_for_every_day():
            week = plan_week("Ana", ["Elm St", "School"])
            assert [route.day for route in week.values()] == ["Mon", "Tue", "Wed", "Thu", "Fri"]
      `,
    },
    verdict: 'reject',
    culprit: 'stops: list[str]',
    also: ['@dataclass'],
    proof: {
      setup: code`
        from buses.planner import plan_week

        week = plan_week("Ana", ["Elm St", "School"])
        week["Wed"].add_stop("Pool", after="Elm St")
      `,
      call: 'week["Thu"].stops',
      want: "['Elm St', 'School']",
      got: "['Elm St', 'Pool', 'School']",
    },
    fix: [
      {
        find: '    stops: list[str]\n',
        put: '    stops: list[str]\n\n    def __post_init__(self):\n        self.stops = list(self.stops)\n',
      },
    ],
    why: 'The old `__init__` made a copy with `list(stops)`. The one that a dataclass writes keeps the list it is given, and `plan_week` gives the same list to all five days. The office adds the pool on Wednesday, and the bus drives there every day of the week.',
    theme: 'state',
    rating: 1400,
  },
]
