import type { Problem, TestCase } from '../types'
import referencePython from './meeting-scheduler.reference.py?raw'
import runnerPython from './meeting-scheduler.runner.py?raw'
import starterPython from './meeting-scheduler.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Implement a scheduler that assigns meetings to rooms. Each meeting goes to the smallest free room that can hold it, and two meetings in one room never overlap.</p>

<p>Implement the following class:</p>

<pre><code>class Scheduler:
    def __init__(self)
    def add_room(self, room_id, capacity) -&gt; bool
    def book(self, meeting_id, start, end, attendees) -&gt; str | None
    def cancel(self, meeting_id) -&gt; bool
    def move(self, meeting_id, start, end) -&gt; str | None
    def availability(self, start, end, attendees) -&gt; list[str]
    def schedule(self, room_id) -&gt; list[str]</code></pre>

<p>The starter also has a <code>Room</code> class with <code>__init__(self, room_id, capacity)</code>. The tests never call it directly. You can add any other methods to it.</p>

<h3>Intervals</h3>
<ul>
  <li>Times are integers. <code>9</code> means hour 9. Times can be 0 or negative.</li>
  <li>A meeting occupies the half open interval <code>[start, end)</code>. A meeting from 9 to 10 and one from 10 to 11 do not overlap.</li>
  <li>Two intervals overlap when <code>start1 &lt; end2</code> and <code>start2 &lt; end1</code>.</li>
</ul>

<h3>Room selection</h3>
<ul>
  <li>A room is a <strong>candidate</strong> for an interval and an attendee count when its capacity is at least the attendee count and none of its meetings overlaps the interval.</li>
  <li>The <strong>chosen room</strong> is the candidate with the smallest capacity. On a tie, the room id that sorts first wins.</li>
</ul>

<h3>Scheduler.add_room(room_id, capacity)</h3>
<p>Register a room. Return <code>True</code> if it was added.</p>
<p>Requirements:</p>
<ul>
  <li>If a room with <code>room_id</code> already exists, return <code>False</code> and change nothing.</li>
  <li>A room with capacity 0 is allowed. It can hold no meeting.</li>
</ul>

<h3>Scheduler.book(meeting_id, start, end, attendees)</h3>
<p>Book the meeting into the chosen room. Return the room id.</p>
<p>Requirements:</p>
<ul>
  <li>Return <code>None</code> and change nothing if <code>meeting_id</code> is already booked.</li>
  <li>Return <code>None</code> and change nothing if <code>end &lt;= start</code>.</li>
  <li>Return <code>None</code> and change nothing if <code>attendees &lt;= 0</code>.</li>
  <li>Return <code>None</code> and change nothing if there is no candidate room.</li>
  <li>Otherwise book the meeting into the chosen room.</li>
  <li>The meeting id of a cancelled meeting can be booked again.</li>
</ul>

<h3>Scheduler.cancel(meeting_id)</h3>
<p>Remove the meeting and free its interval. Return <code>True</code> if a meeting was removed.</p>
<p>Requirements:</p>
<ul>
  <li>If no meeting has that id, return <code>False</code>.</li>
</ul>

<h3>Scheduler.move(meeting_id, start, end)</h3>
<p>Give the meeting a new interval. Return the id of the room that holds it after the move.</p>
<p>Requirements:</p>
<ul>
  <li>Return <code>None</code> if no meeting has that id.</li>
  <li>Return <code>None</code> and change nothing if <code>end &lt;= start</code>.</li>
  <li>The meeting's own current booking is ignored when looking for candidates. A meeting from 9 to 12 can move to 10 to 11 in the same room.</li>
  <li>The room is chosen again by the room selection rule over all rooms, with the meeting's original attendee count. The new room can differ from the old one even when the old room is still free.</li>
  <li>If there is no candidate room, return <code>None</code>. The meeting keeps its original room and interval, and that interval stays occupied.</li>
</ul>

<h3>Scheduler.availability(start, end, attendees)</h3>
<p>Return the ids of every candidate room for that interval and attendee count, sorted ascending.</p>
<p>Requirements:</p>
<ul>
  <li>Return <code>[]</code> if <code>end &lt;= start</code> or <code>attendees &lt;= 0</code>.</li>
  <li>This method does not change any state.</li>
</ul>

<h3>Scheduler.schedule(room_id)</h3>
<p>Return the meetings in the room as <code>'&lt;meeting_id&gt; &lt;start&gt;-&lt;end&gt;'</code> strings, for example <code>'m1 9-10'</code>.</p>
<p>Requirements:</p>
<ul>
  <li>Sort by start, then by end, then by meeting id.</li>
  <li>Return <code>[]</code> for a room with no meetings and for an unknown room id.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li><code>capacity</code> is an integer, 0 or more.</li>
  <li><code>start</code>, <code>end</code> and <code>attendees</code> are integers.</li>
  <li>Room ids and meeting ids are non-empty strings.</li>
</ul>

<h3>Important</h3>
<p>The tests check the return value of every call.</p>
<p>The chosen room is the smallest one that fits, not the first one added or the first one free. A meeting of 4 goes to a free room of 4 before a free room of 10.</p>

<h3>Example</h3>
<pre><code>app = Scheduler()
app.add_room('r1', 10)      # True
app.book('m1', 9, 10, 8)    # 'r1'
app.schedule('r1')          # ['m1 9-10']
app.move('m1', 11, 12)      # 'r1'
app.availability(9, 10, 8)  # ['r1']
app.cancel('m1')            # True</code></pre>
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
