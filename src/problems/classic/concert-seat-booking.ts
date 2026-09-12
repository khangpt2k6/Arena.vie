import type { Problem, TestCase } from '../types'
import referencePython from './concert-seat-booking.reference.py?raw'
import runnerPython from './concert-seat-booking.runner.py?raw'
import starterPython from './concert-seat-booking.starter.py?raw'

const description = `
<p>Design the box office for one concert. A seat may be held while someone decides and sold once they pay, and no seat is ever sold twice. Time arrives as a tick with every call; there is no clock inside.</p>

<p>Implement the <code>BoxOffice</code> class:</p>
<pre><code>BoxOffice(rows: int, per_row: int, price: int, hold_ticks: int)
def hold(self, seat: str, holder: str, at: int) -> int
def confirm(self, seat: str, holder: str, at: int) -> int
def release(self, seat: str, holder: str, at: int) -> bool
def status(self, seat: str, at: int) -> str
def seats_of(self, holder: str, at: int) -> list[str]
def available(self, at: int) -> int
def revenue(self) -> int
def rows(self, at: int) -> list[str]</code></pre>
<ul>
  <li><code>BoxOffice(rows, per_row, price, hold_ticks)</code> builds an empty house. Every seat costs the same, and a hold lasts <code>hold_ticks</code>.</li>
  <li><code>hold(seat, holder, at)</code> claims a seat and returns the tick the claim runs out on.</li>
  <li><code>confirm(seat, holder, at)</code> turns that holder's live hold into a sale and returns the price paid.</li>
  <li><code>release(seat, holder, at)</code> gives up that holder's live hold and returns whether there was one to give up.</li>
  <li><code>status(seat, at)</code> returns <code>'free'</code>, <code>'held'</code> or <code>'booked'</code> as of that tick.</li>
  <li><code>seats_of(holder, at)</code> returns the seats that holder has live holds on or has bought, in seating order.</li>
  <li><code>available(at)</code> returns how many seats are neither held nor sold at that tick.</li>
  <li><code>revenue()</code> returns everything taken so far.</li>
  <li><code>rows(at)</code> returns one entry per row, showing the house as of that tick.</li>
</ul>

<h3>Holds</h3>
<ul>
  <li>A hold placed at <code>t</code> runs out at <code>t + hold_ticks</code>. The window is half-open: at exactly that tick the hold is already gone and the seat reads <code>'free'</code>.</li>
  <li>Nothing sweeps expired holds. A hold is live only when the tick being asked about is still before its expiry, so the same stored hold reads live at one tick and gone at a later one.</li>
  <li>Holding a seat you already hold live replaces the claim and pushes the expiry out from the new tick.</li>
  <li>Holding a seat someone else holds live: <code>ValueError('seat is held by someone else')</code>. Once their hold runs out, the seat is yours to take.</li>
</ul>

<h3>Sales</h3>
<ul>
  <li>Only a live hold can be confirmed, and only by the holder that placed it. Anything else: <code>ValueError('no live hold to confirm')</code>.</li>
  <li>A sale is permanent. A booked seat cannot be held, confirmed again or released, and <code>hold</code> and <code>confirm</code> both answer <code>ValueError('seat is already booked')</code>.</li>
  <li><code>release</code> never raises over state. It returns <code>False</code> for a seat this holder has no live hold on, including one that is booked or already expired.</li>
  <li><code>revenue()</code> only moves on a confirmed sale. A hold earns nothing.</li>
</ul>

<h3>Validation</h3>
<ul>
  <li><code>rows</code> or <code>per_row</code> below <code>1</code>: <code>ValueError('rows must be at least 1')</code> and <code>ValueError('seats per row must be at least 1')</code>.</li>
  <li>More than 26 rows: <code>ValueError('rows must be at most 26')</code>, since rows are named by a single letter.</li>
  <li>A negative price: <code>ValueError('price must be at least 0')</code>. A price of <code>0</code> is allowed.</li>
  <li><code>hold_ticks</code> below <code>1</code>: <code>ValueError('hold ticks must be at least 1')</code>.</li>
  <li>A seat this house does not have: <code>ValueError('unknown seat')</code>.</li>
  <li>An empty holder: <code>ValueError('holder must not be empty')</code>.</li>
  <li>A negative tick: <code>ValueError('time must not be negative')</code>. Any of these that is not a whole number: <code>ValueError('&lt;subject&gt; must be a whole number')</code>.</li>
</ul>

<h3>Output format</h3>
<pre><code>seat label  -> f'{row_letter}{seat_number}'
rows entry  -> f'{row_letter} {marks}'</code></pre>
<ul>
  <li>Rows are lettered from <code>A</code>, seats within a row numbered from <code>1</code>, so the third seat of the second row is <code>'B3'</code>.</li>
  <li>A mark is <code>'.'</code> free, <code>'h'</code> held, <code>'B'</code> booked, one per seat left to right. A row of four with the second sold is <code>'A .B..'</code>.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li>Ticks are whole numbers handed in by the caller. Nothing expires in the background and no call moves time on its own.</li>
  <li>Holders are opaque strings, compared exactly and never parsed.</li>
  <li>Every seat costs the same. There is no seating tier, no fee and no refund.</li>
  <li>One show. There is no calendar here and no second night.</li>
</ul>
`

export const concertSeatBooking: Problem = {
  slug: 'concert-seat-booking',
  title: 'Concert Seat Booking',
  difficulty: 'Medium',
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
