import type { Problem } from '../types'
import { testsFrom } from '../tests'
import referencePython from './meeting-scheduler.reference.py?raw'
import runnerPython from './meeting-scheduler.runner.py?raw'
import starterPython from './meeting-scheduler.starter.py?raw'

const description = `
<h3>Your task</h3>
<p>Build <code>Scheduler</code> for office meeting rooms. Choose the smallest room that fits a meeting and has no time conflict. The follow-up lets a meeting move without losing its original booking when the move fails.</p>
<h3>Rooms and time</h3>
<ul>
<li>Each room has an id, a positive capacity, and its own bookings. The starter includes Room, but the tests call Scheduler; you choose Room's helper methods.</li>
<li>Times are integers and may be negative. Meetings use <code>[start, end)</code>: one ending at 10 does not conflict with another starting at 10.</li>
<li>Two meetings overlap when <code>start1 &lt; end2 and start2 &lt; end1</code>. A room fits if capacity is at least the attendee count and no booking overlaps.</li>
<li>Choose the fitting room with smallest capacity, breaking ties by room id. This choice is separate from the ordering of report lists.</li>
</ul>
<h3>Input guarantees and two checks</h3>
<ul>
<li>Room ids are unique, capacities and attendee counts are positive integers, and ids are non-empty strings. Cancel and move name active meetings; schedule names an existing room.</li>
<li>Check only an already-active meeting id and an invalid time range (<code>end &lt;= start</code>). Lack of room capacity or a time conflict is a normal booking outcome.</li>
</ul>
<pre><code>class Room:
    def __init__(self, room_id, capacity)

class Scheduler:
    def __init__(self)
    def add_room(self, room_id, capacity) -&gt; bool
    def book(self, meeting_id, start, end, attendees) -&gt; str | None
    def cancel(self, meeting_id) -&gt; bool
    def availability(self, start, end, attendees) -&gt; list[str]
    def schedule(self, room_id) -&gt; list[str]</code></pre>
<p>Part 1 is the main exercise. Part 2 is one follow-up using the same objects. Explain which class owns each piece of state as you code.</p>
`

export const meetingScheduler: Problem = {
  slug: 'meeting-scheduler',
  title: 'Meeting Room Scheduler',
  difficulty: 'Medium',
  budgetMinutes: 35,
  companies: ['servicenow'],
  category: 'classic',
  group: 'modelling',
  topics: ['Intervals', 'Allocation', 'Modelling'],
  source: `
<p>ServiceNow: an IC2 round in Hyderabad
(<a href="https://leetcode.com/discuss/post/3209051/" target="_blank" rel="noreferrer">LeetCode Discuss</a>,
2023, offer) asked for a meeting scheduler where a user creates a meeting,
adds participants and sees the conflicts, with the tables, API contracts and
pseudo code for some of the calls. Rooms here stand in for participants: the
conflict check is the same.</p>
`,
  oopFocus: [
    'Give the room ownership of its own calendar',
    'Keep the room choice out of the room itself',
    'Leave no trace when an operation fails',
  ],
  summary:
    'Put each meeting in the smallest room that fits and is free, with cancelling and schedules. Then move a meeting without losing it when the new time fails.',
  description,
  levels: [
    {
      level: 1,
      minutes: 20,
      title: 'Book and cancel',
      goal: 'The smallest free room wins',
      description: 'Add rooms, book meetings into the smallest room that fits, cancel them, and list what is free.',
      statement: `
<h3>Your task</h3>
<p>Add rooms, book meetings, and report calendars. Start with no rooms or bookings.</p>
<h3>Methods</h3>
<ul>
<li><code>add_room(room_id, capacity)</code>: add the room and return <code>True</code>. The id is guaranteed to be new.</li>
<li><code>book(meeting_id, start, end, attendees)</code>: choose a room and return its id. Return <code>None</code> unchanged for a duplicate active meeting id, an invalid time range, or no suitable room. A cancelled meeting id may be reused.</li>
<li><code>cancel(meeting_id)</code>: remove this active meeting, free its time, and return <code>True</code>.</li>
<li><code>availability(start, end, attendees)</code>: return all suitable room ids sorted by id, without changing bookings. Return <code>[]</code> for an invalid time range or no matches.</li>
<li><code>schedule(room_id)</code>: return <code>"meeting_id start-end"</code> strings ordered by start, then end, then meeting id. Return <code>[]</code> for an empty room.</li>
</ul>
<h3>Example</h3>
<pre><code>app = Scheduler()
app.add_room('big', 10)      # True
app.add_room('small', 4)     # True
app.book('m1', 9, 10, 3)     # 'small', the smallest room that fits
app.book('m2', 9, 11, 3)     # 'big', small is busy at 9
app.availability(10, 11, 2)  # ['small']
app.schedule('big')          # ['m2 9-11']
app.cancel('m1')             # True
app.availability(9, 10, 2)   # ['small']</code></pre>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'Move a meeting',
      goal: 'move, and leave no trace when it fails',
      description: 'The follow-up: one more method, to reschedule a meeting safely.',
      statement: `
<h3>Your task</h3>
<p>Follow-up: add <code>move(meeting_id, start, end)</code> to reschedule an active meeting.</p>
<pre><code>def move(self, meeting_id, start, end) -&gt; str | None</code></pre>
<h3>Moving a meeting</h3>
<ul>
<li>Keep its attendee count and choose the best room again using the earlier rule. It may move to a different room even if its old room would fit.</li>
<li>Ignore this meeting's own old booking while checking conflicts. A meeting from 9 to 12 can move to 10 to 11 in the same room.</li>
<li>On success, update its time and room and return the room id. For an invalid range or no suitable room, return <code>None</code> and preserve the original booking exactly.</li>
<li>The important design question is how to try a move without losing the meeting if the new slot is unavailable.</li>
</ul>
<h3>Example</h3>
<pre><code>app = Scheduler()
app.add_room('a', 4)       # True
app.add_room('b', 8)       # True
app.book('m1', 9, 11, 4)   # 'a'
app.book('m2', 13, 14, 4)  # 'a'
app.move('m1', 10, 12)     # 'a', m1 does not block itself
app.move('m1', 13, 14)     # 'b', a is busy then
app.book('m3', 9, 10, 8)   # 'b'
app.move('m3', 13, 14)     # None, no room can take it
app.schedule('b')          # ['m3 9-10', 'm1 13-14']</code></pre>
`,
    },
  ],
  hints: [
    'Part 1: two meetings clash unless one ends at or before the other starts. Write that check once, on the room.',
    'Let each room keep its own list of bookings. The room answers "am I free then?" and "do I fit this many?". The scheduler only picks the winner.',
    'Sort the rooms that can take it by the pair (capacity, room id). One key covers both rules.',
    'Keep a dict from meeting id to its booking, and let the booking know its room. cancel then finds it at once.',
    'Part 2: take the booking out of its room first, so it cannot block itself. Pick a room for the new time. If none can take it, put the booking back exactly as it was.',
  ],
  editorial: `
<h3>Part 1: rooms own their calendars</h3>
<p>Three small classes. A <code>Booking</code> holds the meeting id, the time,
the attendee count and its room. A <code>Room</code> holds its capacity and its
own list of bookings. The <code>Scheduler</code> holds the rooms and a dict from
meeting id to booking.</p>

<pre><code>def is_free(self, start, end):
    # Half open, so touching at an endpoint is not a clash.
    return all(end &lt;= b.start or start &gt;= b.end for b in self._bookings)

def _best(self, start, end, attendees):
    rooms = [r for r in self._rooms.values()
             if r.fits(attendees) and r.is_free(start, end)]
    return min(rooms, key=lambda r: (r.capacity, r.id)) if rooms else None</code></pre>

<ul>
  <li>The room answers questions about itself. The scheduler decides which room wins. Keep those two jobs apart and each one stays short.</li>
  <li><code>(capacity, room id)</code> as one sort key covers both the smallest room rule and the tie break.</li>
  <li><code>availability</code> is the same filter as <code>_best</code>, sorted by id instead of picking one. Share the filter so the two cannot disagree.</li>
  <li>The meeting id dict makes <code>cancel</code> find its booking at once, and the booking knows its room, so it can take itself out.</li>
</ul>
<p>The common traps: treating a shared endpoint as a clash, picking the first
free room instead of the smallest, and forgetting the tie break on room id.</p>

<h3>Part 2: take it out, try, put it back</h3>
<pre><code>def move(self, meeting_id, start, end):
    booking = self._meetings[meeting_id]
    if end &lt;= start:
        return None
    original = booking.room
    original.detach(booking)                 # so it cannot block itself
    room = self._best(start, end, booking.attendees)
    if room is None:
        original.attach(booking)             # nothing fits, put it back
        return None
    booking.start, booking.end = start, end
    room.attach(booking)
    return room.id</code></pre>

<ul>
  <li>A move is not cancel plus book. Cancel then book loses the meeting when nothing fits. Book then cancel makes the meeting clash with its own old slot.</li>
  <li>Take out, try, put back is the order that leaves everything untouched on failure.</li>
  <li>The new times are only written once a room is found. If you change them first, a failed move leaves the meeting at the wrong time in its old room.</li>
  <li>The Part 1 design is what makes this short: a booking that knows its room, and a room that can attach and detach a booking.</li>
</ul>

<h3>Optional discussion after the exercise</h3>
<p>These are conversation topics only; no extra implementation is required.</p>
<ul>
  <li><strong>Recurring meetings.</strong> Store every occurrence, or one rule plus exceptions. The trade is storage against the cost of checking for a clash.</li>
  <li><strong>People's calendars.</strong> A person becomes a second thing that cannot be in two meetings at once, so booking has to check rooms and people.</li>
  <li><strong>Suggest a time.</strong> Find the earliest slot where a room is free. Merge the busy times and look for the first gap.</li>
  <li><strong>Two people booking the last room at once.</strong> Say where the lock goes, or use one writer per room.</li>
</ul>
`,
  classMap: {
    nodes: [
      {
        name: 'Scheduler',
        owns: [
          'the rooms',
          'meeting id to the booking that holds it'
        ],
        answers: [
          'which room fits and is free',
          'where did that meeting go'
        ]
      },
      {
        name: 'Room',
        owns: [
          'its capacity',
          'the bookings it is holding'
        ],
        answers: [
          'am I free between these two times',
          'do I fit this many people'
        ]
      },
      {
        name: 'Booking',
        owns: [
          'its id, start and end'
        ],
        answers: [
          'do I overlap this window'
        ]
      }
    ],
    edges: [
      {
        from: 'Scheduler',
        to: 'Room',
        label: 'owns n'
      },
      {
        from: 'Room',
        to: 'Booking',
        label: 'holds n'
      }
    ],
    flows: {
      book: [
        'Scheduler',
        'Room',
        'Booking'
      ],
      cancel: [
        'Scheduler',
        'Room',
        'Booking'
      ],
      move: [
        'Scheduler',
        'Room',
        'Booking'
      ],
      availability: [
        'Scheduler',
        'Room'
      ]
    }
  },
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: testsFrom('meeting-scheduler'),
}
