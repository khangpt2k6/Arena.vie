import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './doordash-dasher-pay.leetcode.json'
import referenceJavaScript from './doordash-dasher-pay.reference.js?raw'
import referencePython from './doordash-dasher-pay.reference.py?raw'
import starterJavaScript from './doordash-dasher-pay.starter.js?raw'
import starterPython from './doordash-dasher-pay.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>You are writing the part of a payments service that works out what a
Dasher earned in a day. Another service hands you that Dasher's order
activity for the day, and you turn it into an amount.</p>
<p>Each event is <code>[time, orderId, status]</code>. <code>time</code> is
<code>"HH:MM"</code> on a 24 hour clock, from <code>"00:00"</code> to
<code>"23:59"</code>. An order is <strong>ongoing</strong> from the minute it
is <code>ACCEPTED</code> up to, but not including, the minute it is
<code>FULFILLED</code>. An order accepted at 06:15 and fulfilled at 06:19 is
ongoing for 4 minutes.</p>
<p>The pay model is per minute. The base rate is $0.30 a minute, and with
several orders ongoing the rate is the number of ongoing orders times the
base rate. A minute with nothing ongoing pays nothing. Return all amounts in
<strong>cents</strong>, so the base rate is 30.</p>
<p>Each level adds one method to <code>class Solution</code> in Python, or
one function in JavaScript.</p>
`

const source = `
<p>DoorDash's most reported Code Craft prompt. A mid-level candidate who
passed the round posted the full brief on
<a href="https://leetcode.com/discuss/post/7353783/" target="_blank" rel="noreferrer">LeetCode Discuss</a>
in November 2025: a payout endpoint for one Dasher that fetches the day's
order activity from a mocked upstream service and pays by the minute, at a
base rate multiplied by the number of ongoing deliveries, with tests. Level
1 is that rule. Other Code Craft reports with dasher pay:
<a href="https://leetcode.com/discuss/post/6696711/" target="_blank" rel="noreferrer">E4, April 2025</a>
(write the payout feature and its unit tests),
<a href="https://leetcode.com/discuss/post/7401058/" target="_blank" rel="noreferrer">December 2025</a>
(structure the code, then run it), and a
<a href="https://leetcode.com/discuss/post/7546922/" target="_blank" rel="noreferrer">senior candidate in February 2026</a>
who worked through overlapping deliveries and the edges of time windows. The
<a href="https://www.interviewdb.io/question/doordash" target="_blank" rel="noreferrer">InterviewDB DoorDash list</a>
counts 34 reports of "Delivery Payout", the last in October 2026, and the
<a href="https://www.1point3acres.com/interview/company/doordash" target="_blank" rel="noreferrer">1point3acres DoorDash bank</a>
rates "Code Craft: Dasher Pay" very high, reported from November 2025 to
October 2026, with ACCEPTED, FULFILLED and CANCELED events.</p>
<p>Level 2 follows a
<a href="https://prachub.com/companies/doordash/categories/coding-and-algorithms" target="_blank" rel="noreferrer">PracHub</a>
variant with double pay during set time windows. Level 3 follows the
CANCELED status in the 1point3acres summary and a PracHub entry about
duplicate upstream order records, of which only the title is public. The level 3 rules (a cancelled order pays
nothing, the earliest copy of a resent event wins, unknown statuses are
ignored) are choices made here, not from a report. Clarify each one in the
real round.</p>
<p>Who gets it: the reports are E3 to senior. DoorDash's 2026 intern loops
have a 1 hour Interactive Coding Round on a long codebase
(<a href="https://www.glassdoor.com/Interview/DoorDash-Interview-E813073-RVW105806665.htm" target="_blank" rel="noreferrer">October 2026</a>,
<a href="https://www.glassdoor.com/Interview/DoorDash-Interview-E813073-RVW105222508.htm" target="_blank" rel="noreferrer">August 2026</a>),
but no intern has published that prompt. This is the closest public
practice. The real round is a small service with a mocked upstream; here
the upstream's data is passed in directly.</p>
`

export const doordashDasherPay: Problem = {
  slug: 'doordash-dasher-pay',
  title: 'Dasher Pay',
  difficulty: 'Medium',
  budgetMinutes: 45,
  companies: ['doordash'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Simulation', 'Intervals', 'Prefix sums', 'Data cleaning'],
  oopFocus: [
    'Keep money in integer cents from the first line',
    'See that pay per minute times ongoing orders is a sum over orders',
    'Clean the upstream data in one place, then reuse the pay logic unchanged',
  ],
  summary:
    "DoorDash's Code Craft favourite: pay a Dasher by the minute for every ongoing order, then double the peak minutes, then survive messy upstream data with resends, cancels and missing events.",
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'Pay by the minute',
      goal: 'Turn events into ongoing spans and add them up',
      description: 'The rule from the report: 30 cents a minute per ongoing order.',
      statement: `
<p>Return the Dasher's pay for the day in cents.</p>
<ul>
  <li>Events are sorted by time. Every order appears exactly twice: one <code>ACCEPTED</code>, then one <code>FULFILLED</code> at the same minute or later.</li>
  <li>Each minute pays 30 cents times the number of orders ongoing in that minute.</li>
  <li>Order ids are any strings. There may be no events at all.</li>
</ul>
<p>Write <code>dasherPay(events)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong> at most 4,000 events, all within one day.</p>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'Peak windows',
      goal: 'Count the ongoing minutes that fall inside a window',
      description: 'Double pay during peak windows.',
      statement: `
<p>DoorDash now pays double during peak windows. <code>peaks</code> is a list
of <code>[start, end]</code> times, and a window covers the minutes from
<code>start</code> up to, but not including, <code>end</code>. Every minute
inside a window pays 60 cents per ongoing order instead of 30.</p>
<ul>
  <li>Windows never overlap, may come in any order, and may be empty as a list.</li>
  <li><code>end</code> can be <code>"24:00"</code>, the end of the day.</li>
  <li>An order that ends at 17:00 gets no peak minutes from a window that starts at 17:00.</li>
  <li>Events follow the level 1 rules.</li>
</ul>
<p>Write <code>dasherPayWithPeaks(events, peaks)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong> at most 4,000 events and 20 windows.</p>
`,
    },
    {
      level: 3,
      minutes: 15,
      title: 'Messy upstream data',
      goal: 'Clean the events, then pay as before',
      description: 'The upstream resends, reorders and cancels.',
      statement: `
<p>The upstream service turns out to be less tidy than promised. Pay with
the level 2 rules after handling these cases:</p>
<ul>
  <li>Events can come in any order.</li>
  <li>An event can be sent more than once, sometimes with a later time. For each order and status, use the earliest time seen.</li>
  <li>A <code>CANCELED</code> event means the order pays nothing, whenever it happened.</li>
  <li>An order with no <code>ACCEPTED</code> or no <code>FULFILLED</code> pays nothing, and so does one fulfilled before it was accepted.</li>
  <li>Any other status, such as <code>PICKED_UP</code>, carries no pay information. Ignore it.</li>
</ul>
<p>Write <code>dasherPayout(events, peaks)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong> at most 8,000 events and 20 windows.</p>
`,
    },
  ],
  hints: [
    'Work in cents from the start. 0.3 * 3 is 0.8999999999999999 in floating point; 30 * 3 is 90.',
    'Paying 30 cents for each ongoing order in each minute is the same as paying each order 30 cents for each minute it was ongoing. So level 1 is 30 times the sum of (fulfilled - accepted) over the orders.',
    'Parse "HH:MM" into minutes since midnight: hours * 60 + minutes. Then all the comparisons are plain integers.',
    'Level 2: each order earns its base pay plus 30 cents for every one of its minutes inside a peak. The extra is 30 times the overlap of [accepted, fulfilled) with each window.',
    'A day has only 1,440 minutes, so you can also mark the peak minutes in an array and keep a running count of how many fall before each minute. Then the overlap of [a, f) with all windows is before[f] - before[a].',
    'Level 3: build one clean record per order first: its earliest ACCEPTED, earliest FULFILLED, and whether it was ever CANCELED. Then hand the good orders to the level 2 code unchanged.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Does the fulfilment minute count?</strong> Here it does not: ongoing is [accepted, fulfilled). Ask, because it changes every answer by a minute per order.</li>
  <li><strong>Money type?</strong> Integer cents. Never add up floating point dollars.</li>
  <li><strong>What does the upstream really send?</strong> The report had the candidate invent the mock data. Write it down as a small list of events first, agree on it, and make it your first test.</li>
  <li><strong>What about cancelled, duplicated or half-finished orders?</strong> That is level 3. Raise it yourself, early.</li>
</ul>

<h3>Level 1: a sum over orders</h3>
<pre><code>def dasherPay(self, events):
    accepted, total = {}, 0
    for clock, order, status in events:
        minute = int(clock[:2]) * 60 + int(clock[3:])
        if status == "ACCEPTED":
            accepted[order] = minute
        else:
            total += 30 * (minute - accepted[order])
    return total</code></pre>
<p>Most candidates simulate minute by minute with a counter of ongoing
orders, which works. The shortcut is to swap the order of the sum: the pay
is the sum over minutes of 30 times the ongoing count, and the ongoing count
is a sum over orders, so the total is 30 times the sum of every order's
length. The sample with three orders makes it concrete: 20 + 15 + 15 = 50
order-minutes, 1,500 cents.</p>
<p>A sweep that walks the events in time order and multiplies the gap
since the last event by the current count gives the same answer, and is
what you would need if the rate depended on the count in a non-linear way
(for example, the third order pays less than the first). Mention it.</p>

<h3>Level 2: peak minutes pay twice</h3>
<pre><code>before = [0] * 1441               # peak minutes before minute t
peak = [0] * 1440
for start, end in peaks:
    for m in range(minute(start), minute(end)):
        peak[m] = 1
for m in range(1440):
    before[m + 1] = before[m] + peak[m]
for a, f in spans:
    total += 30 * ((f - a) + (before[f] - before[a]))</code></pre>
<p>A doubled minute pays 30 cents twice, so an order earns its level 1 pay
plus 30 cents for each of its minutes inside a window. With only 1,440
minutes in a day, a prefix count over the minutes answers "how many peak
minutes in [a, f)" in O(1). The half-open rule falls out of the indices: an
order ending at 17:00 and a window starting at 17:00 share no minute.</p>
<p>If time were not bounded to one day (epoch seconds, for instance), sort
the window starts and ends and use binary search instead of an array.</p>

<h3>Level 3: clean first, then pay</h3>
<pre><code>first = {}
for clock, order, status in events:
    key, m = (order, status), minute(clock)
    if key not in first or m &lt; first[key]:
        first[key] = m
spans = []
for (order, status), start in first.items():
    if status != "ACCEPTED":
        continue
    end = first.get((order, "FULFILLED"))
    if end is None or end &lt; start or (order, "CANCELED") in first:
        continue
    spans.append((start, end))
return pay(spans, peaks)</code></pre>
<p>The point of this level is where the cleaning lives. Graders look for
one step that turns raw upstream events into a clean list of paid orders,
and pay logic from level 2 that did not have to change. Sorting the events
is not even needed once each order is reduced to its two times.</p>

<h3>Complexity</h3>
<ul>
  <li>Every level: O(E + W * 1440) time for E events and W windows, O(orders) extra space.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Floating point dollars: <code>0.3 * minutes</code> summed over orders drifts.</li>
  <li>Counting the fulfilment minute, or counting a minute where nothing is ongoing.</li>
  <li>Parsing <code>"06:15"</code> as 6.15 or comparing time strings arithmetically.</li>
  <li>Level 2: treating the window end as inside the window.</li>
  <li>Level 3: <code>accepted[order]</code> crashing on a FULFILLED with no ACCEPTED, or a resent ACCEPTED overwriting the earlier one.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>The upstream is slow or down.</strong> Timeouts, retries with backoff, and not paying twice: make the payout idempotent with a key per dasher and day.</li>
  <li><strong>Several dashers in one call.</strong> Group the events by dasher first; the per-dasher logic does not change.</li>
  <li><strong>Pay rules change often.</strong> Put each rule (base rate, peak multiplier, cancellation policy) behind its own small function or class so a new rule is an addition, not an edit.</li>
  <li><strong>Tests.</strong> Name the cases you would write: no events, one order, overlapping orders, an order touching a window edge, a resent event.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./doordash-dasher-pay.tests.json').then((module) => module.default as TestCase[]),
}
