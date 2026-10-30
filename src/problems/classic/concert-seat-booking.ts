import type { Problem, TestCase } from '../types'
import referencePython from './concert-seat-booking.reference.py?raw'
import runnerPython from './concert-seat-booking.runner.py?raw'
import starterPython from './concert-seat-booking.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>You are building the box office for one concert. A seat can be held for a limited time and then sold to its holder. A seat is never sold twice.</p>

<p>Implement the following methods in the provided <code>BoxOffice</code> class:</p>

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

<h3>Seat map</h3>
<ul>
  <li>Rows are named by one letter starting at <code>A</code>. Seats in a row are numbered from <code>1</code>.</li>
  <li>A <strong>seat label</strong> is the row letter followed by the seat number. The third seat of the second row is <code>'B3'</code>.</li>
  <li><strong>Seating order</strong> is row <code>A</code> first, then <code>B</code>, and so on. Within a row, seat <code>1</code> comes first.</li>
  <li>Every seat costs <code>price</code>.</li>
</ul>

<h3>Time and holds</h3>
<ul>
  <li>Time is an integer tick, passed as <code>at</code> on every call. The class has no clock of its own.</li>
  <li>A hold placed at tick <code>t</code> has expiry <code>t + hold_ticks</code>.</li>
  <li>A hold with expiry <code>e</code> is <strong>live</strong> at tick <code>at</code> if <code>at &lt; e</code>. At exactly <code>e</code> the hold is gone.</li>
  <li>Calls can pass ticks in any order. A hold placed at tick 10 with expiry 15 is live at tick 0, 12 or 14, and gone at tick 15 or 20.</li>
  <li>A seat is <code>'booked'</code> once sold, <code>'held'</code> if it has a live hold, and <code>'free'</code> otherwise.</li>
</ul>

<h3>BoxOffice(rows, per_row, price, hold_ticks)</h3>
<p>Create a house of <code>rows</code> rows with <code>per_row</code> seats each. Every seat starts free.</p>
<p>Requirements:</p>
<ul>
  <li>If <code>rows</code> is greater than 26, raise <code>ValueError('rows must be at most 26')</code>.</li>
</ul>

<h3>BoxOffice.hold(seat, holder, at)</h3>
<p>Give <code>holder</code> a hold on <code>seat</code> starting at tick <code>at</code>. Return the expiry, <code>at + hold_ticks</code>.</p>
<p>Requirements, checked in this order:</p>
<ul>
  <li>If the house has no such seat, raise <code>ValueError('unknown seat')</code>.</li>
  <li>If the seat is booked, raise <code>ValueError('seat is already booked')</code>.</li>
  <li>If another holder has a live hold on the seat at <code>at</code>, raise <code>ValueError('seat is held by someone else')</code>.</li>
  <li>Otherwise, the new hold replaces any previous hold on the seat. If <code>holder</code> already held it, the expiry moves to <code>at + hold_ticks</code>.</li>
  <li>A seat whose hold has expired can be held by anyone.</li>
</ul>

<h3>BoxOffice.confirm(seat, holder, at)</h3>
<p>Sell <code>seat</code> to <code>holder</code>. Return the price paid.</p>
<p>Requirements, checked in this order:</p>
<ul>
  <li>If the house has no such seat, raise <code>ValueError('unknown seat')</code>.</li>
  <li>If the seat is booked, raise <code>ValueError('seat is already booked')</code>.</li>
  <li>If <code>holder</code> has no live hold on the seat at <code>at</code>, raise <code>ValueError('no live hold to confirm')</code>. This includes a seat nobody holds, a seat another holder holds, and an expired hold.</li>
  <li>On success, remove the hold, book the seat for <code>holder</code>, and add <code>price</code> to revenue.</li>
  <li>A booked seat stays booked forever.</li>
</ul>

<h3>BoxOffice.release(seat, holder, at)</h3>
<p>Remove the live hold of <code>holder</code> on <code>seat</code>. Return <code>True</code> if one was removed, otherwise <code>False</code>.</p>
<p>Requirements:</p>
<ul>
  <li>If the house has no such seat, raise <code>ValueError('unknown seat')</code>.</li>
  <li>If <code>holder</code> has no live hold on the seat at <code>at</code>, return <code>False</code> and change nothing. This includes a booked seat and an expired hold.</li>
  <li>After a release, the seat is free and anyone can hold it.</li>
</ul>

<h3>BoxOffice.status(seat, at)</h3>
<p>Return <code>'free'</code>, <code>'held'</code> or <code>'booked'</code> for <code>seat</code> at tick <code>at</code>.</p>
<p>Requirements:</p>
<ul>
  <li>If the house has no such seat, raise <code>ValueError('unknown seat')</code>.</li>
</ul>

<h3>BoxOffice.seats_of(holder, at)</h3>
<p>Return the labels of the seats that <code>holder</code> has bought or has a live hold on at <code>at</code>, in seating order.</p>
<p>Requirements:</p>
<ul>
  <li>Return <code>[]</code> if the holder has no such seats.</li>
</ul>

<h3>BoxOffice.available(at), BoxOffice.revenue()</h3>
<ul>
  <li><code>available(at)</code> returns the number of seats that are free at tick <code>at</code>.</li>
  <li><code>revenue()</code> returns <code>price</code> times the number of seats sold. A hold adds nothing.</li>
</ul>

<h3>BoxOffice.rows(at)</h3>
<p>Return one string per row, row <code>A</code> first, showing every seat's status at tick <code>at</code>.</p>
<p>Requirements:</p>
<ul>
  <li>Each entry is the row letter, one space, then one mark per seat from seat <code>1</code> to the last seat.</li>
  <li>The marks are <code>'.'</code> for free, <code>'h'</code> for held, and <code>'B'</code> for booked.</li>
  <li>For example, row <code>A</code> with four seats and seat 2 booked is <code>'A .B..'</code>.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li><code>rows</code> and <code>per_row</code> are positive integers.</li>
  <li><code>price</code> is an integer, 0 or more.</li>
  <li><code>hold_ticks</code> is a positive integer.</li>
  <li><code>at</code> is an integer, 0 or more.</li>
  <li>Holders are non-empty strings, compared exactly.</li>
</ul>

<h3>Important</h3>
<p>The tests check the return value of every call and the exact message of every <code>ValueError</code>.</p>
<p>Expired holds are not removed in the background. Whether a hold is live depends only on its expiry and the <code>at</code> of the current call.</p>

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
`

export const concertSeatBooking: Problem = {
  slug: 'concert-seat-booking',
  title: 'Concert Seat Booking',
  difficulty: 'Medium',
  budgetMinutes: 40,
  category: 'classic',
  group: 'invariants',
  topics: ['Modelling', 'Invariants', 'Expiry', 'Reservations'],
  oopFocus: [
    'Protect the one rule the whole system exists for',
    'Let a claim expire by being read rather than by being swept',
    'Separate a reversible claim from a permanent one',
  ],
  summary:
    'Build a box office where a seat can be held while someone decides, holds lapse on their own, and no seat is ever sold twice.',
  description,
  levels: [],
  hints: [
    'There are two different claims on a seat and they behave nothing alike. One expires and can be given up, the other is permanent. Storing them in one field is what makes every method start with a special case.',
    'Do not sweep expired holds. Store the expiry with the hold and decide liveness from the tick you were handed, so a hold nobody ever asks about costs nothing.',
    'Write the liveness test once, as a small private helper, and let hold, confirm, release and status all ask it. Four copies of the same comparison will disagree about the boundary tick.',
    'Decide what happens at exactly the expiry tick and write it down. Half open, where the hold is already gone, is the choice that makes a hold last exactly hold_ticks.',
    'Check booked before checking held. A sold seat is not a hold that has run out, and reaching the hold test at all means the answer is already wrong.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Is there a hold at all, or only a sale?</strong> Ask. A checkout that reserves while someone types their card is the reason this problem is not a set of taken seats, and it is the whole design.</li>
  <li><strong>Who owns the clock?</strong> Push it out to the caller. A box office that reads the wall clock cannot be tested at the expiry boundary, which is exactly the place bugs live.</li>
  <li><strong>What happens at the exact expiry tick?</strong> Pin it down before writing a comparison. Half open or closed is a one character difference and it changes what <code>hold_ticks</code> means.</li>
  <li><strong>Can a hold be extended?</strong> Say yes and say by whom. Letting the same holder re-hold is natural; letting anyone re-hold would make the rule pointless.</li>
  <li><strong>Is a sale reversible?</strong> No here, and saying so simplifies everything downstream. Refunds are a second lifecycle, not a flag.</li>
</ul>

<h3>What kind of problem is this</h3>
<ul>
  <li>An invariant problem wearing a booking system. The rule is one line, no seat is ever sold twice, and every method exists either to uphold it or to report on it.</li>
  <li>The interesting part is that a seat has three states and only two of them are stored. Free is the absence of both a hold and a sale, which is why nothing has to be written when a hold lapses.</li>
  <li>The version most people write first keeps a single <code>taken</code> set and a separate expiry map, and then has to remember to consult both in the right order in five places. Two dictionaries with clear meanings beat one with a convention.</li>
</ul>

<h3>Expiry by reading, not by sweeping</h3>
<pre><code>def _live_hold(self, seat, at):
    entry = self._holds.get(seat)
    if entry is None or entry[1] &lt;= at:
        return None
    return entry</code></pre>
<ul>
  <li>One helper is the only place the boundary is decided, so <code>hold</code>, <code>confirm</code>, <code>release</code> and <code>status</code> cannot disagree about what expired means.</li>
  <li>A lapsed hold is never deleted and never needs to be. The dictionary keeps a dead entry until the seat is claimed again, which costs one entry per seat at worst and no background work at all.</li>
  <li>The alternative is a timer per hold, or a sweep on a schedule. Both put correctness in the hands of something that has to actually run, and both are untestable at the boundary. Say this out loud, because a sweep is the answer an interviewer expects you to reach for first.</li>
  <li><code>&lt;=</code> rather than <code>&lt;</code> is what makes the window half-open, so a hold placed at <code>0</code> with four ticks is gone at <code>4</code> and lasted exactly four.</li>
</ul>

<h3>Two claims, not one</h3>
<ul>
  <li><code>_holds</code> maps a seat to a holder and an expiry. <code>_booked</code> maps a seat to a holder and nothing else, because a sale has nothing else to say.</li>
  <li>Every method tests <code>_booked</code> first. A sold seat is not a live hold, not an expired hold, and not free, and ordering the tests is cheaper than encoding that in one structure.</li>
  <li>Confirming moves the seat between the two, and that is the only place both are written. Keeping the transition in one method is what stops a seat existing in both at once.</li>
  <li>Free needs no storage. Deriving it from the absence of the other two means there is no third thing to keep in step.</li>
</ul>

<h3>Complexity</h3>
<ul>
  <li><code>hold</code>, <code>confirm</code>, <code>release</code>: O(s) in the number of seats as written, because validating the label rebuilds the seat list. Holding that list once in the constructor makes them O(1), and is the first thing to fix if the house gets large.</li>
  <li><code>status</code>: same, and O(1) with the same fix.</li>
  <li><code>available</code>, <code>seats_of</code>, <code>rows</code>: O(s), since each reports on every seat. No structure avoids that for <code>rows</code>, and <code>available</code> could be a running count maintained on every write if it were ever hot.</li>
  <li>Memory is O(s), and holds never accumulate beyond one entry per seat.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Testing the hold before the sale, so a booked seat with a stale hold entry reports as held.</li>
  <li>Comparing the expiry four different ways in four methods, so the boundary tick behaves differently depending on which one you ask.</li>
  <li>Letting anyone confirm a hold, which sells the seat to whoever calls last rather than to whoever claimed it.</li>
  <li>Sweeping expired holds on a timer, which turns a pure function of the tick into something that depends on when the sweep ran.</li>
  <li>Adding to revenue on a hold rather than on a sale.</li>
  <li>Letting <code>release</code> raise for a seat with no hold, so every caller has to wrap it.</li>
  <li>Storing free as a state, which gives three stored states where two and an absence would do.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Two people confirming at the same instant.</strong> The one everybody asks. Nothing here is thread-safe, and the honest answer names where the check and the write have to become atomic: a lock per seat, a compare-and-swap, or a unique constraint in the database doing it for you.</li>
  <li><strong>Best available seats.</strong> Asking for three seats together turns lookup into a search over runs of free seats in a row, which is a genuinely different problem sitting on the same model.</li>
  <li><strong>Seating tiers and pricing.</strong> One price becomes a price per seat or per band, and <code>revenue</code> stops being a count times a constant.</li>
  <li><strong>Many shows.</strong> The box office becomes one per show, and something above it owns the calendar. This is the point where the class stops being the system.</li>
  <li><strong>Refunds.</strong> A sale gains a lifecycle, and the permanence that made everything simple here has to be given up deliberately rather than by accident.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./concert-seat-booking.tests.json').then((module) => module.default as TestCase[]),
}
