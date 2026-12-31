import { code } from './types'
import type { DiffPuzzle } from './types'

/** Error handling, security and performance: what a service does on a bad day and on a big one. */
export const service: DiffPuzzle[] = [
  {
    id: 'feed-card-authors',
    title: 'Show the author on every feed card',
    ask: 'Every feed card needs the name and photo of its author. The directory is a network call away, and a page of 50 posts is often the work of three or four people, so look each of them up only once per page.',
    claim: 'Cards now have `name` and `photo`. `feed_cards` takes the directory as an argument and keeps the people it has seen in a dictionary while it builds the page.',
    path: 'feed/cards.py',
    before: code`
      """The cards on the activity feed."""

      PREVIEW = 80


      def preview(text):
          """The first line of a post, cut to fit on a card."""
          line = text.strip().partition("\n")[0]
          return line if len(line) <= PREVIEW else line[: PREVIEW - 3] + "..."


      def feed_cards(posts):
          """One card per post, newest first."""
          cards = []
          for post in sorted(posts, key=lambda post: post["at"], reverse=True):
              cards.append({"id": post["id"], "text": preview(post["text"])})
          return cards
    `,
    after: code`
      """The cards on the activity feed."""

      PREVIEW = 80


      def preview(text):
          """The first line of a post, cut to fit on a card."""
          line = text.strip().partition("\n")[0]
          return line if len(line) <= PREVIEW else line[: PREVIEW - 3] + "..."


      def feed_cards(posts, directory):
          """One card per post, newest first, with its author on it."""
          people = {}
          cards = []
          for post in sorted(posts, key=lambda post: post["at"], reverse=True):
              author = people.setdefault(post["author"], directory.person(post["author"]))
              cards.append({
                  "id": post["id"],
                  "text": preview(post["text"]),
                  "name": author["name"],
                  "photo": author["photo"],
              })
          return cards
    `,
    context: {
      path: 'people/directory.py',
      text: code`
        class Directory:
            """Everybody in the company. The data lives in another service."""

            def __init__(self, client):
                self._client = client

            def person(self, person_id):
                """The name and photo of one person. One request."""
                return self._client.get(f"/people/{person_id}")
      `,
    },
    tests: {
      path: 'tests/test_cards.py',
      text: code`
        from feed.cards import feed_cards
        from people.directory import Directory

        PEOPLE = {
            "/people/ana": {"name": "Ana Ruiz", "photo": "ana.png"},
            "/people/ben": {"name": "Ben Cole", "photo": "ben.png"},
        }


        class Client:
            def get(self, path):
                return PEOPLE[path]


        def post(number, author):
            return {"id": number, "at": number, "author": author, "text": "Hello"}


        def test_newest_first():
            cards = feed_cards([post(1, "ana"), post(2, "ben")], Directory(Client()))
            assert [card["id"] for card in cards] == [2, 1]


        def test_every_card_has_its_author():
            posts = [post(1, "ana"), post(2, "ben"), post(3, "ana")]
            cards = feed_cards(posts, Directory(Client()))
            assert [card["name"] for card in cards] == ["Ana Ruiz", "Ben Cole", "Ana Ruiz"]
            assert cards[1]["photo"] == "ben.png"
      `,
    },
    verdict: 'reject',
    culprit: 'author = people.setdefault(post["author"], directory.person(post["author"]))',
    proof: {
      setup: code`
        from feed.cards import feed_cards
        from people.directory import Directory

        def requests_for(posts, authors):
            sent = []

            class Client:
                def get(self, path):
                    sent.append(path)
                    return {"name": path, "photo": "me.png"}

            page = [{"id": n, "at": n, "author": n % authors, "text": "Hi"} for n in range(posts)]
            feed_cards(page, Directory(Client()))
            return len(sent)
      `,
      call: 'requests_for(posts=50, authors=3)',
      want: '3',
      got: '50',
    },
    fix: [
      {
        find: '        author = people.setdefault(post["author"], directory.person(post["author"]))',
        put: '        if post["author"] not in people:\n            people[post["author"]] = directory.person(post["author"])\n        author = people[post["author"]]',
      },
    ],
    why: 'Python works out both arguments before `setdefault` looks into the dictionary. So `directory.person` runs for every post, whether the author is known or not. A page of 50 posts by three people costs 50 requests, and the feed is as slow as if nothing was kept.',
    theme: 'performance',
    rating: 1200,
  },
  {
    id: 'unknown-slash-command',
    title: 'Answer slash commands that do not exist',
    ask: 'A slash command that does not exist crashes the bot with a `KeyError`. Reply with the commands there are instead. Anything that goes wrong inside a command still has to reach the server, which reports it.',
    claim: '`handle` replies with the commands there are when it does not know the name. The list comes from `names()`, so it is always complete.',
    path: 'chat/commands.py',
    before: code`
      """Slash commands in a chat room."""


      class Commands:
          def __init__(self):
              self._commands = {}

          def command(self, name):
              """Registers a function as /name. It gets the room and the rest of the line."""

              def register(function):
                  self._commands[name] = function
                  return function

              return register

          def names(self):
              """Every command, the way people type it."""
              return [f"/{name}" for name in sorted(self._commands)]

          def handle(self, room, text):
              """The reply to post, or None for an ordinary message."""
              if not text.startswith("/"):
                  return None
              name, _, rest = text[1:].partition(" ")
              return self._commands[name](room, rest.strip())
    `,
    after: code`
      """Slash commands in a chat room."""


      class Commands:
          def __init__(self):
              self._commands = {}

          def command(self, name):
              """Registers a function as /name. It gets the room and the rest of the line."""

              def register(function):
                  self._commands[name] = function
                  return function

              return register

          def names(self):
              """Every command, the way people type it."""
              return [f"/{name}" for name in sorted(self._commands)]

          def handle(self, room, text):
              """The reply to post, or None for an ordinary message."""
              if not text.startswith("/"):
                  return None
              name, _, rest = text[1:].partition(" ")
              try:
                  return self._commands[name](room, rest.strip())
              except KeyError:
                  known = ", ".join(self.names())
                  return f"There is no /{name}. Try {known}."
    `,
    tests: {
      path: 'tests/test_commands.py',
      text: code`
        import pytest

        from chat.commands import Commands

        commands = Commands()


        @commands.command("topic")
        def topic(room, text):
            if room["locked"]:
                raise PermissionError("the topic is locked")
            room["topic"] = text
            return f"Topic: {text}"


        def test_a_command_gets_the_rest_of_the_line():
            assert commands.handle({"locked": False}, "/topic Release day") == "Topic: Release day"


        def test_an_unknown_command_lists_the_others():
            assert commands.handle({}, "/tpoic Release day") == "There is no /tpoic. Try /topic."


        def test_an_error_in_a_command_goes_up():
            with pytest.raises(PermissionError):
                commands.handle({"locked": True}, "/topic Release day")
      `,
    },
    verdict: 'reject',
    culprit: 'return self._commands[name](room, rest.strip())',
    proof: {
      setup: code`
        from chat.commands import Commands

        commands = Commands()

        @commands.command("kick")
        def kick(room, person):
            del room["members"][person]
            return f"{person} is out"

        room = {"members": {"ana": "admin"}}
      `,
      call: 'commands.handle(room, "/kick zoe")',
      want: 'raises KeyError',
      got: "'There is no /kick. Try /kick.'",
    },
    fix: [
      {
        find: '            return self._commands[name](room, rest.strip())',
        put: '            command = self._commands[name]',
      },
      {
        find: '            return f"There is no /{name}. Try {known}."',
        put: '            return f"There is no /{name}. Try {known}."\n        return command(room, rest.strip())',
      },
    ],
    why: 'The `try` covers the command as well as the lookup. When `/kick zoe` fails with a `KeyError` of its own, the room reads "There is no /kick. Try /kick." The server never hears of it, so nobody fixes the command.',
    theme: 'errors',
    rating: 1300,
  },
  {
    id: 'forecast-fallback-errors',
    title: 'Shorten the error list in the forecast fallback',
    ask: 'When a download fails, the app shows the last forecast it saved. The `except` for that lists four errors, and nobody remembers why. Make it shorter. What leads to the saved forecast, and what does not, has to stay the same.',
    claim: 'The four names are one now, `OSError`, and the `socket` import went with them. An answer that is not JSON still raises, as before.',
    path: 'weather/forecasts.py',
    before: code`
      """Forecasts by city, with a fallback for a bad connection."""

      import json
      import socket


      class Forecasts:
          def __init__(self, download, saved):
              self._download = download
              self._saved = saved

          def today(self, city):
              """The newest forecast, or the last one we saved when the download fails."""
              try:
                  forecast = json.loads(self._download(city))
              except (ConnectionError, TimeoutError, IOError, socket.timeout):
                  return self._saved.get(city)
              self._saved[city] = forecast
              return forecast
    `,
    after: code`
      """Forecasts by city, with a fallback for a bad connection."""

      import json


      class Forecasts:
          def __init__(self, download, saved):
              self._download = download
              self._saved = saved

          def today(self, city):
              """The newest forecast, or the last one we saved when the download fails."""
              try:
                  forecast = json.loads(self._download(city))
              except OSError:
                  return self._saved.get(city)
              self._saved[city] = forecast
              return forecast
    `,
    tests: {
      path: 'tests/test_forecasts.py',
      text: code`
        import pytest

        from weather.forecasts import Forecasts

        RAIN = {"sky": "rain"}


        def failing(error):
            def download(city):
                raise error

            return download


        def test_a_new_forecast_is_saved():
            saved = {"Hue": RAIN}
            assert Forecasts(lambda city: '{"sky": "clear"}', saved).today("Hue") == {"sky": "clear"}
            assert saved == {"Hue": {"sky": "clear"}}


        def test_no_connection_shows_the_saved_one():
            for error in (ConnectionError(), TimeoutError()):
                assert Forecasts(failing(error), {"Hue": RAIN}).today("Hue") == RAIN


        def test_an_answer_that_is_not_json():
            with pytest.raises(ValueError):
                Forecasts(lambda city: "<html>", {"Hue": RAIN}).today("Hue")
      `,
    },
    verdict: 'merge',
    proof: {
      setup: code`
        from weather.forecasts import Forecasts

        def locked(city):
            raise PermissionError("the download folder is locked")

        app = Forecasts(locked, {"Hue": {"sky": "rain"}})
      `,
      call: '(issubclass(PermissionError, IOError), app.today("Hue"))',
      want: "(True, {'sky': 'rain'})",
      got: "(True, {'sky': 'rain'})",
    },
    why: '`OSError` looks much wider than the four names, but one of them was `IOError`, and since Python 3.3 that is only another name for `OSError`. The other three are kinds of `OSError` as well. So the short version catches exactly what the long one did, down to a locked folder.',
    theme: 'errors',
    rating: 1300,
  },
  {
    id: 'cancel-appointment',
    title: 'Let patients cancel an appointment',
    ask: 'Let patients cancel an appointment from its page in the app. The id is part of the address, so anybody can type in another one. The appointment of somebody else has to look like one that does not exist.',
    claim: 'Added `cancel`. `details` no longer compares the patient itself, because `Book.find` takes the patient as well.',
    path: 'clinic/patient_app.py',
    before: code`
      """What patients can do in the app. \`patient_id\` comes from the session."""

      from clinic.book import NotFound


      class PatientApp:
          def __init__(self, book):
              self._book = book

          def booked(self, patient_id):
              """The ids of this patient's appointments, for the home page."""
              return [row["id"] for row in self._book.all_of(patient_id) if row["status"] == "booked"]

          def details(self, patient_id, appointment_id):
              """One appointment, for its own page."""
              row = self._book.find(appointment_id, patient_id)
              if row["patient_id"] != patient_id:
                  raise NotFound(appointment_id)
              return {"doctor": row["doctor"], "at": row["at"], "status": row["status"]}
    `,
    after: code`
      """What patients can do in the app. \`patient_id\` comes from the session."""


      class PatientApp:
          def __init__(self, book):
              self._book = book

          def booked(self, patient_id):
              """The ids of this patient's appointments, for the home page."""
              return [row["id"] for row in self._book.all_of(patient_id) if row["status"] == "booked"]

          def details(self, patient_id, appointment_id):
              """One appointment, for its own page."""
              row = self._book.find(appointment_id, patient_id)
              return {"doctor": row["doctor"], "at": row["at"], "status": row["status"]}

          def cancel(self, patient_id, appointment_id):
              """Cancel one appointment. It stays in the book as canceled."""
              row = self._book.find(appointment_id, patient_id)
              row["status"] = "canceled"
              self._book.save(row)
    `,
    context: {
      path: 'clinic/book.py',
      text: code`
        class NotFound(Exception):
            """The app shows this as a 404."""


        class Book:
            """Every appointment of the clinic, booked or canceled."""

            def __init__(self, rows):
                self._rows = {row["id"]: row for row in rows}

            def find(self, appointment_id, patient_id):
                """One appointment of this patient, as a copy."""
                row = self._rows.get(appointment_id)
                if row is None or row["patient_id"] != patient_id:
                    raise NotFound(appointment_id)
                return dict(row)

            def all_of(self, patient_id):
                return [dict(row) for row in self._rows.values() if row["patient_id"] == patient_id]

            def save(self, row):
                self._rows[row["id"]] = row
      `,
    },
    tests: {
      path: 'tests/test_patient_app.py',
      text: code`
        import pytest

        from clinic.book import Book, NotFound
        from clinic.patient_app import PatientApp


        def booking(appointment_id, patient_id):
            return {"id": appointment_id, "patient_id": patient_id, "doctor": "Dr. Osei",
                    "at": "2026-05-04 09:30", "status": "booked"}


        def test_a_canceled_appointment_leaves_the_home_page():
            app = PatientApp(Book([booking("a41", "ana"), booking("a42", "ana")]))
            app.cancel("ana", "a41")
            assert app.booked("ana") == ["a42"]
            assert app.details("ana", "a41")["status"] == "canceled"


        def test_an_id_that_does_not_exist():
            app = PatientApp(Book([booking("a41", "ana")]))
            with pytest.raises(NotFound):
                app.cancel("ana", "a99")
      `,
    },
    verdict: 'merge',
    proof: {
      setup: code`
        from clinic.book import Book
        from clinic.patient_app import PatientApp

        anas_appointment = "a41"
        app = PatientApp(Book([{"id": "a41", "patient_id": "ana", "status": "booked"}]))
      `,
      call: 'app.cancel("ben", anas_appointment)',
      want: 'raises NotFound',
      got: 'raises NotFound',
    },
    why: 'The check is in `Book.find`. It returns a row only when `patient_id` matches and raises `NotFound` for the rest, so the lines that went away could never do anything. When Ben sends the id of Ana\'s appointment, `cancel` stops on its first line.',
    theme: 'security',
    rating: 1300,
  },
  {
    id: 'parcel-statuses',
    title: 'Load parcel statuses in bulk',
    ask: 'The dispatch board sends the carrier one request per parcel, which takes minutes with 5,000 parcels. Use the bulk lookup, so that 5,000 parcels cost 25 requests at most.',
    claim: '`load_statuses` sends the tracking numbers in chunks of `MAX_NUMBERS`. `open_parcels` did not have to change.',
    path: 'dispatch/board.py',
    before: code`
      """The dispatch board: every parcel that is still under way."""

      DONE = {"delivered", "returned"}


      def load_statuses(carrier, parcels):
          """Status by tracking number, for all of \`parcels\`."""
          return {parcel["number"]: carrier.status(parcel["number"]) for parcel in parcels}


      def open_parcels(carrier, parcels):
          """The parcels to show, in the order they were shipped."""
          statuses = load_statuses(carrier, parcels)
          return [
              {**parcel, "status": statuses[parcel["number"]]}
              for parcel in parcels
              if statuses[parcel["number"]] not in DONE
          ]
    `,
    after: code`
      """The dispatch board: every parcel that is still under way."""

      from itertools import batched

      from dispatch.carrier import MAX_NUMBERS

      DONE = {"delivered", "returned"}


      def load_statuses(carrier, parcels):
          """Status by tracking number, for all of \`parcels\`."""
          numbers = [parcel["number"] for parcel in parcels]
          statuses = {}
          for chunk in batched(numbers, MAX_NUMBERS):
              statuses.update(carrier.statuses(chunk))
          return statuses


      def open_parcels(carrier, parcels):
          """The parcels to show, in the order they were shipped."""
          statuses = load_statuses(carrier, parcels)
          return [
              {**parcel, "status": statuses[parcel["number"]]}
              for parcel in parcels
              if statuses[parcel["number"]] not in DONE
          ]
    `,
    context: {
      path: 'dispatch/carrier.py',
      text: code`
        MAX_NUMBERS = 200


        class Carrier:
            """The tracking service of the carrier."""

            def __init__(self, post):
                self._post = post

            def status(self, number):
                """The status of one parcel. One request."""
                return self.statuses([number])[number]

            def statuses(self, numbers):
                """Status by tracking number, "unknown" for a new one. One request."""
                if len(numbers) > MAX_NUMBERS:
                    raise ValueError(f"at most {MAX_NUMBERS} numbers per request")
                found = self._post("/track", {"numbers": list(numbers)})
                return {number: found.get(number, "unknown") for number in numbers}
      `,
    },
    tests: {
      path: 'tests/test_board.py',
      text: code`
        from dispatch.board import open_parcels
        from dispatch.carrier import Carrier

        TRACKING = {"P1": "in transit", "P2": "delivered", "P4": "in transit"}


        def post(path, body):
            return {number: TRACKING[number] for number in body["numbers"] if number in TRACKING}


        def numbers_on_the_board(*numbers):
            parcels = [{"number": number} for number in numbers]
            return [parcel["number"] for parcel in open_parcels(Carrier(post), parcels)]


        def test_delivered_parcels_are_left_out():
            assert numbers_on_the_board("P1", "P2", "P4") == ["P1", "P4"]


        def test_a_new_parcel_stays_on_the_board():
            assert numbers_on_the_board("P3", "P1") == ["P3", "P1"]
      `,
    },
    verdict: 'merge',
    proof: {
      setup: code`
        from dispatch.board import open_parcels
        from dispatch.carrier import Carrier

        def requests_for(parcels):
            sent = []

            def post(path, body):
                sent.append(body)
                return {}

            open_parcels(Carrier(post), [{"number": f"P{n}"} for n in range(parcels)])
            return len(sent)
      `,
      call: 'requests_for(parcels=5000)',
      want: '25',
      got: '25',
    },
    why: 'There is still a request inside a loop, but the loop runs once per chunk of 200 numbers, not once per parcel. That makes 25 requests for 5,000 parcels, and the carrier refuses larger chunks, so it cannot be done with fewer.',
    theme: 'performance',
    rating: 1050,
  },
  {
    id: 'expiring-share-links',
    title: 'Give share links an end time',
    ask: 'A share link opens one file without signing in, and it works forever. Give it an end time. The link holds the file number, the end time and a signature, and once anybody changes any of that it must not open anything. Links sent out before this change may stop working.',
    claim: 'Links now carry `expires`, and the signature covers it together with the file number. `open` checks the signature first, then the time.',
    path: 'sharing/links.py',
    before: code`
      """Links that open a shared file without signing in."""

      import hashlib
      import hmac
      from urllib.parse import parse_qs, urlencode


      class BadLink(Exception):
          """The link is incomplete or was changed."""


      class ShareLinks:
          def __init__(self, key):
              self._key = key

          def _sign(self, file_id):
              message = f"{file_id}".encode()
              return hmac.new(self._key, message, hashlib.sha256).hexdigest()

          def create(self, file_id):
              """The query string of a link to one file."""
              return urlencode({"file": file_id, "sig": self._sign(file_id)})

          def open(self, query):
              """The number of the file to show. Raises BadLink."""
              fields = parse_qs(query)
              try:
                  file_id = int(fields["file"][0])
                  sig = fields["sig"][0]
              except (KeyError, ValueError):
                  raise BadLink("incomplete") from None
              if not hmac.compare_digest(sig.encode(), self._sign(file_id).encode()):
                  raise BadLink("changed")
              return file_id
    `,
    after: code`
      """Links that open a shared file without signing in, up to a set time."""

      import hashlib
      import hmac
      from urllib.parse import parse_qs, urlencode


      class BadLink(Exception):
          """The link is incomplete, was changed or has run out."""


      class ShareLinks:
          def __init__(self, key):
              self._key = key

          def _sign(self, file_id, expires):
              message = f"{file_id}{expires}".encode()
              return hmac.new(self._key, message, hashlib.sha256).hexdigest()

          def create(self, file_id, expires):
              """The query string of a link to one file. \`expires\` is in whole epoch seconds."""
              sig = self._sign(file_id, expires)
              return urlencode({"file": file_id, "expires": expires, "sig": sig})

          def open(self, query, now):
              """The number of the file to show. Raises BadLink."""
              fields = parse_qs(query)
              try:
                  file_id = int(fields["file"][0])
                  expires = int(fields["expires"][0])
                  sig = fields["sig"][0]
              except (KeyError, ValueError):
                  raise BadLink("incomplete") from None
              if not hmac.compare_digest(sig.encode(), self._sign(file_id, expires).encode()):
                  raise BadLink("changed")
              if now > expires:
                  raise BadLink("expired")
              return file_id
    `,
    tests: {
      path: 'tests/test_links.py',
      text: code`
        import pytest

        from sharing.links import BadLink, ShareLinks

        links = ShareLinks(b"a long random key")


        def test_a_link_opens_its_file():
            assert links.open(links.create(4121, expires=2000), now=1999) == 4121


        def test_a_link_runs_out():
            with pytest.raises(BadLink):
                links.open(links.create(4121, expires=2000), now=2001)


        @pytest.mark.parametrize("old, new", [
            ("file=4121", "file=4122"),
            ("expires=2000", "expires=9000"),
        ])
        def test_a_changed_link_is_refused(old, new):
            link = links.create(4121, expires=2000)
            with pytest.raises(BadLink):
                links.open(link.replace(old, new), now=1999)
      `,
    },
    verdict: 'reject',
    culprit: 'message = f"{file_id}{expires}".encode()',
    proof: {
      setup: code`
        from sharing.links import ShareLinks

        links = ShareLinks(b"a long random key")
        now = 1767000000
        link = links.create(4121, expires=1767225600)
      `,
      call: 'links.open(link.replace("file=4121&expires=1", "file=412&expires=11"), now)',
      want: 'raises BadLink',
      got: '412',
    },
    fix: [{ find: 'f"{file_id}{expires}"', put: 'f"{file_id}:{expires}"' }],
    why: 'The two numbers are signed as one row of digits. File 4121 until 1767225600 and file 412 until 11767225600 give the same row, so they share a signature. Anybody with a link to the first file can open the second one, until the year 2342.',
    theme: 'security',
    rating: 1750,
  },
  {
    id: 'member-pronouns',
    title: 'Let members edit their pronouns',
    ask: 'Members can change their own name, bio and time zone, and nothing else. Let them change their pronouns as well. The `Member` class already has the field.',
    claim: 'Pronouns can be edited now. `EDITABLE` is read from the `Member` class, so the next profile field will need no change here.',
    path: 'community/profiles.py',
    before: code`
      """Profile changes that members make themselves."""

      EDITABLE = {"name", "bio", "time_zone"}


      class Profiles:
          def __init__(self, members):
              self._members = members

          def update(self, member_id, changes):
              """Save what the app sent, and return the member.

              Older apps send fields that are gone by now. Those are ignored.
              """
              member = self._members[member_id]
              for name, value in changes.items():
                  if name in EDITABLE:
                      setattr(member, name, value)
              return member
    `,
    after: code`
      """Profile changes that members make themselves."""

      from dataclasses import fields

      from community.member import Member

      EDITABLE = {field.name for field in fields(Member)}


      class Profiles:
          def __init__(self, members):
              self._members = members

          def update(self, member_id, changes):
              """Save what the app sent, and return the member.

              Older apps send fields that are gone by now. Those are ignored.
              """
              member = self._members[member_id]
              for name, value in changes.items():
                  if name in EDITABLE:
                      setattr(member, name, value)
              return member
    `,
    context: {
      path: 'community/member.py',
      text: code`
        from dataclasses import dataclass


        @dataclass
        class Member:
            id: int
            email: str
            name: str
            bio: str = ""
            time_zone: str = "UTC"
            pronouns: str = ""
            role: str = "member"
      `,
    },
    tests: {
      path: 'tests/test_profiles.py',
      text: code`
        from community.member import Member
        from community.profiles import Profiles


        def profiles():
            return Profiles({7: Member(7, "ana@example.com", "Ana")})


        def test_pronouns_are_saved():
            member = profiles().update(7, {"pronouns": "she/her", "bio": "Potter"})
            assert (member.pronouns, member.bio) == ("she/her", "Potter")


        def test_a_field_from_an_old_app_is_ignored():
            member = profiles().update(7, {"name": "Ana R.", "favorite_color": "teal"})
            assert member.name == "Ana R."
            assert not hasattr(member, "favorite_color")
      `,
    },
    verdict: 'reject',
    culprit: 'EDITABLE = {field.name for field in fields(Member)}',
    also: ['if name in EDITABLE:', 'setattr(member, name, value)'],
    proof: {
      setup: code`
        from community.member import Member
        from community.profiles import Profiles

        profiles = Profiles({7: Member(7, "ana@example.com", "Ana")})
      `,
      call: 'profiles.update(7, {"role": "owner"}).role',
      want: "'member'",
      got: "'owner'",
    },
    fix: [
      {
        find: 'EDITABLE = {field.name for field in fields(Member)}',
        put: 'EDITABLE = {"name", "bio", "time_zone", "pronouns"}',
      },
    ],
    why: '`Member` also holds the `id`, the `email` and the `role`, and now members can change those too. Whoever adds `"role": "owner"` to the request owns the community. The short list was what kept those fields out.',
    theme: 'security',
    rating: 1000,
  },
  {
    id: 'half-written-stock-file',
    title: 'Never show the marketplace half a stock file',
    ask: 'The marketplace reads `stock.csv` whenever it likes. An hourly export died in the middle last week, and half the shop was delisted. The marketplace must always find a complete file, so after a failed export that is the last good one. It ignores other files in the folder.',
    claim: 'The export goes to a `.part` file first, and `os.replace` moves that into place at the end. The new helper `replacing` does both.',
    path: 'shop/stock_export.py',
    before: code`
      """The stock file that the marketplace picks up."""

      import csv


      def export_stock(items, path):
          """Write one line per item. Returns how many there were."""
          count = 0
          with open(path, "w", newline="", encoding="utf-8") as handle:
              rows = csv.writer(handle)
              rows.writerow(["sku", "on_hand"])
              for item in items:
                  rows.writerow([item["sku"], item["on_hand"]])
                  count += 1
          return count
    `,
    after: code`
      """The stock file that the marketplace picks up."""

      import csv
      import os
      from contextlib import contextmanager


      @contextmanager
      def replacing(path):
          """A file to write to, which takes the place of \`path\` when the block is done."""
          draft = f"{path}.part"
          with open(draft, "w", newline="", encoding="utf-8") as handle:
              yield handle
          os.replace(draft, path)


      def export_stock(items, path):
          """Write one line per item. Returns how many there were."""
          count = 0
          with replacing(path) as handle:
              rows = csv.writer(handle)
              rows.writerow(["sku", "on_hand"])
              for item in items:
                  rows.writerow([item["sku"], item["on_hand"]])
                  count += 1
          return count
    `,
    tests: {
      path: 'tests/test_stock_export.py',
      text: code`
        from shop.stock_export import export_stock


        def test_one_line_per_item(tmp_path):
            path = tmp_path / "stock.csv"
            items = [{"sku": "MUG-1", "on_hand": 12}, {"sku": "TEE-7", "on_hand": 0}]
            assert export_stock(items, path) == 2
            assert path.read_text().splitlines() == ["sku,on_hand", "MUG-1,12", "TEE-7,0"]


        def test_a_new_export_replaces_the_last_one(tmp_path):
            path = tmp_path / "stock.csv"
            export_stock([{"sku": "MUG-1", "on_hand": 12}], path)
            export_stock([{"sku": "MUG-1", "on_hand": 11}], path)
            assert path.read_text().splitlines() == ["sku,on_hand", "MUG-1,11"]
      `,
    },
    verdict: 'merge',
    proof: {
      setup: code`
        from pathlib import Path
        from shop.stock_export import export_stock

        def items():
            yield {"sku": "MUG-1", "on_hand": 12}
            raise ConnectionError("the warehouse does not answer")

        path = Path("stock.csv")
        path.write_text("the last good file")
        try:
            export_stock(items(), path)
        except ConnectionError:
            pass
      `,
      call: 'path.read_text()',
      want: "'the last good file'",
      got: "'the last good file'",
    },
    why: 'There is no `try` around the `yield`, and none is needed. An error in the block comes back in at the `yield`, closes the draft and leaves the helper, so `os.replace` never runs. In a `finally`, it would have published half a file.',
    theme: 'errors',
    rating: 1500,
  },
  {
    id: 'subscriber-import',
    title: 'Explain why a subscriber import failed',
    ask: 'Uploading the wrong file to a mailing list gives an error page. The upload page should say what is wrong with the file instead. `BadFile` already has a message written for customers.',
    claim: 'The call to the reader is in a `try` now. The message of a `BadFile` goes to the upload page, and nobody is added to the list in that case.',
    path: 'mailing/transfer.py',
    before: code`
      """Moves a mailing list in and out of the product."""

      from mailing.files import read_addresses


      def import_file(audience, lines):
          """Add everybody in an uploaded file. Returns the message for the upload page."""
          size = len(audience)
          audience.update(read_addresses(lines))
          return f"New subscribers: {len(audience) - size}. In total: {len(audience)}."


      def export_file(audience):
          """The whole list, in the format that \`import_file\` reads."""
          return ["email", *sorted(audience)]
    `,
    after: code`
      """Moves a mailing list in and out of the product."""

      from mailing.files import BadFile, read_addresses


      def import_file(audience, lines, read=read_addresses):
          """Add everybody in an uploaded file. Returns the message for the upload page."""
          try:
              addresses = read(lines)
          except BadFile as error:
              return f"Nothing was imported: {error}."

          size = len(audience)
          audience.update(addresses)
          return f"New subscribers: {len(audience) - size}. In total: {len(audience)}."


      def export_file(audience):
          """The whole list, in the format that \`import_file\` reads."""
          return ["email", *sorted(audience)]
    `,
    context: {
      path: 'mailing/files.py',
      text: code`
        class BadFile(Exception):
            """The file is not a list of subscribers. The message is fit to show."""


        def read_addresses(lines):
            """The addresses in a file, one per line below the heading "email"."""
            rows = iter(lines)
            if next(rows, "").strip().lower() != "email":
                raise BadFile("the email column is missing")
            for row in rows:
                if row.strip():
                    yield row.strip().lower()
      `,
    },
    tests: {
      path: 'tests/test_transfer.py',
      text: code`
        from mailing.files import BadFile
        from mailing.transfer import import_file


        def test_new_subscribers_are_counted():
            audience = {"ana@example.com"}
            message = import_file(audience, ["email", "ana@example.com", "ben@example.com"])
            assert message == "New subscribers: 1. In total: 2."
            assert audience == {"ana@example.com", "ben@example.com"}


        def test_a_bad_file_is_explained():
            def read(lines):
                raise BadFile("the email column is missing")

            message = import_file(set(), ["name,phone"], read=read)
            assert message == "Nothing was imported: the email column is missing."
      `,
    },
    verdict: 'reject',
    culprit: 'addresses = read(lines)',
    also: ['audience.update(addresses)'],
    proof: {
      setup: 'from mailing.transfer import import_file',
      call: 'import_file(set(), ["name,phone", "Ana,555-0142"])',
      want: "'Nothing was imported: the email column is missing.'",
      got: 'raises BadFile',
    },
    fix: [{ find: 'addresses = read(lines)', put: 'addresses = list(read(lines))' }],
    why: '`read_addresses` contains a `yield`, so calling it runs none of its code. The heading is only checked when `update` asks for the first address, after the `try` is over, and the customer still gets the error page. The stand-in in the test raises at once, which the real reader never does.',
    theme: 'errors',
    rating: 1600,
  },
  {
    id: 'free-phone-numbers',
    title: 'Free the phone numbers of people who leave',
    ask: 'When somebody leaves, HR calls `disconnect` once, and their numbers have to be free for the next person. People have an extension, a direct number, or both.',
    claim: 'Added `disconnect`. Not everybody has both numbers, so a missing one is not an error.',
    path: 'office/switchboard.py',
    before: code`
      """Who picks up which number."""

      from dataclasses import dataclass


      class Taken(Exception):
          """Somebody already has that number."""


      @dataclass(frozen=True)
      class Employee:
          name: str
          extension: str | None = None
          direct: str | None = None


      class Switchboard:
          def __init__(self):
              self._extensions = {}
              self._direct = {}

          def connect(self, employee):
              """Send calls to somebody new. Raises Taken when a number is in use."""
              if employee.extension in self._extensions or employee.direct in self._direct:
                  raise Taken(employee.name)
              if employee.extension:
                  self._extensions[employee.extension] = employee.name
              if employee.direct:
                  self._direct[employee.direct] = employee.name
    `,
    after: code`
      """Who picks up which number."""

      from contextlib import suppress
      from dataclasses import dataclass


      class Taken(Exception):
          """Somebody already has that number."""


      @dataclass(frozen=True)
      class Employee:
          name: str
          extension: str | None = None
          direct: str | None = None


      class Switchboard:
          def __init__(self):
              self._extensions = {}
              self._direct = {}

          def connect(self, employee):
              """Send calls to somebody new. Raises Taken when a number is in use."""
              if employee.extension in self._extensions or employee.direct in self._direct:
                  raise Taken(employee.name)
              if employee.extension:
                  self._extensions[employee.extension] = employee.name
              if employee.direct:
                  self._direct[employee.direct] = employee.name

          def disconnect(self, employee):
              """Free the numbers of somebody who has left."""
              with suppress(KeyError):
                  del self._extensions[employee.extension]
                  del self._direct[employee.direct]
    `,
    tests: {
      path: 'tests/test_switchboard.py',
      text: code`
        from office.switchboard import Employee, Switchboard


        def test_both_numbers_go_to_the_next_person():
            board = Switchboard()
            ana = Employee("Ana", extension="204", direct="555-0142")
            board.connect(ana)
            board.disconnect(ana)
            board.connect(Employee("Ben", extension="204", direct="555-0142"))


        def test_somebody_without_a_direct_number():
            board = Switchboard()
            cai = Employee("Cai", extension="310")
            board.connect(cai)
            board.disconnect(cai)
            board.connect(Employee("Dina", extension="310"))
      `,
    },
    verdict: 'reject',
    culprit: 'with suppress(KeyError):',
    also: ['del self._extensions[employee.extension]', 'del self._direct[employee.direct]'],
    proof: {
      setup: code`
        from office.switchboard import Employee, Switchboard

        board = Switchboard()
        ana = Employee("Ana", direct="555-0142")
        board.connect(ana)
        board.disconnect(ana)
      `,
      call: 'board.connect(Employee("Ben", direct="555-0142"))',
      want: 'None',
      got: 'raises Taken',
    },
    fix: [
      {
        find: '            del self._direct[employee.direct]',
        put: '        with suppress(KeyError):\n            del self._direct[employee.direct]',
      },
    ],
    why: '`suppress` leaves the whole block at the first `KeyError`. Somebody with only a direct number has no extension to delete, so the second `del` never runs. The number stays with a person who has left, and the next one cannot have it.',
    theme: 'errors',
    rating: 1250,
  },
  {
    id: 'sync-log-connection',
    title: 'Name the connection in the sync log',
    ask: 'The sync log does not say which connection a line is about, so support cannot use it. Name the connection in every line. Everybody in support reads this log, so an access token must never be in it.',
    claim: 'All three lines now include the connection. Nothing else about the sync has changed.',
    path: 'calendars/sync.py',
    before: code`
      class CalendarSync:
          """Copies new events out of the calendars that customers connect."""

          def __init__(self, client, store, log):
              self._client = client
              self._store = store
              self._log = log

          def run(self, connection):
              """Save the events that are new. Returns how many there were."""
              since = self._store.last_sync(connection.id)
              self._log.info("sync started")
              try:
                  events = self._client.events_since(connection.token, since)
              except ConnectionError:
                  self._log.error("sync failed")
                  raise
              for event in events:
                  self._store.save(connection.id, event)
              self._log.info("sync done, %d new events", len(events))
              return len(events)
    `,
    after: code`
      class CalendarSync:
          """Copies new events out of the calendars that customers connect."""

          def __init__(self, client, store, log):
              self._client = client
              self._store = store
              self._log = log

          def run(self, connection):
              """Save the events that are new. Returns how many there were."""
              since = self._store.last_sync(connection.id)
              self._log.info("sync started: %s", connection)
              try:
                  events = self._client.events_since(connection.token, since)
              except ConnectionError:
                  self._log.error("sync failed: %s", connection)
                  raise
              for event in events:
                  self._store.save(connection.id, event)
              self._log.info("sync done: %s, %d new events", connection, len(events))
              return len(events)
    `,
    context: {
      path: 'calendars/connection.py',
      text: code`
        from dataclasses import dataclass, field


        @dataclass(frozen=True)
        class Connection:
            """A calendar that a customer has connected."""

            id: str
            provider: str
            token: str = field(repr=False)
      `,
    },
    tests: {
      path: 'tests/test_sync.py',
      text: code`
        import pytest

        from calendars.connection import Connection
        from calendars.sync import CalendarSync


        class Log:
            def __init__(self):
                self.lines = []

            def info(self, text, *args):
                self.lines.append(text % args)

            error = info


        class Store:
            def __init__(self):
                self.saved = []

            def last_sync(self, connection_id):
                return "2026-03-01"

            def save(self, connection_id, event):
                self.saved.append((connection_id, event))


        class Client:
            def __init__(self, events=None):
                self.events = events

            def events_since(self, token, since):
                if self.events is None:
                    raise ConnectionError("no answer")
                return self.events


        def test_new_events_are_saved_and_logged():
            store, log = Store(), Log()
            sync = CalendarSync(Client(["standup", "lunch"]), store, log)
            assert sync.run(Connection("c7", "outlook", "token")) == 2
            assert store.saved == [("c7", "standup"), ("c7", "lunch")]
            assert all("c7" in line for line in log.lines)


        def test_a_failed_sync_names_the_connection():
            log = Log()
            with pytest.raises(ConnectionError):
                CalendarSync(Client(), Store(), log).run(Connection("c7", "outlook", "token"))
            assert log.lines[-1].startswith("sync failed") and "c7" in log.lines[-1]
      `,
    },
    verdict: 'merge',
    proof: {
      setup: code`
        from calendars.connection import Connection
        from calendars.sync import CalendarSync

        class Log:
            def __init__(self):
                self.lines = []

            def info(self, text, *args):
                self.lines.append(text % args)

        class Client:
            def events_since(self, token, since):
                return []

        class Store:
            def last_sync(self, connection_id):
                return "2026-03-01"

        log = Log()
        CalendarSync(Client(), Store(), log).run(Connection("c7", "outlook", token="ya29.a0AfB"))
      `,
      call: 'log.lines[0]',
      want: '"sync started: Connection(id=\'c7\', provider=\'outlook\')"',
      got: '"sync started: Connection(id=\'c7\', provider=\'outlook\')"',
    },
    why: 'Each line does log the whole `Connection`, but its `token` is declared with `field(repr=False)`, and a dataclass leaves such a field out of its text. Support sees the id and the provider, and nothing that opens a calendar.',
    theme: 'security',
    rating: 1300,
  },
  {
    id: 'monthly-usage-report',
    title: 'Add the monthly usage report',
    ask: 'Show what a customer\'s usage cost on each day of a month, and in total. A large customer uses around 400 products, nearly all of them every day. One price lookup takes 50 ms, and the page gives up after 30 seconds.',
    claim: 'Added `month_report` on top of `day_cost`. Prices go through an `lru_cache` that lives as long as one report, so the next report starts with fresh prices.',
    path: 'billing/usage.py',
    before: code`
      """What a customer's usage costs, in cents."""


      def day_cost(units, price):
          """The cost of one day. \`units\` holds the units used by product id."""
          return sum(count * price(product_id) for product_id, count in units.items())


      def today_cost(units, catalog):
          """What today has cost so far, for the banner on the home page."""
          return day_cost(units, catalog.price)
    `,
    after: code`
      """What a customer's usage costs, in cents."""

      from functools import lru_cache


      def day_cost(units, price):
          """The cost of one day. \`units\` holds the units used by product id."""
          return sum(count * price(product_id) for product_id, count in units.items())


      def today_cost(units, catalog):
          """What today has cost so far, for the banner on the home page."""
          return day_cost(units, catalog.price)


      def month_report(usage, catalog):
          """The cost of each day and of the month. \`usage\` holds the units of a day by date."""

          @lru_cache
          def price(product_id):
              return catalog.price(product_id)

          days = {date: day_cost(units, price) for date, units in usage.items()}
          return {"days": days, "total": sum(days.values())}
    `,
    context: {
      path: 'billing/catalog.py',
      text: code`
        class Catalog:
            """The products we sell. Prices live in the finance system."""

            def __init__(self, finance):
                self._finance = finance

            def price(self, product_id):
                """The price of one unit, in cents. One lookup, about 50 ms."""
                return self._finance.get(f"/products/{product_id}")["unit_price"]
      `,
    },
    tests: {
      path: 'tests/test_usage.py',
      text: code`
        from billing.catalog import Catalog
        from billing.usage import month_report

        USAGE = {
            "2026-03-01": {"cpu": 10, "disk": 2},
            "2026-03-02": {"cpu": 4, "disk": 2},
            "2026-03-03": {"disk": 1},
        }


        class Finance:
            def __init__(self):
                self.lookups = []

            def get(self, path):
                self.lookups.append(path)
                return {"unit_price": {"/products/cpu": 3, "/products/disk": 5}[path]}


        def test_each_day_and_the_total():
            report = month_report(USAGE, Catalog(Finance()))
            assert report["days"] == {"2026-03-01": 40, "2026-03-02": 22, "2026-03-03": 5}
            assert report["total"] == 67


        def test_a_price_is_looked_up_once():
            finance = Finance()
            month_report(USAGE, Catalog(finance))
            assert finance.lookups == ["/products/cpu", "/products/disk"]
      `,
    },
    verdict: 'reject',
    culprit: '@lru_cache',
    also: ['def price(product_id):', 'return catalog.price(product_id)'],
    proof: {
      setup: code`
        from billing.catalog import Catalog
        from billing.usage import month_report

        def lookups_for(products, days):
            asked = []

            class Finance:
                def get(self, path):
                    asked.append(path)
                    return {"unit_price": 2}

            units = {f"p{n}": 1 for n in range(products)}
            month_report({day: units for day in range(days)}, Catalog(Finance()))
            return len(asked)
      `,
      call: 'lookups_for(products=400, days=31)',
      want: '400',
      got: '12400',
    },
    fix: [{ find: '@lru_cache', put: '@lru_cache(maxsize=None)' }],
    why: 'Unless told otherwise, `lru_cache` keeps only the 128 results used last. With 400 products in the same order every day, each price is thrown out before it comes up again. A month takes 12,400 lookups, about ten minutes, instead of 400 and 20 seconds, so large customers never see their report.',
    theme: 'performance',
    rating: 1700,
  },
  {
    id: 'log-tail-reads',
    title: 'Stop reading whole logs for the tail view',
    ask: 'The tail view shows the newest 100 lines of 30 servers. To get them it reads every log in full, and some hold millions of lines. `newest_first()` hands out one line at a time and each one is a read, so 100 lines should cost little more than 100 reads.',
    claim: '`latest` merges the logs with `heapq.merge` and keeps the first `count` lines. The sort is gone, because every log already comes newest first.',
    path: 'logs/tail.py',
    before: code`
      """The tail view: the newest log lines of all servers together."""


      def latest(logs, count=100):
          """The newest \`count\` lines, newest first."""
          lines = []
          for log in logs:
              lines.extend(log.newest_first())
          lines.sort(key=lambda line: line["at"], reverse=True)
          return lines[:count]


      def as_text(lines):
          """What the view prints, one row per line."""
          return "\n".join(f"{line['at']} {line['server']} {line['text']}" for line in lines)
    `,
    after: code`
      """The tail view: the newest log lines of all servers together."""

      import heapq
      from itertools import islice


      def latest(logs, count=100):
          """The newest \`count\` lines, newest first."""
          streams = [log.newest_first() for log in logs]
          merged = heapq.merge(*streams, key=lambda line: line["at"], reverse=True)
          return list(islice(merged, count))


      def as_text(lines):
          """What the view prints, one row per line."""
          return "\n".join(f"{line['at']} {line['server']} {line['text']}" for line in lines)
    `,
    tests: {
      path: 'tests/test_tail.py',
      text: code`
        from logs.tail import latest


        class Log:
            def __init__(self, server, *times):
                self.server = server
                self.times = times

            def newest_first(self):
                for at in sorted(self.times, reverse=True):
                    yield {"at": at, "server": self.server, "text": "ok"}


        def test_servers_are_mixed_by_time():
            lines = latest([Log("web-1", 1, 4, 6), Log("web-2", 2, 5)], count=3)
            assert [(line["at"], line["server"]) for line in lines] == [
                (6, "web-1"), (5, "web-2"), (4, "web-1"),
            ]


        def test_fewer_lines_than_asked_for():
            assert len(latest([Log("web-1", 1), Log("web-2")])) == 1
      `,
    },
    verdict: 'merge',
    proof: {
      setup: code`
        from logs.tail import latest

        def reads_for(servers, lines, count):
            reads = []

            class Log:
                def newest_first(self):
                    for at in range(lines, 0, -1):
                        reads.append(at)
                        yield {"at": at, "server": "web", "text": "ok"}

            latest([Log() for _ in range(servers)], count)
            return len(reads)
      `,
      call: 'reads_for(servers=30, lines=1000, count=100)',
      want: '129',
      got: '129',
    },
    why: '`*streams` unpacks a list of 30 generators, not the lines in them. `heapq.merge` keeps one line of each log in hand and reads the next one only when that line is used. That is 30 reads to begin with and 99 more, out of 30,000 lines in this run.',
    theme: 'performance',
    rating: 1600,
  },
]
