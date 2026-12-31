import { code } from './types'
import type { DiffPuzzle } from './types'

/** First and last, dates and clocks, ties and order: the cases at the edge of an ask. */
export const edges: DiffPuzzle[] = [
  {
    id: 'quiet-nights',
    title: 'Let people pick their quiet nights',
    ask: 'The phone stays silent every night from 22:00 until 7:00 the next morning. Let people pick the nights, such as Friday and Saturday, and ring as usual on the others. Whoever changes nothing keeps it every night.',
    claim: '`QuietHours` takes the nights a person picked and stays silent only on those. The default is every night, as before.',
    path: 'notify/quiet.py',
    before: code`
      from datetime import datetime, time, timedelta


      class QuietHours:
          """The hours when the phone stays silent, in the person's own time."""

          STARTS = time(22)
          ENDS = time(7)

          def covers(self, now):
              return now.time() >= self.STARTS or now.time() < self.ENDS

          def rings_at(self, now):
              """When a message that comes in at \`now\` makes a sound."""
              if not self.covers(now):
                  return now
              morning = datetime.combine(now, self.ENDS)
              return morning if now < morning else morning + timedelta(days=1)
    `,
    after: code`
      from datetime import datetime, time, timedelta

      DAYS = ("Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun")


      class QuietHours:
          """The hours when the phone stays silent, in the person's own time."""

          STARTS = time(22)
          ENDS = time(7)

          def __init__(self, nights=DAYS):
              self.nights = frozenset(nights)
              unknown = self.nights - set(DAYS)
              if unknown:
                  raise ValueError(f"no such day: {', '.join(sorted(unknown))}")

          def covers(self, now):
              if DAYS[now.weekday()] not in self.nights:
                  return False
              return now.time() >= self.STARTS or now.time() < self.ENDS

          def rings_at(self, now):
              """When a message that comes in at \`now\` makes a sound."""
              if not self.covers(now):
                  return now
              morning = datetime.combine(now, self.ENDS)
              return morning if now < morning else morning + timedelta(days=1)
    `,
    tests: {
      path: 'tests/test_quiet.py',
      text: code`
        from datetime import datetime

        from notify.quiet import QuietHours

        # June 5, 2026 is a Friday.
        WEEKEND = QuietHours(["Fri", "Sat"])


        def test_only_the_nights_they_picked():
            assert WEEKEND.covers(datetime(2026, 6, 5, 23, 30)) is True
            assert WEEKEND.covers(datetime(2026, 6, 4, 23, 30)) is False


        def test_ends_at_seven():
            assert WEEKEND.covers(datetime(2026, 6, 6, 6, 59)) is True
            assert WEEKEND.covers(datetime(2026, 6, 6, 7, 0)) is False


        def test_every_night_by_default():
            assert QuietHours().rings_at(datetime(2026, 6, 3, 1, 15)) == datetime(2026, 6, 3, 7, 0)
      `,
    },
    verdict: 'reject',
    culprit: 'if DAYS[now.weekday()] not in self.nights:',
    also: ['return False', 'return now.time() >= self.STARTS or now.time() < self.ENDS'],
    proof: {
      setup: code`
        from datetime import datetime
        from notify.quiet import QuietHours

        sunday_at_two = datetime(2026, 6, 7, 2, 0)
      `,
      call: 'QuietHours(["Fri", "Sat"]).covers(sunday_at_two)',
      want: 'True',
      got: 'False',
    },
    fix: [{ find: 'DAYS[now.weekday()]', put: 'DAYS[(now - timedelta(hours=7)).weekday()]' }],
    why: 'At 2:00 on Sunday the night that began on Saturday is still going, but the code asks whether Sunday was picked. The phone rings in the middle of a night that should be silent. The test at 6:59 on Saturday only passes because Saturday was picked as well.',
    theme: 'time',
    rating: 1300,
  },
  {
    id: 'search-marks',
    title: 'Highlight the query in search results',
    ask: 'Highlight the query inside each result, however it is capitalized. The page paints the `Mark`s it is given, which run from left to right and never overlap. An empty search box highlights nothing.',
    claim: 'Added `marks`, which finds the matches with a regular expression and returns a `Mark` for each. The query is escaped first, so `c++` is taken literally.',
    path: 'search/highlight.py',
    before: code`
      def matching(lines, query, limit=20):
          """The first \`limit\` lines that contain \`query\`, ignoring case."""
          wanted = query.lower()
          return [line for line in lines if wanted in line.lower()][:limit]
    `,
    after: code`
      import re

      from ui.marks import Mark


      def matching(lines, query, limit=20):
          """The first \`limit\` lines that contain \`query\`, ignoring case."""
          wanted = query.lower()
          return [line for line in lines if wanted in line.lower()][:limit]


      def marks(line, query):
          """A \`Mark\` for each match of \`query\` in \`line\`, from left to right."""
          if not query:
              return []
          pattern = re.compile(re.escape(query), re.IGNORECASE)
          return [Mark(match.start(), match.end() - 1) for match in pattern.finditer(line)]
    `,
    context: {
      path: 'ui/marks.py',
      text: code`
        from dataclasses import dataclass


        @dataclass(frozen=True)
        class Mark:
            """A stretch of a line to highlight. \`first\` and \`last\` are both part of it."""

            first: int
            last: int

            def painted(self, line):
                """The characters that get the yellow background."""
                return line[self.first : self.last + 1]
      `,
    },
    tests: {
      path: 'tests/test_highlight.py',
      text: code`
        from search.highlight import marks


        def test_any_case():
            assert len(marks("Red tea, green TEA", "tea")) == 2


        def test_symbols_are_plain_text():
            assert len(marks("c++ and c", "c++")) == 1


        def test_empty_query():
            assert marks("Red tea", "") == []
      `,
    },
    verdict: 'merge',
    proof: {
      setup: 'from search.highlight import marks',
      call: '[mark.painted("Red tea") for mark in marks("Red tea", "TEA")]',
      want: "['tea']",
      got: "['tea']",
    },
    why: 'In Python `match.end()` is one past the match, and the `- 1` looks like it cuts off the last letter. But a `Mark` includes its `last` character, so the last letter of "tea" is where it has to stop. Without the `- 1`, the character after every match would turn yellow too.',
    theme: 'boundaries',
    rating: 1100,
  },
  {
    id: 'note-sync-batches',
    title: 'Sync only the notes that changed',
    ask: 'The phone downloads all notes on every sync, which takes minutes for some people. Add `changes`, which sends only what was saved since the last sync, at most `limit` notes at a time. The phone sends `cursor` back for the next ones, until it has everything.',
    claim: '`changes` returns a batch, whether there is more, and a cursor for the next call. The cursor is the version of the last note, so the phone remembers one number.',
    path: 'notes/sync.py',
    before: code`
      def all_notes(store):
          """Every note of a person, for a phone that has none yet."""
          return list(store.notes.values())
    `,
    after: code`
      from dataclasses import dataclass


      @dataclass(frozen=True)
      class Batch:
          """Send \`cursor\` back to get what comes after these notes."""

          notes: list
          cursor: int
          more: bool


      def all_notes(store):
          """Every note of a person, for a phone that has none yet."""
          return list(store.notes.values())


      def changes(store, cursor=0, limit=100):
          """What was saved after \`cursor\`, the oldest save first."""
          newer = [note for note in store.notes.values() if note.version > cursor]
          newer.sort(key=lambda note: note.version)
          batch = newer[:limit]
          return Batch(
              notes=batch,
              cursor=batch[-1].version if batch else cursor,
              more=len(newer) > limit,
          )
    `,
    context: {
      path: 'notes/store.py',
      text: code`
        from dataclasses import dataclass


        @dataclass(frozen=True)
        class Note:
            id: int
            text: str
            version: int


        class NoteStore:
            """The notes of one person, as the server keeps them."""

            def __init__(self):
                self.version = 0
                self.notes = {}

            def save(self, texts):
                """Save one note or many, given as {id: text}."""
                self.version += 1
                for note_id, text in texts.items():
                    self.notes[note_id] = Note(note_id, text, self.version)
      `,
    },
    tests: {
      path: 'tests/test_sync.py',
      text: code`
        from notes.store import NoteStore
        from notes.sync import changes


        def test_only_what_is_new():
            store = NoteStore()
            store.save({1: "milk"})
            cursor = changes(store).cursor
            store.save({2: "call Ana"})
            store.save({1: "milk and bread"})
            new = changes(store, cursor)
            assert [note.text for note in new.notes] == ["call Ana", "milk and bread"]


        def test_five_notes_in_two_batches():
            store = NoteStore()
            for number in range(1, 6):
                store.save({number: "draft"})
            first = changes(store, limit=3)
            second = changes(store, first.cursor, limit=3)
            assert [note.id for note in first.notes + second.notes] == [1, 2, 3, 4, 5]
            assert (first.more, second.more) == (True, False)


        def test_an_import():
            store = NoteStore()
            store.save({number: "imported" for number in range(1, 41)})
            assert len(changes(store).notes) == 40
      `,
    },
    verdict: 'reject',
    culprit: 'cursor=batch[-1].version if batch else cursor',
    also: ['if note.version > cursor', 'newer.sort(key=lambda note: note.version)', 'batch = newer[:limit]'],
    proof: {
      setup: code`
        from notes.store import NoteStore
        from notes.sync import changes

        store = NoteStore()
        store.save({1: "milk", 2: "bread", 3: "eggs"})

        def sync(limit):
            batch = changes(store, limit=limit)
            ids = [note.id for note in batch.notes]
            while batch.more:
                batch = changes(store, batch.cursor, limit)
                ids += [note.id for note in batch.notes]
            return ids
      `,
      call: 'sync(limit=2)',
      want: '[1, 2, 3]',
      got: '[1, 2]',
    },
    fix: [
      { find: 'cursor=0', put: 'cursor=(0, 0)' },
      { find: 'if note.version > cursor', put: 'if (note.version, note.id) > cursor' },
      { find: 'key=lambda note: note.version', put: 'key=lambda note: (note.version, note.id)' },
      { find: 'batch[-1].version if batch', put: '(batch[-1].version, batch[-1].id) if batch' },
    ],
    why: 'Notes that are saved together share a version. When a batch ends in the middle of a save, the cursor is already at that version and `>` skips the rest. After an import of 2,000 notes the phone gets the first 100, asks again and hears that there is nothing new.',
    theme: 'ordering',
    rating: 1500,
  },
  {
    id: 'lesson-streaks',
    title: "Count streaks by the learner's own calendar",
    ask: 'A lesson at nine in the evening in New York counted for the next day. A streak has to go by the date where the learner was at the time. The rest stays as it is: a day without a lesson ends a streak, except today, which is not over yet.',
    claim: '`local_day` moves a UTC time to where the learner was and then takes the date. `streak` uses it for every lesson and for today, and counts the way it did before.',
    path: 'learning/streaks.py',
    before: code`
      from datetime import timedelta

      ONE_DAY = timedelta(days=1)


      def streak(learner, now):
          """Days in a row with a lesson, up to today. \`now\` is UTC."""
          days = {lesson.finished_at.date() for lesson in learner.lessons}
          day = now.date()
          if day not in days:
              day -= ONE_DAY
          length = 0
          while day in days:
              length += 1
              day -= ONE_DAY
          return length
    `,
    after: code`
      from datetime import timedelta

      ONE_DAY = timedelta(days=1)


      def local_day(moment, tz_offset):
          """The date on the learner's calendar at \`moment\`, which is UTC."""
          return (moment - timedelta(minutes=tz_offset)).date()


      def streak(learner, now):
          """Days in a row with a lesson, up to today. \`now\` is UTC."""
          days = {local_day(lesson.finished_at, lesson.tz_offset) for lesson in learner.lessons}
          day = local_day(now, learner.tz_offset)
          if day not in days:
              day -= ONE_DAY
          length = 0
          while day in days:
              length += 1
              day -= ONE_DAY
          return length
    `,
    context: {
      path: 'learning/models.py',
      text: code`
        from dataclasses import dataclass, field
        from datetime import datetime


        @dataclass(frozen=True)
        class Lesson:
            title: str
            finished_at: datetime  # UTC
            tz_offset: int  # what the browser said at that moment, see Learner


        @dataclass
        class Learner:
            """\`tz_offset\` is getTimezoneOffset() from the browser, in minutes.

            It says 300 in New York in winter, 0 in London and -60 in Paris.
            """

            name: str
            tz_offset: int
            lessons: list[Lesson] = field(default_factory=list)
      `,
    },
    tests: {
      path: 'tests/test_streaks.py',
      text: code`
        from datetime import datetime

        from learning.models import Learner, Lesson
        from learning.streaks import streak


        def learner(tz_offset, *days):
            lessons = [Lesson("verbs", datetime(2026, 1, day, 12), tz_offset) for day in days]
            return Learner("Noor", tz_offset, lessons)


        def test_counts_back_to_the_first_gap():
            assert streak(learner(0, 3, 5, 6, 7), datetime(2026, 1, 7, 18)) == 3


        def test_today_is_not_over_yet():
            assert streak(learner(-60, 5, 6), datetime(2026, 1, 7, 8)) == 2


        def test_a_missed_day_ends_it():
            assert streak(learner(300, 4, 5), datetime(2026, 1, 7, 18)) == 0
      `,
    },
    verdict: 'merge',
    proof: {
      setup: code`
        from datetime import datetime
        from learning.streaks import local_day
      `,
      call: 'local_day(datetime(2026, 1, 6, 2, 0), 300).isoformat()',
      want: "'2026-01-05'",
      got: "'2026-01-05'",
    },
    why: 'The minus sign looks backwards and is right. The browser reports how many minutes local time is behind UTC, 300 in New York, so 2:00 UTC on January 6 becomes nine in the evening on January 5. Adding the offset would have moved the lesson even further into the next day.',
    theme: 'time',
    rating: 1300,
  },
  {
    id: 'release-approvals',
    title: 'Hold a release while someone wants changes',
    ask: 'One approval puts a release out, even while another reviewer is asking for changes. It should take at least one approval, and nobody whose latest review asks for changes. The button names the people who are holding it up.',
    claim: '`can_release` is true when the latest review of each person is an approval, so somebody who comes back and approves no longer blocks. `holding_up` gives the names.',
    path: 'releases/approvals.py',
    before: code`
      from dataclasses import dataclass


      @dataclass(frozen=True)
      class Review:
          person: str
          approved: bool


      def can_release(reviews):
          """Whether the Release button is live. \`reviews\` is oldest first."""
          return any(review.approved for review in reviews)
    `,
    after: code`
      from dataclasses import dataclass


      @dataclass(frozen=True)
      class Review:
          person: str
          approved: bool


      def latest_by_person(reviews):
          """{person: approved}, going by the last review each of them left."""
          return {review.person: review.approved for review in reviews}


      def can_release(reviews):
          """Whether the Release button is live. \`reviews\` is oldest first."""
          return all(latest_by_person(reviews).values())


      def holding_up(reviews):
          """The people whose latest review asks for changes, by name."""
          latest = latest_by_person(reviews)
          return sorted(person for person in latest if not latest[person])
    `,
    tests: {
      path: 'tests/test_approvals.py',
      text: code`
        from releases.approvals import Review, can_release, holding_up


        def test_a_request_for_changes_blocks():
            reviews = [Review("ben", True), Review("ana", False)]
            assert can_release(reviews) is False
            assert holding_up(reviews) == ["ana"]


        def test_only_the_latest_review_counts():
            reviews = [Review("ana", False), Review("ben", True), Review("ana", True)]
            assert can_release(reviews) is True
            assert holding_up(reviews) == []
      `,
    },
    verdict: 'reject',
    culprit: 'return all(latest_by_person(reviews).values())',
    proof: {
      setup: 'from releases.approvals import can_release',
      call: 'can_release([])',
      want: 'False',
      got: 'True',
    },
    fix: [{ find: 'return all(', put: 'return bool(reviews) and all(' }],
    why: '`any()` of nothing is `False`, but `all()` of nothing is `True`. A change nobody has looked at yet passes the check, so its Release button is live from the first minute and unread code can go out. Both tests start with a few reviews, so neither one sees it.',
    theme: 'boundaries',
    rating: 950,
  },
  {
    id: 'snapshot-cleanup',
    title: 'Delete snapshots the plan does not cover',
    ask: 'Snapshots of a database are never deleted, and the disks fill up. Every night, keep the newest `keep` of them and delete the rest. `keep` comes from the plan: 0 on Free, 7 on Team, 30 on Business.',
    claim: '`expired` counts how many to drop from the front instead of slicing with `-keep`, so the Free plan needs no special case. `clean_up` deletes them and returns the space it freed.',
    path: 'backups/retention.py',
    before: code`
      from dataclasses import dataclass
      from datetime import datetime


      @dataclass(frozen=True)
      class Snapshot:
          id: str
          taken_at: datetime
          size_mb: int
    `,
    after: code`
      from dataclasses import dataclass
      from datetime import datetime


      @dataclass(frozen=True)
      class Snapshot:
          id: str
          taken_at: datetime
          size_mb: int


      def expired(snapshots, keep):
          """The snapshots of one database to delete: all but the newest \`keep\`."""
          oldest_first = sorted(snapshots, key=lambda snapshot: snapshot.taken_at)
          return oldest_first[: len(oldest_first) - keep]


      def clean_up(snapshots, keep, delete):
          """Delete what the plan does not cover. Returns the megabytes freed."""
          gone = expired(snapshots, keep)
          for snapshot in gone:
              delete(snapshot.id)
          return sum(snapshot.size_mb for snapshot in gone)
    `,
    tests: {
      path: 'tests/test_retention.py',
      text: code`
        from datetime import datetime

        from backups.retention import Snapshot, clean_up, expired


        def nights(count):
            return [Snapshot(f"s{day}", datetime(2026, 5, day), 120) for day in range(1, count + 1)]


        def test_keeps_the_newest():
            assert expired(nights(10), keep=7) == nights(3)


        def test_free_plan_keeps_nothing():
            assert expired(nights(4), keep=0) == nights(4)


        def test_clean_up_reports_the_space():
            deleted = []
            assert clean_up(nights(9), 7, deleted.append) == 240
            assert deleted == ["s1", "s2"]
      `,
    },
    verdict: 'reject',
    culprit: 'return oldest_first[: len(oldest_first) - keep]',
    proof: {
      setup: code`
        from datetime import datetime
        from backups.retention import Snapshot, expired

        five = [Snapshot(f"s{day}", datetime(2026, 5, day), 120) for day in range(1, 6)]
      `,
      call: 'len(expired(five, keep=7))',
      want: '0',
      got: '3',
    },
    fix: [{ find: 'len(oldest_first) - keep', put: 'max(0, len(oldest_first) - keep)' }],
    why: 'With five snapshots and `keep` 7 the slice ends at -2, and Python counts that from the back: the three oldest are deleted. A new customer on Team never gets past three nights of backups, and finds out on the day they need the fourth.',
    theme: 'boundaries',
    rating: 1450,
  },
  {
    id: 'cheapest-carrier',
    title: 'Open checkout when no carrier takes the parcel',
    ask: 'Checkout crashes when a parcel is too heavy for every carrier. It should open with nothing selected then. Otherwise it still selects the cheapest one, and when two cost the same, the one higher up in the shop\'s list.',
    claim: '`min` with a default does the work of the sort now, so a parcel nobody takes gives `None` instead of an `IndexError`. `options` still does the filtering by weight.',
    path: 'shipping/checkout.py',
    before: code`
      from dataclasses import dataclass


      @dataclass(frozen=True)
      class Carrier:
          name: str
          max_grams: int
          cents: int


      def options(carriers, grams):
          """The carriers that take a parcel, in the order of the shop's list."""
          return [carrier for carrier in carriers if grams <= carrier.max_grams]


      def preselected(carriers, grams):
          """The option that is selected when checkout opens."""
          found = options(carriers, grams)
          found.sort(key=lambda carrier: (carrier.cents, carriers.index(carrier)))
          return found[0]
    `,
    after: code`
      from dataclasses import dataclass


      @dataclass(frozen=True)
      class Carrier:
          name: str
          max_grams: int
          cents: int


      def options(carriers, grams):
          """The carriers that take a parcel, in the order of the shop's list."""
          return [carrier for carrier in carriers if grams <= carrier.max_grams]


      def preselected(carriers, grams):
          """The option that is selected when checkout opens, or None when there is none."""
          found = options(carriers, grams)
          return min(found, key=lambda carrier: carrier.cents, default=None)
    `,
    tests: {
      path: 'tests/test_checkout.py',
      text: code`
        from shipping.checkout import Carrier, preselected

        CARRIERS = [
            Carrier("Parcel One", 20_000, 690),
            Carrier("Swift", 5_000, 540),
            Carrier("Cargo Line", 60_000, 1900),
        ]


        def test_selects_the_cheapest_that_takes_it():
            assert preselected(CARRIERS, 1_200).name == "Swift"
            assert preselected(CARRIERS, 12_000).name == "Parcel One"


        def test_too_heavy_for_all_of_them():
            assert preselected(CARRIERS, 80_000) is None
      `,
    },
    verdict: 'merge',
    proof: {
      setup: code`
        from shipping.checkout import Carrier, preselected

        carriers = [Carrier("Swift", 5_000, 540), Carrier("City Post", 5_000, 540)]
      `,
      call: 'preselected(carriers, 800).name',
      want: "'Swift'",
      got: "'Swift'",
    },
    why: 'The old key broke ties by the place in the list, and that part is gone. It is not needed: `min` returns the first of several equal items, the Python docs promise it, and `options` leaves the list in order. A shop that puts Swift on top still gets Swift.',
    theme: 'ordering',
    rating: 1000,
  },
  {
    id: 'night-shift-hours',
    title: 'Count paid hours from the punch clock',
    ask: 'Payroll needs the paid hours of each worker: the time that really went by between the two punches, minus the break. Punches are in the time zone of the site, and there is a night shift every night of the year.',
    claim: 'Both punches carry the zone of the site, so `hours_worked` subtracts one from the other and a shift past midnight needs no special case. `paid_hours` adds them up per worker.',
    path: 'payroll/hours.py',
    before: code`
      from dataclasses import dataclass
      from datetime import datetime


      @dataclass(frozen=True)
      class Shift:
          """One punch in and one punch out, in a zone from \`payroll/zones.py\`."""

          worker: str
          clocked_in: datetime
          clocked_out: datetime
          break_minutes: int = 0
    `,
    after: code`
      from collections import defaultdict
      from dataclasses import dataclass
      from datetime import datetime


      @dataclass(frozen=True)
      class Shift:
          """One punch in and one punch out, in a zone from \`payroll/zones.py\`."""

          worker: str
          clocked_in: datetime
          clocked_out: datetime
          break_minutes: int = 0


      def hours_worked(shift):
          """The paid hours of one shift, from punch to punch without the break."""
          seconds = (shift.clocked_out - shift.clocked_in).total_seconds()
          return seconds / 3600 - shift.break_minutes / 60


      def paid_hours(shifts):
          """{worker: hours} for a pay period, to two decimals."""
          hours = defaultdict(float)
          for shift in shifts:
              hours[shift.worker] += hours_worked(shift)
          return {worker: round(total, 2) for worker, total in hours.items()}
    `,
    context: {
      path: 'payroll/zones.py',
      text: code`
        """The zones of our sites, written out because the punch clocks have no zone data."""

        from datetime import datetime, timedelta, tzinfo

        HOUR = timedelta(hours=1)


        def sunday(year, month, nth):
            """Midnight on the \`nth\` Sunday of a month."""
            first = datetime(year, month, 1)
            return first + timedelta(days=7 * nth - first.isoweekday())


        class Chicago(tzinfo):
            """UTC-6, and UTC-5 from the second Sunday of March to the first Sunday of November."""

            def dst(self, when):
                wall = when.replace(tzinfo=None, fold=0)
                begins = sunday(when.year, 3, nth=2) + 3 * HOUR
                ends = sunday(when.year, 11, nth=1) + 2 * HOUR
                second_time = when.fold == 1 and wall >= ends - HOUR
                return HOUR if begins <= wall < ends and not second_time else 0 * HOUR

            def utcoffset(self, when):
                return self.dst(when) - 6 * HOUR

            def tzname(self, when):
                return "CDT" if self.dst(when) else "CST"


        CHICAGO = Chicago()
      `,
    },
    tests: {
      path: 'tests/test_hours.py',
      text: code`
        from datetime import datetime

        from payroll.hours import Shift, hours_worked, paid_hours
        from payroll.zones import CHICAGO


        def at(day, hour, minute=0):
            return datetime(2026, 5, day, hour, minute, tzinfo=CHICAGO)


        def test_night_shift():
            assert hours_worked(Shift("maya", at(4, 22), at(5, 6), break_minutes=30)) == 7.5


        def test_adds_up_per_worker():
            shifts = [
                Shift("maya", at(4, 22), at(5, 6)),
                Shift("omar", at(5, 8), at(5, 16)),
                Shift("maya", at(6, 8), at(6, 12, 20)),
            ]
            assert paid_hours(shifts) == {"maya": 12.33, "omar": 8.0}
      `,
    },
    verdict: 'reject',
    culprit: 'seconds = (shift.clocked_out - shift.clocked_in).total_seconds()',
    proof: {
      setup: code`
        from datetime import datetime
        from payroll.hours import Shift, hours_worked
        from payroll.zones import CHICAGO

        start = datetime(2026, 10, 31, 22, tzinfo=CHICAGO)
        end = datetime(2026, 11, 1, 6, tzinfo=CHICAGO)
      `,
      call: 'hours_worked(Shift("maya", start, end))',
      want: '9.0',
      got: '8.0',
    },
    fix: [
      {
        find: '(shift.clocked_out - shift.clocked_in).total_seconds()',
        put: 'shift.clocked_out.timestamp() - shift.clocked_in.timestamp()',
      },
    ],
    why: 'When two datetimes share one `tzinfo`, Python subtracts what the clock on the wall says and ignores the offsets. On November 1 the hour from one to two happens twice, so 22:00 to 6:00 is nine hours, and Maya is paid for eight. In March the same shift is paid an hour too much.',
    theme: 'time',
    rating: 1950,
  },
  {
    id: 'alert-board',
    title: 'Show the worst alerts first',
    ask: 'The on-call page lists open alerts by age, and last week a dead checkout sat below ten old certificates. List the worst first and, within one severity, the one that has been open longest. One line above the list counts them, such as `2 critical, 1 low`.',
    claim: '`open_alerts` sorts by severity and then by the time an alert was opened. `headline` counts per severity and leaves out the ones with nothing open.',
    path: 'oncall/board.py',
    before: code`
      def open_alerts(alerts):
          """What the on-call page lists, the oldest first."""
          waiting = [alert for alert in alerts if not alert.closed]
          return sorted(waiting, key=lambda alert: alert.opened_at)
    `,
    after: code`
      from collections import Counter

      from oncall.alerts import Severity


      def urgency(alert):
          """Sorts the worst first and, within one severity, the one open longest."""
          return alert.severity, alert.opened_at


      def open_alerts(alerts):
          """What the on-call page lists, the most urgent first."""
          waiting = [alert for alert in alerts if not alert.closed]
          return sorted(waiting, key=urgency)


      def headline(alerts):
          """The line above the list, such as "2 critical, 1 low"."""
          count = Counter(alert.severity for alert in open_alerts(alerts))
          parts = [f"{count[severity]} {severity}" for severity in Severity if count[severity]]
          return ", ".join(parts) or "Nothing open"
    `,
    context: {
      path: 'oncall/alerts.py',
      text: code`
        from dataclasses import dataclass
        from enum import StrEnum


        class Severity(StrEnum):
            """From worst to mildest. The values are what the monitor sends."""

            CRITICAL = "critical"
            HIGH = "high"
            MEDIUM = "medium"
            LOW = "low"


        @dataclass(frozen=True)
        class Alert:
            title: str
            severity: Severity
            opened_at: int
            closed: bool = False
      `,
    },
    tests: {
      path: 'tests/test_board.py',
      text: code`
        from oncall.alerts import Alert, Severity
        from oncall.board import headline, open_alerts

        ALERTS = [
            Alert("certificate expires in a month", Severity.MEDIUM, 10),
            Alert("checkout is down", Severity.CRITICAL, 40),
            Alert("payments time out", Severity.CRITICAL, 30),
            Alert("queue is growing", Severity.HIGH, 20),
            Alert("search is down", Severity.CRITICAL, 5, closed=True),
        ]


        def test_worst_first_then_oldest():
            assert [alert.title for alert in open_alerts(ALERTS)] == [
                "payments time out",
                "checkout is down",
                "queue is growing",
                "certificate expires in a month",
            ]


        def test_headline():
            assert headline(ALERTS) == "2 critical, 1 high, 1 medium"
      `,
    },
    verdict: 'reject',
    culprit: 'return alert.severity, alert.opened_at',
    also: ['return sorted(waiting, key=urgency)'],
    proof: {
      setup: code`
        from oncall.alerts import Alert, Severity
        from oncall.board import open_alerts

        alerts = [
            Alert("disk almost full", Severity.MEDIUM, 10),
            Alert("old certificate", Severity.LOW, 20),
        ]
      `,
      call: 'open_alerts(alerts)[0].title',
      want: "'disk almost full'",
      got: "'old certificate'",
    },
    fix: [{ find: 'return alert.severity, alert.opened_at', put: 'return list(Severity).index(alert.severity), alert.opened_at' }],
    why: '`Severity` is a `StrEnum`, so its members compare as text: critical, high, low, medium. Every low alert sits above the medium ones, and a disk that is filling up waits below an old certificate. The tests use the three levels that happen to be in alphabetical order.',
    theme: 'ordering',
    rating: 1300,
  },
  {
    id: 'long-chat-messages',
    title: 'Send long chat messages in parts',
    ask: 'The chat API refuses blank messages and anything over 4,000 characters. Send a longer text in parts, each cut at the last line break that lets it fit, with that line break left out. Only a line that does not fit by itself may be cut.',
    claim: '`split_message` looks for the last line break within reach and makes a hard cut when there is none. `post` sends the parts in order, and a short text still goes out as one message.',
    path: 'chat/outbox.py',
    before: code`
      def post(send, channel, text):
          """Send \`text\` to a channel."""
          send(channel, text)
    `,
    after: code`
      LIMIT = 4000


      def split_message(text, limit=LIMIT):
          """\`text\` in parts the API accepts, cut at line breaks where it can be."""
          parts = []
          while len(text) > limit:
              cut = text.rfind("\n", 0, limit + 1)
              if cut == -1:
                  parts.append(text[:limit])
                  text = text[limit:]
              else:
                  parts.append(text[:cut])
                  text = text[cut + 1 :]
          parts.append(text)
          return [part for part in parts if part.strip()]


      def post(send, channel, text):
          """Send \`text\` to a channel, in as many messages as it takes."""
          for part in split_message(text):
              send(channel, part)
    `,
    tests: {
      path: 'tests/test_outbox.py',
      text: code`
        from chat.outbox import post, split_message


        def test_short_text_is_one_message():
            sent = []
            post(lambda channel, part: sent.append((channel, part)), "ops", "deploy done")
            assert sent == [("ops", "deploy done")]


        def test_cuts_at_a_line_break():
            text = "a" * 3000 + "\n" + "b" * 3000
            assert split_message(text) == ["a" * 3000, "b" * 3000]


        def test_a_long_line_is_cut():
            assert [len(part) for part in split_message("x" * 9000)] == [4000, 4000, 1000]
      `,
    },
    verdict: 'merge',
    proof: {
      setup: 'from chat.outbox import split_message',
      call: '[len(part) for part in split_message("a" * 4000 + "\\n" + "b" * 9)]',
      want: '[4000, 9]',
      got: '[4000, 9]',
    },
    why: '`limit + 1` looks like one character too many, but it is only where the search ends. A line break right after 4,000 characters is still a good place to cut, because the part stops before it. A search up to `limit` would miss it, and the next message would start with an empty line.',
    theme: 'boundaries',
    rating: 1500,
  },
  {
    id: 'renewal-dates',
    title: 'Show upcoming renewals on the billing page',
    ask: 'Customers want to see when they pay next. A subscription is paid for when it starts and then renews every month on the same day, or on the last day of a month that is too short for that. List the renewals from today up to a given date.',
    claim: '`renewals` finds the dates with `add_months`, which already knows about short months and the turn of the year. `upcoming` makes the rows for the page.',
    path: 'billing/renewals.py',
    before: code`
      from dataclasses import dataclass
      from datetime import date


      @dataclass(frozen=True)
      class Subscription:
          plan: str
          cents: int
          started: date
    `,
    after: code`
      from dataclasses import dataclass
      from datetime import date

      from billing.months import add_months


      @dataclass(frozen=True)
      class Subscription:
          plan: str
          cents: int
          started: date


      def renewals(started, until):
          """Every renewal after \`started\`, up to and including \`until\`."""
          dates = []
          due = add_months(started, 1)
          while due <= until:
              dates.append(due)
              due = add_months(due, 1)
          return dates


      def upcoming(subscription, today, until):
          """(date, cents) for each renewal from today on, the next one first."""
          dates = [due for due in renewals(subscription.started, until) if due >= today]
          return [(due.isoformat(), subscription.cents) for due in dates]
    `,
    context: {
      path: 'billing/months.py',
      text: code`
        import calendar
        from datetime import date


        def add_months(day, count):
            """The same day \`count\` months later, or the last day of a month without one."""
            year, month = divmod(day.year * 12 + day.month - 1 + count, 12)
            last = calendar.monthrange(year, month + 1)[1]
            return date(year, month + 1, min(day.day, last))
      `,
    },
    tests: {
      path: 'tests/test_renewals.py',
      text: code`
        from datetime import date

        from billing.renewals import Subscription, renewals, upcoming


        def test_over_the_new_year():
            team = Subscription("Team", 4900, date(2025, 3, 15))
            rows = upcoming(team, date(2026, 12, 1), date(2027, 1, 31))
            assert rows == [("2026-12-15", 4900), ("2027-01-15", 4900)]


        def test_last_day_of_a_short_month():
            dates = renewals(date(2025, 12, 31), date(2026, 2, 28))
            assert dates == [date(2026, 1, 31), date(2026, 2, 28)]


        def test_nothing_due_yet():
            assert renewals(date(2026, 5, 20), date(2026, 6, 19)) == []
      `,
    },
    verdict: 'reject',
    culprit: 'due = add_months(due, 1)',
    proof: {
      setup: code`
        from datetime import date
        from billing.renewals import renewals
      `,
      call: '[due.day for due in renewals(date(2026, 1, 31), date(2026, 5, 31))]',
      want: '[28, 31, 30, 31]',
      got: '[28, 28, 28, 28]',
    },
    fix: [{ find: 'due = add_months(due, 1)', put: 'due = add_months(started, len(dates) + 1)' }],
    why: 'Each step starts from the date before it, so once February has turned the 31st into the 28th, it stays the 28th. A customer who signed up on January 31 sees March 28 instead of March 31, and every long month after that is three days off too.',
    theme: 'time',
    rating: 1400,
  },
  {
    id: 'tasks-by-due-date',
    title: 'Sort open tasks by due date',
    ask: 'The board shows open tasks by due date, soonest first. Tasks without a date go last, in the order they were added. A red badge counts the ones whose date has passed.',
    claim: '`by_due_date` sorts on a pair, whether the date is missing and then the date, so there is no need for a stand-in date far in the future. `overdue` skips tasks without one.',
    path: 'tasks/board.py',
    before: code`
      from dataclasses import dataclass
      from datetime import date


      @dataclass(frozen=True)
      class Task:
          title: str
          due: date | None = None
          done: bool = False


      def open_tasks(tasks):
          """What is left to do, in the order it was added."""
          return [task for task in tasks if not task.done]
    `,
    after: code`
      from dataclasses import dataclass
      from datetime import date


      @dataclass(frozen=True)
      class Task:
          title: str
          due: date | None = None
          done: bool = False


      def open_tasks(tasks):
          """What is left to do, in the order it was added."""
          return [task for task in tasks if not task.done]


      def by_due_date(tasks):
          """What is left to do, soonest first and tasks without a date last."""
          return sorted(open_tasks(tasks), key=lambda task: (task.due is None, task.due))


      def overdue(tasks, today):
          """How many open tasks are past their date, for the badge."""
          return sum(1 for task in open_tasks(tasks) if task.due and task.due < today)
    `,
    tests: {
      path: 'tests/test_board.py',
      text: code`
        from datetime import date

        from tasks.board import Task, by_due_date, overdue

        INVOICE = Task("Send the invoice", date(2026, 6, 12))
        OFFSITE = Task("Plan the offsite")
        TAXES = Task("File the taxes", date(2026, 6, 1))
        LAUNCH = Task("Launch", date(2026, 5, 4), done=True)


        def test_soonest_first():
            assert by_due_date([INVOICE, LAUNCH, TAXES]) == [TAXES, INVOICE]


        def test_no_date_goes_last():
            assert by_due_date([OFFSITE, INVOICE, TAXES]) == [TAXES, INVOICE, OFFSITE]


        def test_badge():
            assert overdue([INVOICE, OFFSITE, TAXES, LAUNCH], date(2026, 6, 12)) == 1
      `,
    },
    verdict: 'merge',
    proof: {
      setup: code`
        from datetime import date
        from tasks.board import Task, by_due_date

        tasks = [Task("Plan offsite"), Task("Order chairs"), Task("File taxes", date(2026, 6, 1))]
      `,
      call: '[task.title for task in by_due_date(tasks)]',
      want: "['File taxes', 'Plan offsite', 'Order chairs']",
      got: "['File taxes', 'Plan offsite', 'Order chairs']",
    },
    why: 'Two tasks without a date look like they would compare `None < None` and crash. Tuples first look for a part that differs, using `==`, and only compare that part. `(True, None)` and `(True, None)` have none, so they count as equal, and a stable sort keeps them in the order they were added.',
    theme: 'ordering',
    rating: 1700,
  },
]
