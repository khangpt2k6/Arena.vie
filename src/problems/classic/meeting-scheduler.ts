import type { Problem, TestCase } from '../types'
import referencePython from './meeting-scheduler.reference.py?raw'
import runnerPython from './meeting-scheduler.runner.py?raw'
import starterPython from './meeting-scheduler.starter.py?raw'

const description = `
<p>Design a scheduler that assigns meetings to rooms. Two constraints govern every operation: a meeting occupies the smallest room able to hold it, and no two meetings occupy one room over overlapping intervals.</p>

<p>Implement the <code>Scheduler</code> class:</p>
<pre><code>Scheduler()
def add_room(self, room_id: str, capacity: int) -> bool
def book(self, meeting_id: str, start: int, end: int, attendees: int) -> str | None
def cancel(self, meeting_id: str) -> bool
def move(self, meeting_id: str, start: int, end: int) -> str | None
def availability(self, start: int, end: int, attendees: int) -> list[str]
def schedule(self, room_id: str) -> list[str]</code></pre>
<ul>
  <li><code>add_room(room_id, capacity)</code> registers a room and returns <code>True</code>. It returns <code>False</code> when a room with that id already exists.</li>
  <li><code>book(meeting_id, start, end, attendees)</code> returns the id of the room it booked, or <code>None</code> when the booking is refused.</li>
  <li><code>cancel(meeting_id)</code> returns <code>True</code> when a meeting was released, and <code>False</code> when no such meeting exists.</li>
  <li><code>move(meeting_id, start, end)</code> returns the id of the room holding the meeting after the move, which may differ from the previous room, or <code>None</code> when the move is refused.</li>
  <li><code>availability(start, end, attendees)</code> returns the ids of the rooms that could accept that booking, sorted ascending.</li>
  <li><code>schedule(room_id)</code> returns that room's bookings formatted as <code>'m1 9-10'</code>, earliest start first. A room with no bookings and an unknown room both return <code>[]</code>.</li>
</ul>
<p>The <code>Room</code> class in the starter is yours to shape. The tests call only the <code>Scheduler</code> methods above.</p>

<h3>Room selection</h3>
<p>The candidates are the rooms with sufficient capacity that are free for the whole interval. Select the candidate with the smallest capacity, breaking a tie on the room id ascending.</p>

<h3>Refusing a booking</h3>
<p><code>book</code> returns <code>None</code> and changes nothing in each of these cases.</p>
<ul>
  <li>A meeting id that is already booked.</li>
  <li>An <code>end</code> at or before the <code>start</code>.</li>
  <li>An attendee count of zero or less.</li>
  <li>No room with sufficient capacity free for the interval.</li>
</ul>

<h3>Moving a meeting</h3>
<p>A move disregards the meeting's own current booking when testing for a clash, so a meeting from 9 to 12 may move to 10 to 11 in the same room. When no room can accept the new interval, <code>move</code> returns <code>None</code> and the meeting keeps its original room and interval.</p>

<h3>Output format</h3>
<pre><code>schedule entry -> f'{meeting_id} {start}-{end}'</code></pre>

<h3>Constraints</h3>
<ul>
  <li>Times, capacities and attendee counts are <code>int</code>, never floats and never clock strings, so <code>9</code> denotes hour 9.</li>
  <li>An interval is half-open, <code>[start, end)</code>, so 9 to 10 and 10 to 11 do not clash.</li>
  <li>Room ids and meeting ids are <code>str</code>.</li>
</ul>
`

export const meetingScheduler: Problem = {
  slug: 'meeting-scheduler',
  title: 'Meeting Room Scheduler',
  difficulty: 'Medium',
  budgetMinutes: 35,
  category: 'classic',
  group: 'modelling',
  topics: ['Intervals', 'Allocation', 'Modelling'],
  oopFocus: [
    'Give the room ownership of its own calendar',
    'Keep allocation policy out of the allocated resource',
    'Leave no trace when an operation fails',
  ],
  summary:
    'Assign meetings to rooms of differing capacity under a smallest fitting room rule, with cancellation and moves that leave the schedule untouched on failure.',
  description,
  levels: [],
  hints: [
    'Two intervals clash unless one ends at or before the other starts. Write that once, on the room.',
    'The room answers whether it is free and whether it fits. The scheduler only decides which of the candidates wins.',
    'Keep a map from meeting id to its booking, and let the booking know its room. Cancelling then costs nothing.',
    'For a move, detach the booking first so it cannot block itself, and reattach it to the original room when nothing fits.',
    'Sort candidates by the pair of capacity and room id. One key expresses both rules.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Are intervals half-open?</strong> Yes, start inclusive and end exclusive, so 9 to 10 and 10 to 11 do not clash. Establish this before writing the overlap test.</li>
  <li><strong>Which room do we pick when several are free?</strong> The smallest that fits, then the lowest id. First free is a different policy and a worse one.</li>
  <li><strong>Can a meeting be moved?</strong> Yes, and it must not clash with itself. This is the requirement that makes the problem more than an interval check.</li>
  <li><strong>What happens when a move fails?</strong> The meeting stays exactly where it was. Ask, because losing the booking is the natural bug.</li>
  <li><strong>Do attendees have calendars too?</strong> Not here, only rooms. In a real system a person is a second resource with the same constraint.</li>
  <li><strong>Are meeting ids unique?</strong> Yes, and rebooking one is refused rather than replacing it.</li>
</ul>

<h3>What kind of problem is this</h3>
<ul>
  <li>Resource allocation with a constraint and a preference. The constraint is non overlap, the preference is tightest fit.</li>
  <li>No named pattern is needed. What is being tested is where state lives and whether a failed operation leaves a trace.</li>
  <li>The interval logic is three tokens long, which is a clue that the interval logic is not the point.</li>
</ul>

<h3>Entities and who owns what</h3>
<table>
  <tr><th>Class</th><th>Owns</th><th>Answers</th></tr>
  <tr><td>Booking</td><td>meeting id, start, end, attendees, its room</td><td>what and when</td></tr>
  <tr><td>Room</td><td>capacity and its own calendar</td><td>am I free then, do I fit this many, what is my timetable</td></tr>
  <tr><td>Scheduler</td><td>the rooms and a meeting id index</td><td>which room wins, and where does this meeting live</td></tr>
</table>
<p>A scheduler that keeps one big list of bookings and filters by room on every call works, and it puts the overlap rule somewhere no room can see. Giving each room its own list turns is_free into a question the room answers about itself.</p>

<h3>The thinking process, in order</h3>
<ol>
  <li>Write the overlap predicate once, on the room, and state the half-open convention next to it.</li>
  <li>Split candidate selection from candidate filtering. Filtering is capacity plus availability, selection is the sort key.</li>
  <li>Express the two preference rules as one sort key, the pair of capacity and room id.</li>
  <li>Keep a meeting id to booking index so cancel is O(1) rather than a search.</li>
  <li>Write move last and reason about it as detach, try, reattach on failure.</li>
</ol>

<h3>The code that carries the idea</h3>
<pre><code>def is_free(self, start, end):
    # Half open, so touching at an endpoint is not a clash.
    return all(end &lt;= b.start or start &gt;= b.end for b in self._bookings)

def move(self, meeting_id, start, end):
    booking = self._meetings.get(meeting_id)
    if booking is None or end &lt;= start:
        return None
    original = booking.room
    original.detach(booking)                 # so it cannot block itself
    room = self._best(start, end, booking.attendees)
    if room is None:
        original.attach(booking)             # nothing fits, put it back untouched
        return None
    booking.start, booking.end = start, end
    room.attach(booking)
    return room.id</code></pre>
<ul>
  <li>A move is not a cancel plus a book. Cancel then book loses the meeting when nothing fits, and book then cancel makes the meeting clash with itself.</li>
  <li>Detach, try, reattach is the only order that leaves the world untouched on failure. Notice that start and end are only assigned after the new room is known.</li>
  <li><code>min(rooms, key=lambda r: (r.capacity, r.id))</code> is both preference rules in one expression.</li>
</ul>

<h3>Complexity</h3>
<ul>
  <li><code>is_free</code>: O(b) in the bookings on that room. A sorted list with a binary search makes it O(log b), and an interval tree makes it O(log b) with deletions.</li>
  <li><code>book</code> and <code>availability</code>: O(r * b) across rooms. Fine at office scale, and the first thing to attack at building scale.</li>
  <li><code>cancel</code>: O(b) to remove from the room list, O(1) to find the booking.</li>
  <li><code>schedule</code>: O(b log b) for the sort. Keeping the list sorted on insert makes it O(b).</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Treating a shared endpoint as an overlap, which silently halves the usable calendar.</li>
  <li>Picking the first free room instead of the smallest, so a two person meeting takes the board room.</li>
  <li>Forgetting the tie break on room id, which makes results depend on dictionary order.</li>
  <li>Leaving a cancelled booking in the room list, so the slot never comes back.</li>
  <li>Letting a failed move drop the meeting on the floor, or leave its times updated in the old room.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Recurring meetings.</strong> Do you store every occurrence or a rule plus exceptions? Both are defensible and the trade is storage against query cost.</li>
  <li><strong>Attendee availability.</strong> A person becomes a second resource, and now booking is a constraint satisfaction over two calendars.</li>
  <li><strong>Time zones.</strong> Store instants, render in a zone. Saying that early avoids a whole class of bugs.</li>
  <li><strong>Suggest a slot.</strong> Finding the earliest window where a room and everyone is free is a sweep over merged busy intervals.</li>
  <li><strong>Concurrency.</strong> Two people booking the last room at once needs either a single writer per room or a compare-and-set on the room version.</li>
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
