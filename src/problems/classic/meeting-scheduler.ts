import type { Problem, TestCase } from '../types'
import cases from './meeting-scheduler.tests.json'
import referencePython from './meeting-scheduler.reference.py?raw'
import runnerPython from './meeting-scheduler.runner.py?raw'
import starterPython from './meeting-scheduler.starter.py?raw'

const description = `
<p>Book meetings into rooms. Two rules do all the work: a meeting goes into the smallest room that can hold it, and two meetings never share a room at the same time. Everything interesting comes from what happens when a booking is cancelled or moved.</p>

<h3>Time</h3>
<p>Times are integers, and an interval is half open: <code>[start, end)</code>. A meeting from 9 to 10 and one from 10 to 11 do not clash. An interval where the end is at or before the start is invalid.</p>

<h3>Interface to implement</h3>
<ul>
  <li><code>add_room(room_id, capacity)</code> returns <code>True</code>, or <code>False</code> when that id already exists.</li>
  <li><code>book(meeting_id, start, end, attendees)</code> returns the id of the room that took it, or <code>None</code>.</li>
  <li><code>cancel(meeting_id)</code> frees the slot and returns whether there was anything to cancel.</li>
  <li><code>move(meeting_id, start, end)</code> puts an existing meeting at a new time, keeping its attendee count, and returns the room it landed in. The room may change.</li>
  <li><code>availability(start, end, attendees)</code> returns the sorted ids of every room that could host such a meeting right now.</li>
  <li><code>schedule(room_id)</code> returns <code>meeting_id start-end</code> for that room, earliest first. An unknown room returns an empty list.</li>
</ul>

<h3>Choosing a room</h3>
<p>Among the rooms with enough capacity that are free for the whole interval, take the one with the smallest capacity. Break a tie on the room id, ascending. That keeps the big rooms available for the meetings that actually need them.</p>

<h3>What book refuses</h3>
<ul>
  <li>A meeting id that is already booked.</li>
  <li>An end at or before the start.</li>
  <li>An attendee count of zero or less.</li>
  <li>No room with enough capacity free for that interval.</li>
</ul>
<p>Each of those returns <code>None</code> and changes nothing.</p>

<h3>Moving</h3>
<p>A move is the interesting one. The meeting's own current booking must not count as a clash, so a meeting from 9 to 12 can move to 10 to 11 in the same room. If nothing can take the new interval, the move returns <code>None</code> and the meeting stays exactly where it was, at its original time, in its original room.</p>
`

export const meetingScheduler: Problem = {
  slug: 'meeting-scheduler',
  title: 'Meeting Room Scheduler',
  difficulty: 'Medium',
  category: 'classic',
  topics: ['Intervals', 'Allocation', 'Modelling'],
  oopFocus: [
    'Let the room own its own calendar',
    'Keep allocation policy out of the thing being allocated',
    'Make a failed operation leave no trace',
  ],
  summary:
    'Book, cancel and move meetings across rooms of different sizes, always taking the tightest room that is free.',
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
<p>The clash test is three tokens long. Everything that makes this problem worth doing is about where state lives and what happens when an operation fails.</p>
<h3>The room owns the calendar</h3>
<p>A scheduler that keeps one big list of bookings and filters it by room on every call works, and it puts the overlap rule somewhere no room can see. Giving each room its own list makes <code>is_free</code> a question the room answers about itself, and the scheduler shrinks to picking a winner from a list of candidates.</p>
<h3>Half open intervals</h3>
<p>Using <code>[start, end)</code> is not a detail, it is what makes back to back meetings work without a special case. Any implementation that treats an endpoint as occupied loses a slot between every pair of meetings, which is exactly the bug people notice a week after shipping.</p>
<h3>A move is not a cancel plus a book</h3>
<p>It is tempting to implement <code>move</code> that way, and it fails in two directions. Cancel then book loses the meeting entirely when nothing fits, and booking before cancelling makes the meeting clash with itself. Detach, try, and reattach on failure is the only order that leaves the world untouched when the move cannot happen.</p>
<h3>Common traps</h3>
<ul>
  <li>Treating a shared endpoint as an overlap, which silently halves the usable calendar.</li>
  <li>Picking the first free room instead of the smallest, so a two person meeting takes the board room.</li>
  <li>Forgetting the tie break on room id, which makes results depend on dictionary order.</li>
  <li>Leaving a cancelled booking in the room's list, so the slot never comes back.</li>
  <li>Letting a failed move drop the meeting on the floor.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  tests: cases as TestCase[],
}
