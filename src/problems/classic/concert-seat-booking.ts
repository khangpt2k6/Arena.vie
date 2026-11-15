import type { Problem, TestCase } from '../types'
import referencePython from './concert-seat-booking.reference.py?raw'
import runnerPython from './concert-seat-booking.runner.py?raw'
import starterPython from './concert-seat-booking.starter.py?raw'

const description = `
<h3>The idea</h3>
<p>You run the box office for one concert. A fan picks a seat and
<strong>holds</strong> it while they pay. When they pay, they
<strong>confirm</strong> and the seat is <strong>booked</strong>. The rule that
matters most: a seat is never sold twice.</p>

<p>This problem has two parts, like the real interview. Part 1 is the basic
box office. Part 2 is the follow-up the interviewer asks next, and it opens once
Part 1 passes.</p>

<pre><code>class BoxOffice:
    def __init__(self, rows, per_row, price, hold_ticks)
    def hold(self, seat, holder, at) -&gt; int
    def confirm(self, seat, holder, at) -&gt; int
    def release(self, seat, holder, at) -&gt; bool
    def status(self, seat, at) -&gt; str
    def seats_of(self, holder, at) -&gt; list[str]
    def available(self, at) -&gt; int
    def revenue(self) -&gt; int
    def rows(self, at) -&gt; list[str]</code></pre>

<h3>Seats</h3>
<ul>
  <li>Rows are named by one letter, starting at <code>A</code>. Seats in a row are numbered from <code>1</code>.</li>
  <li>A seat label is the row letter, then the seat number. The third seat of row <code>B</code> is <code>'B3'</code>.</li>
  <li>Seating order is row <code>A</code> first, then <code>B</code>, and so on. Inside a row, seat <code>1</code> comes first.</li>
  <li>Every seat costs <code>price</code>.</li>
  <li>A seat is <code>'free'</code>, <code>'held'</code> (someone holds it) or <code>'booked'</code> (someone bought it). A booked seat stays booked forever.</li>
</ul>

<h3>Time</h3>
<ul>
  <li>Time is a whole number of ticks. Every call passes the current tick as <code>at</code>. The class has no clock of its own.</li>
  <li><code>hold_ticks</code> is how long a hold lasts. A hold placed at tick <code>at</code> ends at tick <code>at + hold_ticks</code>.</li>
</ul>

<h3>Rules for every part</h3>
<ul>
  <li><code>rows</code> and <code>per_row</code> are whole numbers, 1 or more.</li>
  <li><code>price</code> and <code>at</code> are 0 or more. <code>hold_ticks</code> is 1 or more.</li>
  <li>Holders are non-empty strings, compared exactly.</li>
  <li>The tests check every return value and the exact message of every <code>ValueError</code>.</li>
</ul>
`

export const concertSeatBooking: Problem = {
  slug: 'concert-seat-booking',
  title: 'Concert Seat Booking',
  difficulty: 'Medium',
  budgetMinutes: 40,
  companies: ['servicenow'],
  category: 'classic',
  group: 'invariants',
  topics: ['Modelling', 'Invariants', 'Expiry', 'Reservations'],
  oopFocus: [
    'Protect the one rule the whole system exists for',
    'Keep a claim that can be dropped apart from one that is forever',
    'Let a hold run out by being read, not by being swept',
  ],
  summary:
    'Let fans hold a seat while they pay, then sell it, and never sell a seat twice. Then make holds run out on their own.',
  description,
  source: `
<p>ServiceNow: a candidate's technical round was "design a concert booking
system" as object oriented design, coded live. They called it easy, but the
interviewers asked a question about almost every two lines of code, so be
ready to explain each class, field and check as you write it (candidate
report, found November 2026).</p>
<p>Booking systems come up in other ServiceNow loops too: a BookMyShow low
level design (entities, APIs, tables) in an IC2 round on
<a href="https://leetcode.com/discuss/post/8559935/" target="_blank" rel="noreferrer">LeetCode Discuss</a>
(October 2026), and a BookMyShow style design in an Associate Software
Engineer intern's hiring manager round
(<a href="https://medium.com/@shashank21005/my-servicenow-interview-experience-ase-intern-016036b30cc1" target="_blank" rel="noreferrer">Medium</a>,
November 2025).</p>
`,
  levels: [
    {
      level: 1,
      minutes: 25,
      title: 'Hold, confirm, release',
      goal: 'The box office and its reports',
      description: 'Hold seats, sell them, give them back, and report on the house.',
      statement: `
<h3>Part 1: hold, confirm, release</h3>
<p>Build the box office. In this part a hold stays until it is confirmed or
released.</p>

<h3>BoxOffice(rows, per_row, price, hold_ticks)</h3>
<p>Create <code>rows</code> rows of <code>per_row</code> seats. Every seat starts free.</p>
<ul>
  <li>If <code>rows</code> is more than 26, raise <code>ValueError('rows must be at most 26')</code>. There are only 26 letters.</li>
</ul>

<h3>hold(seat, holder, at)</h3>
<p>Give <code>holder</code> a hold on <code>seat</code>. Return the tick the hold ends, <code>at + hold_ticks</code>.</p>
<p>Check these in order and raise the first one that applies:</p>
<ul>
  <li>No such seat: <code>ValueError('unknown seat')</code>.</li>
  <li>The seat is booked: <code>ValueError('seat is already booked')</code>.</li>
  <li>Someone else holds it: <code>ValueError('seat is held by someone else')</code>.</li>
</ul>
<p>If <code>holder</code> already holds the seat, the hold is renewed and its end moves to <code>at + hold_ticks</code>.</p>

<h3>confirm(seat, holder, at)</h3>
<p>Sell <code>seat</code> to <code>holder</code>. Return the price paid.</p>
<p>Check these in order and raise the first one that applies:</p>
<ul>
  <li>No such seat: <code>ValueError('unknown seat')</code>.</li>
  <li>The seat is booked: <code>ValueError('seat is already booked')</code>.</li>
  <li><code>holder</code> does not hold it: <code>ValueError('no live hold to confirm')</code>. That covers a free seat and a seat someone else holds.</li>
</ul>
<p>On success the hold turns into a booking and <code>price</code> is added to revenue.</p>

<h3>release(seat, holder, at)</h3>
<p>Drop the hold <code>holder</code> has on <code>seat</code>. Return <code>True</code> if a hold was dropped.</p>
<ul>
  <li>No such seat: raise <code>ValueError('unknown seat')</code>.</li>
  <li>If <code>holder</code> does not hold the seat, return <code>False</code> and change nothing. That covers a free seat, a seat someone else holds, and a booked seat.</li>
  <li>After a release the seat is free, and anyone can hold it.</li>
</ul>

<h3>status(seat, at)</h3>
<p>Return <code>'free'</code>, <code>'held'</code> or <code>'booked'</code>. No such seat: raise <code>ValueError('unknown seat')</code>.</p>

<h3>Reports</h3>
<ul>
  <li><code>seats_of(holder, at)</code> returns the labels of the seats <code>holder</code> has booked or holds, in seating order. <code>[]</code> if none.</li>
  <li><code>available(at)</code> returns how many seats are free.</li>
  <li><code>revenue()</code> returns <code>price</code> times the number of seats sold. A hold adds nothing.</li>
  <li><code>rows(at)</code> returns one string per row, row <code>A</code> first: the row letter, one space, then one mark per seat from seat <code>1</code>. The marks are <code>'.'</code> free, <code>'h'</code> held and <code>'B'</code> booked. Row <code>A</code> with four seats and seat 2 booked is <code>'A .B..'</code>.</li>
</ul>

<h3>Part 1 rule</h3>
<ul>
  <li>No test reaches the end of a hold. Every <code>at</code> is before the end of every hold still in place. So a hold only goes away when it is confirmed or released.</li>
</ul>

<h3>Example</h3>
<pre><code>office = BoxOffice(2, 3, 50, 5)
office.rows(0)                  # ['A ...', 'B ...']
office.available(0)             # 6
office.hold('A1', 'ann', 0)     # 5
office.status('A1', 0)          # 'held'
office.seats_of('ann', 0)       # ['A1']
office.confirm('A1', 'ann', 2)  # 50
office.revenue()                # 50
office.hold('A2', 'ann', 3)     # 8
office.release('A2', 'ann', 3)  # True
office.rows(3)                  # ['A B..', 'B ...']
office.available(3)             # 5</code></pre>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'Holds run out',
      goal: 'A hold ends at its end tick',
      description: 'The follow-up: the same methods, with holds that run out.',
      statement: `
<h3>Part 2: holds run out</h3>
<p>The interviewer's follow-up: "Fans hold a seat and then close the tab. That
seat is blocked forever. Make a hold run out if it is not confirmed in
time."</p>
<p>The methods stay the same. One rule is new.</p>

<h3>What changes</h3>
<ul>
  <li>A hold is <strong>live</strong> while <code>at</code> is before its end: <code>at &lt; end</code>, where <code>end</code> is the tick <code>hold</code> returned.</li>
  <li>At the end tick itself the hold is gone. With <code>hold_ticks=5</code>, a hold placed at tick 0 is live at tick 4 and gone at tick 5.</li>
  <li>A hold that is not live counts as no hold at all, in every method. The seat reads as free, anyone can hold it, and the old holder can no longer confirm it (<code>'no live hold to confirm'</code>) or release it (<code>False</code>).</li>
  <li>Renewing your own live hold still moves its end to <code>at + hold_ticks</code>.</li>
  <li>Ticks can come in any order. Only the end and the <code>at</code> of the call matter. A hold placed at tick 10 that ends at 15 is live at ticks 0, 12 and 14, and gone at 15 and 20.</li>
  <li>A booking never runs out.</li>
</ul>

<h3>Why this is harder</h3>
<p>In Part 1 a hold could be a plain "seat to holder" entry that only
<code>confirm</code> and <code>release</code> ever removed. Now every hold needs
its end tick, and every method has to ask "is this hold still live at
<code>at</code>?" before trusting it. Nothing runs between calls, so you cannot
clear out old holds on a timer. Check the end when you read the hold.</p>

<h3>Example</h3>
<pre><code>office = BoxOffice(1, 3, 20, 4)
office.hold('A1', 'ann', 0)     # 4
office.status('A1', 3)          # 'held'
office.status('A1', 4)          # 'free', the hold ended at tick 4
office.available(4)             # 3
office.confirm('A1', 'ann', 4)  # ValueError('no live hold to confirm')
office.hold('A1', 'bob', 4)     # 8
office.seats_of('ann', 4)       # []
office.seats_of('bob', 4)       # ['A1']</code></pre>
`,
    },
  ],
  hints: [
    'Part 1: a seat has two kinds of claim. A hold can be dropped, a booking is forever. Keep them in two dicts, seat to holder. A seat in neither is free, so free needs no storage.',
    'Check booked before held, in every method. A sold seat is never a hold.',
    'Build the set of seat labels once, in the constructor, and write the unknown seat check as one small helper. Every method then raises the same error the same way.',
    'Part 2: store the end tick next to the holder. Write one helper that returns who holds a seat at tick at, or None when the hold has ended. Let every method ask it, so they all agree about the end tick.',
    'Part 2: do not sweep old holds out. A hold whose end is at or before at is simply treated as gone when you read it.',
  ],
  editorial: `
<h3>Part 1: two claims, two dicts</h3>
<p>A seat can be claimed in two ways that behave nothing alike. A hold can be
dropped. A booking is forever. Give each its own dict, seat to holder, and
let free be a seat that is in neither.</p>

<pre><code>def confirm(self, seat, holder, at):
    self._require_seat(seat)
    if seat in self._booked:
        raise ValueError('seat is already booked')
    if self._holds.get(seat) != holder:
        raise ValueError('no live hold to confirm')
    del self._holds[seat]
    self._booked[seat] = holder
    self._revenue += self._price
    return self._price</code></pre>

<ul>
  <li><code>confirm</code> is the only place a seat moves from one dict to the other. Keeping that move in one method is what stops a seat being held and booked at once.</li>
  <li>Test <code>_booked</code> first everywhere. A sold seat is not a hold, so asking about holds first gives the wrong error.</li>
  <li>Build the labels once in the constructor, as a list in seating order and a set for the unknown seat check. <code>seats_of</code>, <code>available</code> and <code>rows</code> walk the list, and the check is O(1).</li>
  <li>A running revenue total is simpler than counting bookings every time. A hold never touches it.</li>
</ul>
<p>The common slip is <code>release</code> raising for a seat you do not hold.
The spec says return <code>False</code>, so callers never need a
<code>try</code> around it.</p>

<h3>Part 2: a hold that runs out by being read</h3>
<p>Now a hold needs its end tick. Store <code>(holder, end)</code> and write one
helper that every method asks:</p>

<pre><code>def _holder(self, seat, at):
    entry = self._holds.get(seat)
    if entry is None or entry[1] &lt;= at:
        return None
    return entry[0]</code></pre>

<ul>
  <li>This is the only place the end tick is compared, so <code>hold</code>, <code>confirm</code>, <code>release</code>, <code>status</code> and the reports cannot disagree about when a hold ended.</li>
  <li><code>&lt;=</code> makes the end tick exclusive. A hold placed at 0 with 4 ticks is gone at 4, so it lasted exactly 4 ticks.</li>
  <li>An old hold is never deleted. It stays in the dict, ignored, until someone claims the seat again. That costs at most one entry per seat and no background work.</li>
  <li>The answer most people reach for first is a timer or a sweep that deletes old holds. Both depend on something running at the right moment, and both are hard to test at the exact end tick. Reading the end tick on every call has neither problem.</li>
</ul>
<p>The follow-up bites a Part 1 solution that stored only the holder: every
method that trusted "the seat is in <code>_holds</code>" now has to ask the
helper instead.</p>

<h3>What else they might ask</h3>
<ul>
  <li><strong>Two fans confirming at the same moment.</strong> Nothing here is thread safe. Say where the check and the write must happen together: a lock per seat, or a unique constraint in the database.</li>
  <li><strong>Best available seats.</strong> Hold three seats side by side in one row. That is a search for a run of free seats, on top of the same model.</li>
  <li><strong>Price tiers.</strong> A price per row or per section, so revenue is no longer a count times one price.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./concert-seat-booking.tests.json').then((module) => module.default as TestCase[]),
}
