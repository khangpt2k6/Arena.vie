import type { Problem } from '../types'
import { testsFrom } from '../tests'
import referencePython from './concert-seat-booking.reference.py?raw'
import runnerPython from './concert-seat-booking.runner.py?raw'
import starterPython from './concert-seat-booking.starter.py?raw'

const description = `
<h3>Your task</h3>
<p>Build <code>BoxOffice(rows, per_row, price, hold_ticks)</code> for one concert. A customer holds a seat while paying, then confirms the purchase. Your main job is to model those state changes without selling a seat twice.</p>
<h3>Seats and state</h3>
<ul>
<li>Rows are A through Z; seats in each row start at 1. For example, B3 is row B, seat 3. Seating order is row first, then numeric seat number.</li>
<li>Every seat costs the same integer price and starts <code>'free'</code>. A hold makes it <code>'held'</code>; a confirmed purchase makes it permanently <code>'booked'</code>.</li>
<li>A hold made at tick at ends at <code>at + hold_ticks</code>. Part 1 keeps calls before expiry; Part 2 adds expired holds.</li>
</ul>
<h3>Input guarantees</h3>
<ul>
<li>The constructor receives 1 to 26 rows, at least 1 seat per row, a non-negative price, and positive hold_ticks. Seat labels always exist, holder names are non-empty, and timestamps are non-negative integers in nondecreasing order.</li>
<li>Implement only the two checks below: an unavailable seat cannot be held, and a purchase needs the customer's own live hold. Other malformed inputs are outside this exercise.</li>
</ul>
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
<p>Part 1 is the main exercise. Part 2 is one follow-up using the same objects. Explain which class owns each piece of state as you code.</p>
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
<h3>Your task</h3>
<p>Implement holds, purchases, releases, and reports. The two checks protect the normal booking flow; no constructor or unknown-seat validation is required.</p>
<h3>Booking methods</h3>
<ul>
<li><code>hold(seat, holder, at)</code>: hold the seat and return <code>at + hold_ticks</code>. Renewing your own hold resets its end time. If it is booked or another customer holds it, raise <code>ValueError('seat unavailable')</code> without changing anything.</li>
<li><code>confirm(seat, holder, at)</code>: turn this customer's live hold into a booking, add price to revenue, and return price. Without their own live hold, raise <code>ValueError('no live hold to confirm')</code>.</li>
<li><code>release(seat, holder, at)</code>: remove that customer's hold and return <code>True</code>. If they have no live hold, return <code>False</code>. Releasing never undoes a booking.</li>
</ul>
<h3>Reports</h3>
<ul>
<li><code>status(seat, at)</code>: return <code>'free'</code>, <code>'held'</code>, or <code>'booked'</code>.</li>
<li><code>seats_of(holder, at)</code>: return this customer's held and booked seat labels in seating order, or <code>[]</code>.</li>
<li><code>available(at)</code>: return the number of free seats. <code>revenue()</code>: return the total from confirmed purchases only.</li>
<li><code>rows(at)</code>: return one string per row, such as <code>'A .hB'</code>. Use . for free, h for held, and B for booked, with seats in numeric order.</li>
</ul>
<h3>For this part</h3>
<ul>
<li>All calls occur before any outstanding hold expires, so a hold remains until confirmed or released.</li>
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
<h3>Your task</h3>
<p>Follow-up: a customer may abandon payment. Let their hold expire so someone else can use the seat. No methods are added.</p>
<h3>The new rule</h3>
<ul>
<li>A hold is live only while <code>at &lt; end</code>. At the end tick itself, treat the seat as free unless it was booked.</li>
<li>Every method must use this rule: status and reports show the seat as free, another customer may hold it, confirming the expired hold raises the existing no-live-hold error, and releasing it returns False.</li>
<li>Renewing your own live hold still moves its end to <code>at + hold_ticks</code>. Bookings never expire.</li>
<li>For example, a hold placed at tick 0 for 5 ticks is live at 4 and expired at 5. Check expiry during calls; no timer or background process is needed.</li>
</ul>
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
    'Reject a hold when the seat is booked or held by someone else. Confirm only the current holder. Those are the two checks this exercise requires.',
    'Build the seat labels once in seating order so all reports use the same order. Inputs already guarantee that a requested seat exists.',
    'Part 2: store the end tick next to the holder. Write one helper that returns who holds a seat at tick at, or None when the hold has ended. Let every method ask it, so they all agree about the end tick.',
    'Part 2: do not sweep old holds out. A hold whose end is at or before at is simply treated as gone when you read it.',
  ],
  editorial: `
<h3>Part 1: two claims, two dicts</h3>
<p>A seat can be claimed in two ways that behave nothing alike. A hold can be
dropped. A booking is forever. Give each its own dict, seat to holder, and
let free be a seat that is in neither.</p>

<pre><code>def confirm(self, seat, holder, at):
    if self._holder(seat, at) != holder:
        raise ValueError('no live hold to confirm')
    del self._holds[seat]
    self._booked[seat] = holder
    self._revenue += self._price
    return self._price</code></pre>

<ul>
  <li><code>confirm</code> is the only place a seat moves from one dict to the other. Keeping that move in one method is what stops a seat being held and booked at once.</li>
  <li>A booked seat has no hold left. The same live-holder helper can protect confirmation in both parts.</li>
  <li>Build labels once in seating order. <code>seats_of</code>, <code>available</code>, and <code>rows</code> walk that list. Seat labels are guaranteed valid, so no lookup validation is needed.</li>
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

<h3>Optional discussion after the exercise</h3>
<p>These are conversation topics only; no extra implementation is required.</p>
<ul>
  <li><strong>Two fans confirming at the same moment.</strong> Nothing here is thread safe. Say where the check and the write must happen together: a lock per seat, or a unique constraint in the database.</li>
  <li><strong>Best available seats.</strong> Hold three seats side by side in one row. That is a search for a run of free seats, on top of the same model.</li>
  <li><strong>Price tiers.</strong> A price per row or per section, so revenue is no longer a count times one price.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: testsFrom('concert-seat-booking'),
}
