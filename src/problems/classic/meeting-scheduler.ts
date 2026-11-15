import type { Problem, TestCase } from '../types'
import referencePython from './meeting-scheduler.reference.py?raw'
import runnerPython from './meeting-scheduler.runner.py?raw'
import starterPython from './meeting-scheduler.starter.py?raw'

const description = `
<h3>The idea</h3>
<p>An office has meeting rooms of different sizes. People ask for a room for a
meeting: a start time, an end time and a number of people. You build the
scheduler that picks the room. Two meetings in one room never overlap, and a
meeting of three should not take the big room while a small one is free.</p>

<p>This problem has two parts, like the real interview. Part 1 is booking and
cancelling. Part 2 is the follow-up the interviewer asks next, and it opens once
Part 1 passes.</p>

<pre><code>class Room:
    def __init__(self, room_id, capacity)

class Scheduler:
    def __init__(self)
    def add_room(self, room_id, capacity) -&gt; bool
    def book(self, meeting_id, start, end, attendees) -&gt; str | None
    def cancel(self, meeting_id) -&gt; bool
    def availability(self, start, end, attendees) -&gt; list[str]
    def schedule(self, room_id) -&gt; list[str]</code></pre>

<p>The tests never call <code>Room</code> directly. Give it any methods you like.</p>

<h3>Time</h3>
<ul>
  <li>Times are integers. <code>9</code> means hour 9. Times can be 0 or negative.</li>
  <li>A meeting from <code>start</code> to <code>end</code> takes the half open interval <code>[start, end)</code>: it includes <code>start</code> but not <code>end</code>. So a meeting from 9 to 10 and one from 10 to 11 do not overlap.</li>
  <li>Two meetings overlap when <code>start1 &lt; end2</code> and <code>start2 &lt; end1</code>.</li>
</ul>

<h3>Which room wins</h3>
<ul>
  <li>A room <strong>can take</strong> a meeting when its capacity is at least the number of attendees and none of its meetings overlaps the meeting's time.</li>
  <li>The <strong>chosen room</strong> is the room with the smallest capacity that can take the meeting. On a tie, the room id that sorts first wins.</li>
  <li>So a meeting of 4 goes to a free room of 4 before a free room of 10, even if the room of 10 was added first.</li>
</ul>

<h3>Rules for every part</h3>
<ul>
  <li><code>capacity</code> is an integer, 0 or more. A room of capacity 0 can take no meeting.</li>
  <li><code>start</code>, <code>end</code> and <code>attendees</code> are integers.</li>
  <li>Room ids and meeting ids are non-empty strings.</li>
  <li>The tests check the return value of every call.</li>
</ul>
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
<h3>Part 1: book and cancel</h3>
<p>Build the scheduler. Add rooms, book meetings into the chosen room, cancel
them, and answer two questions about the calendar.</p>

<h3>add_room(room_id, capacity)</h3>
<p>Add a room and return <code>True</code>.</p>
<ul>
  <li>If a room with <code>room_id</code> already exists, return <code>False</code> and change nothing.</li>
</ul>

<h3>book(meeting_id, start, end, attendees)</h3>
<p>Put the meeting in the chosen room. Return that room's id.</p>
<p>Return <code>None</code> and change nothing when:</p>
<ul>
  <li><code>meeting_id</code> is already booked.</li>
  <li><code>end &lt;= start</code>.</li>
  <li><code>attendees &lt;= 0</code>.</li>
  <li>No room can take the meeting.</li>
</ul>
<p>A cancelled meeting's id can be booked again.</p>

<h3>cancel(meeting_id)</h3>
<p>Remove the meeting and free its time. Return <code>True</code> if a meeting
was removed, <code>False</code> if no meeting has that id.</p>

<h3>availability(start, end, attendees)</h3>
<p>Return the ids of every room that can take a meeting like that, sorted.</p>
<ul>
  <li>Return <code>[]</code> if <code>end &lt;= start</code> or <code>attendees &lt;= 0</code>.</li>
  <li>It only looks. Nothing changes.</li>
</ul>

<h3>schedule(room_id)</h3>
<p>Return the room's meetings as <code>'&lt;meeting_id&gt; &lt;start&gt;-&lt;end&gt;'</code> strings, for example <code>'m1 9-10'</code>.</p>
<ul>
  <li>Sort by start, then by end, then by meeting id.</li>
  <li>Return <code>[]</code> for a room with no meetings and for a room id that does not exist.</li>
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
<h3>Part 2: move a meeting</h3>
<p>The interviewer's follow-up: "Meetings get rescheduled all the time. Add a
way to move a meeting to a new time. If the new time does not work, the meeting
must stay exactly where it was."</p>

<pre><code>def move(self, meeting_id, start, end) -&gt; str | None</code></pre>

<h3>What changes</h3>
<ul>
  <li><code>move</code> gives the meeting a new time and returns the id of the room that holds it afterwards.</li>
  <li>The room is picked again with the same rule as <code>book</code>, over all rooms, using the meeting's own attendee count. It can land in a different room even when its old room is still free.</li>
  <li>The meeting does not clash with itself. A meeting from 9 to 12 can move to 10 to 11 in the same room.</li>
  <li>Return <code>None</code> and change nothing if no meeting has that id, or if <code>end &lt;= start</code>.</li>
  <li>If no room can take the new time, return <code>None</code>. The meeting keeps its old room and old time, and that time stays taken.</li>
</ul>

<h3>Why this is harder</h3>
<p>The quick idea is <code>cancel</code> and then <code>book</code>. That loses
the meeting when the new time does not fit. Booking first and cancelling after
is no better: the meeting is still in its old slot, so it clashes with itself.
You have to take the meeting out, try the new time, and put it back untouched if
nothing fits.</p>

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
    booking = self._meetings.get(meeting_id)
    if booking is None or end &lt;= start:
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

<h3>What else they might ask</h3>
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
  loadTests: () =>
    import('./meeting-scheduler.tests.json').then((module) => module.default as TestCase[]),
}
