import type { LeetCodeSpec, Problem } from '../types'
import { testsFrom } from '../tests'
import { leetcodeRunners } from '../leetcode'
import spec from './rippling-delivery-cost.leetcode.json'
import referenceJavaScript from './rippling-delivery-cost.reference.js?raw'
import referencePython from './rippling-delivery-cost.reference.py?raw'
import starterJavaScript from './rippling-delivery-cost.starter.js?raw'
import starterPython from './rippling-delivery-cost.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<h3>Your task</h3>
<p>Build <code>DeliveryCostTracker</code> to calculate driver pay. Later levels track unpaid deliveries, the busiest moment in a day, and changes to hourly rates.</p>
<h3>Money and time</h3>
<ul>
<li>Driver ids are integers. Rates are integer cents per hour: 1500 means $15.00. Times are integer seconds.</li>
<li>A delivery costs <code>hourlyRateCents * (endTime - startTime) / 3600</code> cents. Keep fractional cents exactly and round only the total being returned.</li>
<li>Return money as dollar strings with exactly 2 decimal places, such as <code>"25.00"</code>. Round to the nearest cent, with half cents rounded up. Keep the same tracker across calls.</li>
</ul>
<p>Each level builds on the earlier levels. Implement the public methods shown in the starter; helper classes and internal structure are your choice.</p>
`

const source = `
<p>The most reported Rippling coding question of 2025 and 2026. It shows up as
the phone screen for SDE-2 and senior candidates and in the onsite for SDE-1,
across India, London and the US. Reports on LeetCode Discuss:
<a href="https://leetcode.com/discuss/post/6850291/sde-2-rippling-offer-india-by-anonymous_-b9pq/" target="_blank" rel="noreferrer">SDE-2, India, June 2025</a>,
<a href="https://leetcode.com/discuss/post/7626571/rippling-sde-2-interview-experience-by-a-xca0/" target="_blank" rel="noreferrer">SDE-2, March 2026</a>,
<a href="https://leetcode.com/discuss/post/8351412/rippling-interview-experience-october-20-teyv/" target="_blank" rel="noreferrer">June 2026</a>,
<a href="https://leetcode.com/discuss/post/8375737/rippling-sde-2swe-2-london-technicalphon-b53r/" target="_blank" rel="noreferrer">SDE-2 / SWE II phone screen, London, July 2026</a>
and
<a href="https://leetcode.com/discuss/post/8382649/sde-2-rippling-15th-april-2026-rejected-x4exs/" target="_blank" rel="noreferrer">SDE-2, July 2026</a>.</p>
<p>The parts arrive one at a time, each adding methods to the same class.
Interviewers wanted money kept out of a double, and follow-up methods that do
better than a scan of every delivery on each call. In the London screen the
interviewer pointed at a 0.005 rounding case and asked how real financial
systems round.</p>
<p>Level 4 comes from the newest versions, PracHub reports from September and
October 2026 (technical screen, Software Engineer): a driver's rate changes
from an effective time on, a delivery is billed at the rate in effect when it
started even if it is recorded after a later change, and money stays exact
until the total is printed. Those versions also ignore duplicate delivery ids
and deliveries over three hours, which this problem leaves out.</p>
<p>These reports are for SDE-1, SDE-2 / SWE II and senior loops. None confirms
it for US interns. SWE II candidates say Rippling reuses the same questions
across levels, and that interviewers expect code that runs, not pseudocode.</p>
`

export const ripplingDeliveryCost: Problem = {
  slug: 'rippling-delivery-cost',
  title: 'Delivery Cost Tracker',
  difficulty: 'Medium',
  budgetMinutes: 45,
  companies: ['rippling'],
  category: 'icf',
  group: 'simulation',
  topics: ['Simulation', 'Money arithmetic', 'Heap', 'Sweep line'],
  oopFocus: [
    'Keep money as an exact integer and round once, at the edge where it is shown',
    'Give each driver an object that owns its rate and prices a delivery',
    'Pick the data structure per question, so no call rescans the whole history',
  ],
  summary:
    "Rippling's most reported 2025-2026 question: price driver deliveries exactly in cents, pay everything that ended by a time with a heap, find the most drivers out at once in a 24 hour window, then let rates change over time.",
  source,
  description,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'Drivers and the total',
      goal: 'Price every delivery exactly and round once',
      description: 'Add drivers, record deliveries, report the total cost.',
      statement: `
<h3>Your task</h3>
<p>Register drivers, record deliveries, and report the total cost.</p>
<h3>Methods</h3>
<ul>
<li><code>addDriver(driverId, hourlyRateCents)</code>: add the driver and return <code>True</code>. An existing id returns <code>False</code> and keeps its old rate.</li>
<li><code>recordDelivery(driverId, startTime, endTime)</code>: record the delivery and return <code>True</code>. Return <code>False</code> without recording anything for a missing driver or <code>endTime &lt;= startTime</code>.</li>
<li><code>getTotalCost()</code>: return the exact sum of all delivery costs, rounded once to dollars. Return <code>"0.00"</code> with no deliveries. Never round each delivery separately.</li>
</ul>
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= driverId &lt;= 10<sup>6</sup></code></li>
  <li><code>1 &lt;= hourlyRateCents &lt;= 10<sup>5</sup></code></li>
  <li><code>0 &lt;= startTime, endTime &lt;= 10<sup>9</sup></code> and <code>endTime - startTime &lt;= 86400</code>: no delivery lasts longer than a day.</li>
  <li>At most <code>10<sup>4</sup></code> calls in total.</li>
</ul>
<!-- examples -->
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'Paying drivers',
      goal: 'Settle what ended by a time, each delivery once',
      description: 'Pay every delivery that ended by a time, and report what is still owed.',
      statement: `
<h3>Your task</h3>
<p>Pay completed deliveries and keep a separate total for those still unpaid.</p>
<h3>New methods</h3>
<ul>
<li><code>payUpTo(upToTime)</code>: mark all currently recorded unpaid deliveries with <code>endTime &lt;= upToTime</code> as paid. Return the sum paid by this call, rounded once, or <code>"0.00"</code>.</li>
<li><code>getTotalCostUnpaid()</code>: return the exact unpaid cost rounded once. The earlier getTotalCost still includes both paid and unpaid deliveries.</li>
</ul>
<h3>Payment order</h3>
<ul>
<li>Pay each delivery at most once. Deliveries may be recorded out of time order, even after a payment call that would have covered them. They remain unpaid until a later call covers their end time.</li>
<li>Payment cutoffs may decrease. Round each returned amount from its own exact value, so separately rounded payments may not add to the rounded overall total.</li>
<li>Use <code>O(k log n)</code> time when paying k of n unpaid deliveries and <code>O(1)</code> for the unpaid-total query.</li>
</ul>
<p><strong>Constraints:</strong></p>
<ul>
  <li>The level 1 constraints hold.</li>
  <li><code>0 &lt;= upToTime &lt;= 10<sup>9</sup></code></li>
  <li><code>payUpTo</code> runs in <code>O(k log n)</code> when it pays <code>k</code> of <code>n</code> unpaid deliveries, and <code>getTotalCostUnpaid</code> runs in <code>O(1)</code>.</li>
</ul>
<!-- examples -->
`,
    },
    {
      level: 3,
      minutes: 15,
      title: 'Drivers out at once',
      goal: 'Sweep the deliveries that touch a 24 hour window',
      description: 'Report the most drivers on a delivery at the same moment in the last day.',
      statement: `
<h3>Your task</h3>
<p>Add <code>maxActiveDrivers(currentTime)</code> to find the busiest instant in the last 24 hours.</p>
<h3>Counting active drivers</h3>
<ul>
<li>Return the maximum number of simultaneous deliveries at any instant from <code>currentTime - 86400</code> through currentTime, including both window endpoints.</li>
<li>A delivery is active when <code>startTime &lt;= t &lt; endTime</code>. An ending delivery and another starting at that instant do not overlap.</li>
<li>A driver's own deliveries never overlap, so active deliveries equal active drivers. Count paid and unpaid deliveries; ignore rejected records. Return 0 if none are active in the window.</li>
<li>Query times may arrive in any order. Deliveries starting after the query time are outside its window.</li>
</ul>
<p><strong>Constraints:</strong></p>
<ul>
  <li>The earlier constraints hold, and no two deliveries of one driver overlap.</li>
  <li><code>0 &lt;= currentTime &lt;= 10<sup>9</sup></code></li>
  <li>At most <code>100</code> calls to <code>maxActiveDrivers</code>.</li>
</ul>
<!-- examples -->
`,
    },
    {
      level: 4,
      minutes: 15,
      stretch: true,
      title: 'Rates that change',
      goal: 'Keep a rate history per driver and price each delivery at its start',
      description: 'Drivers get new rates from an effective time on, without re-pricing the past.',
      statement: `
<h3>Your task</h3>
<p>Stretch: support hourly-rate changes, including changes scheduled for the future.</p>
<h3><code>updateDriverRate(driverId, hourlyRateCents, effectiveTime)</code></h3>
<ul>
<li>Add the change and return <code>True</code>, or return <code>False</code> unchanged for a missing driver. The original rate is effective from time 0.</li>
<li>When recording a delivery, use the rate with the latest effectiveTime at or before startTime. Use that single rate for the whole delivery, even if a change happens while it runs.</li>
<li>Updates may arrive out of effective-time order. For the same effectiveTime, the last update wins.</li>
<li>A delivery keeps the cost calculated when it was recorded. Later updates never reprice old records; cost totals and payments use those recorded costs.</li>
</ul>
<p><strong>Constraints:</strong></p>
<ul>
  <li>The earlier constraints hold.</li>
  <li><code>1 &lt;= hourlyRateCents &lt;= 10<sup>5</sup></code> and <code>0 &lt;= effectiveTime &lt;= 10<sup>9</sup></code></li>
</ul>
<!-- examples -->
`,
    },
  ],
  hints: [
    'Never use a float for money. A delivery costs hourlyRateCents * seconds / 3600 cents, so keep the integer hourlyRateCents * seconds and divide by 3600 only when you format.',
    'Round half up on integers: if n is the sum of hourlyRateCents * seconds, the total in cents rounded half up is (n + 1800) // 3600. Then print cents // 100, a dot, and cents % 100 padded to two digits.',
    'Python\'s round() and JavaScript\'s toFixed() are both wrong here: round() goes half to even, and toFixed() works on a binary float that may sit just below the half.',
    'For payUpTo, keep the unpaid deliveries in a min-heap keyed on endTime. Pop while the top ended by upToTime. Each delivery is pushed once and popped once, so the work is paid for over its whole life.',
    'Keep the unpaid total as a running integer: add on record, subtract what each payUpTo pops. Then getTotalCostUnpaid is O(1).',
    'For maxActiveDrivers, turn every delivery that touches the window into a +1 at max(start, window start) and a -1 at its end. Sort, with an end before a start at the same time, and track the running maximum.',
    'For updateDriverRate, give each driver two parallel lists, effective times ascending and their rates, starting with (0, the first rate). The rate for a start time is at bisect_right(times, start) - 1.',
  ],
  editorial: `
<p>This is Rippling's most reported coding question for 2025 and 2026, and the
money is the point. Each level is a few lines once the representation is
right, and every bug in a failed attempt traces back to a float or to a
rounding step in the wrong place.</p>

<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>What unit is the rate in?</strong> Cents per hour, an integer. Times are seconds.</li>
  <li><strong>When do we round, and how?</strong> Once, on the exact total, half up to the cent. Not per delivery. Ask it out loud: the interviewer is waiting for it.</li>
  <li><strong>What does a duplicate driver do?</strong> Nothing: <code>false</code>, and the old rate stays.</li>
  <li><strong>Can deliveries arrive out of order?</strong> Yes, by start and by end, and a late one can end before a payment that has already happened.</li>
  <li><strong>Can one driver be on two deliveries at once?</strong> No, which is why level 3 can count deliveries and call them drivers.</li>
</ul>

<h3>The money lesson</h3>
<p>A delivery costs <code>rate * seconds / 3600</code> cents. Store the
numerator, <code>rate * seconds</code>, as an integer, and add numerators.
Only the display divides by 3600:</p>
<pre><code>def _dollars(rate_seconds):
    cents = (rate_seconds + 1800) // 3600   # half up, on integers
    return '%d.%02d' % (cents // 100, cents % 100)</code></pre>
<p>Four traps, all of which the cases here hit:</p>
<ul>
  <li><strong>Floats.</strong> 201 cents an hour for half an hour is exactly 100.5 cents. As a double, <code>2.01 * 1800 / 3600</code> is stored as 1.00499999..., and formatting it gives <code>"1.00"</code>. This is the 0.005 case the London interviewer pointed at.</li>
  <li><strong>Banker's rounding.</strong> Python's <code>round()</code> rounds half to even, so <code>round(12.5)</code> is 12, and <code>round(0.125, 2)</code> is 0.12. The spec says half up. Banks and payroll use half to even in some places on purpose, because it does not drift upward over millions of roundings. Saying that, and saying the spec decides, is exactly the answer to "how do real financial systems round?".</li>
  <li><strong>Rounding per delivery.</strong> Three 6 second deliveries at a dollar an hour cost 1/6 of a cent each. Rounded one by one they are free. Summed exactly they are half a cent, which rounds to a cent.</li>
  <li><strong>Overflow in JavaScript.</strong> Numbers are exact integers only up to 2<sup>53</sup>. Here the largest total is 10<sup>4</sup> deliveries times 10<sup>5</sup> times 86,400, under 10<sup>14</sup>, so plain numbers are safe. Without such a bound, use <code>BigInt</code>. In Python, <code>fractions.Fraction</code> or <code>decimal.Decimal</code> with <code>ROUND_HALF_UP</code> also work, and integers are the simplest.</li>
</ul>

<h3>Level 1</h3>
<p>A <code>Driver</code> object owns its rate and prices a delivery. The
tracker keeps a dict from id to driver and one running integer total. Every
method is O(1).</p>

<h3>Level 2</h3>
<p>The scan is the obvious answer: walk every delivery, pay the unpaid ones
that ended in time. It is O(n) per call, and interviewers asked for better.
Payment goes by end time, so keep the unpaid deliveries in a min-heap keyed on
<code>endTime</code>:</p>
<pre><code>def settle(self, up_to):
    paid = 0
    while self._heap and self._heap[0][0] &lt;= up_to:
        paid += heapq.heappop(self._heap)[1]
    self._unpaid -= paid
    return paid</code></pre>
<p>Each delivery is pushed once on record and popped once when paid, so a
call costs O(k log n) for the k deliveries it pays, and the whole run costs
O(n log n). A late delivery needs no special case: it is pushed whenever it
arrives, and the next call whose time covers its end pops it. Keeping the
unpaid total as a running integer makes <code>getTotalCostUnpaid</code> O(1).
JavaScript has no heap, so write a small one (about 30 lines) or say you would
and use a sorted array with binary search insertion for the interview.</p>
<p>Each payment rounds its own exact amount. Three half cent deliveries paid
one at a time pay three cents against a rounded total of two. Real payroll
systems carry that residue forward (pay whole cents and keep the fraction owed
to the driver), which is a good follow-up to raise yourself.</p>

<h3>Level 3</h3>
<p>The answer only changes where a delivery starts or ends, so sweep those
points. A delivery touches the window <code>[now - 86400, now]</code> when
<code>start &lt;= now</code> and <code>end &gt; now - 86400</code>. Clip its
start to the window, emit <code>(start, +1)</code> and <code>(end, -1)</code>,
sort, and keep a running count and its maximum. Sorting <code>(time, change)</code>
pairs puts <code>-1</code> before <code>+1</code> at the same time, which is
exactly the rule that back to back deliveries do not overlap. O(n log n) per
call.</p>
<p>The filter is the part that matters. A delivery that ended by the window
start, or starts after <code>now</code>, must not enter the sweep at all, or a
peak from outside the window gets counted. Clipping the start is then only
for clarity: deliveries that were all out together before the window and are
all still out after it opens were also all out at its first instant.</p>

<h3>Level 4</h3>
<p>A driver's rate is no longer one number, it is a history. Keep each
driver's effective times sorted with their rates beside them, seeded with
<code>(0, first rate)</code>. An update inserts with
<code>bisect_left</code>, or overwrites when that time is already there, which
is what makes the later call win. Pricing a delivery is one
<code>bisect_right(times, start) - 1</code>. Because the cost is fixed at
record time, the heap, the running totals and the sweep never learn that
rates exist.</p>
<p>The trap is pricing with "the current rate", meaning the last update
called. A delivery recorded late, after a raise that takes effect later than
it started, must still get the old rate.</p>

<h3>Common traps</h3>
<ul>
  <li>A float anywhere in the money path, even only for the final division.</li>
  <li><code>round()</code> or <code>toFixed(2)</code> for the final step.</li>
  <li>Paying a late delivery retroactively in the earlier call, or never paying it.</li>
  <li>Counting a delivery that ends at <code>t</code> as in progress at <code>t</code>.</li>
  <li>Updating the rate on a duplicate <code>addDriver</code>.</li>
</ul>

<h3>Follow-ups interviewers push</h3>
<ul>
  <li><strong>Retroactive corrections.</strong> If an update should re-price deliveries already recorded, keep each driver's deliveries sorted by start and recompute the ones the changed interval covers, adjusting the totals and the unpaid heap by the difference.</li>
  <li><strong>Duplicate ids and long deliveries.</strong> The newest versions pass a delivery id and ignore a repeat, and ignore deliveries over three hours (exactly three is valid). One set of seen ids and one check in <code>recordDelivery</code>.</li>
  <li><strong>A faster level 3.</strong> No delivery is longer than a day, so only deliveries that start after <code>now - 2 * 86400</code> can touch the window. Keep deliveries sorted by start and bisect to them. For a live dashboard, keep a difference map of +1 and -1 per time and sweep only the window.</li>
  <li><strong>Concurrency.</strong> <code>recordDelivery</code> and <code>payUpTo</code> from different threads: a lock around the heap and the running totals, or a single writer queue.</li>
  <li><strong>Currencies.</strong> Store the minor unit per currency (yen has none) and never mix currencies in one sum.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: testsFrom('rippling-delivery-cost'),
}
