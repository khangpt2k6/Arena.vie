import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './doordash-delivery-speed.leetcode.json'
import referenceJavaScript from './doordash-delivery-speed.reference.js?raw'
import referencePython from './doordash-delivery-speed.reference.py?raw'
import starterJavaScript from './doordash-delivery-speed.starter.js?raw'
import starterPython from './doordash-delivery-speed.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>You are given a queue of delivery orders, where order <code>i</code> has
<code>orders[i]</code> items, and a number of <code>hours</code>. A dasher
prepares orders at a fixed speed of <code>k</code> items per hour, where
<code>k</code> is a positive integer.</p>
<ul>
  <li>Each hour, the dasher picks one order and works only on it.</li>
  <li>If that order has fewer than <code>k</code> items left, the dasher finishes it and stays idle for the rest of the hour. An order cannot share an hour with another order.</li>
  <li>So an order of <code>x</code> items takes <code>ceil(x / k)</code> whole hours.</li>
</ul>
<p>Implement <code>minProcessingSpeed(orders, hours)</code>. Return the
minimum speed <code>k</code> that finishes every order within
<code>hours</code> hours, or -1 if no speed can.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= orders.length &lt;= 10<sup>5</sup></code></li>
  <li><code>1 &lt;= orders[i] &lt;= 10<sup>9</sup></code></li>
  <li><code>1 &lt;= hours &lt;= 10<sup>9</sup></code></li>
</ul>
<p><strong>Follow-up:</strong> hidden cases have answers near
10<sup>9</sup> as well as small ones. Can you do it in
O(n log(max(orders)))?</p>
`

const source = `
<p>The same task as LeetCode 875, Koko Eating Bananas, with the impossible
case added. A candidate listed a variation of it among DoorDash's
<a href="https://leetcode.com/discuss/post/4979762/" target="_blank" rel="noreferrer">2024 new grad coding round questions</a>.
<a href="https://prachub.com/interview-questions/find-the-minimum-delivery-processing-speed" target="_blank" rel="noreferrer">PracHub</a>
lists a DoorDash Software Engineer onsite question from May 26, 2026 about
the slowest whole-number speed that finishes delivery orders, which cannot
be split, within a deadline of whole hours, or reports that it cannot be
done. The 1point3acres DoorDash bank also has a minimum dasher processing
speed question reported in August 2026. The statement here is reconstructed
from PracHub's one-line overview, since the full text is not public.</p>
<p>Why it is worth an intern's time: two DoorDash intern candidates said
their LeetCode round was a binary search problem, a US intern who got an
offer in
<a href="https://www.glassdoor.com/Interview/DoorDash-Interview-E813073-RVW100235050.htm" target="_blank" rel="noreferrer">September 2025</a>
and a Canada intern in
<a href="https://www.glassdoor.com/Interview/DoorDash-Interview-E813073-RVW91736188.htm" target="_blank" rel="noreferrer">October 2024</a>.
Neither named the problem, so this is the most likely candidate, not a
confirmed match.</p>
`

export const doordashDeliverySpeed: Problem = {
  slug: 'doordash-delivery-speed',
  title: 'Minimum Delivery Speed',
  difficulty: 'Medium',
  budgetMinutes: 30,
  companies: ['doordash'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Binary search', 'Binary search on the answer', 'Arrays'],
  oopFocus: [
    'See that more speed never needs more hours, so the answers form a sorted yes/no line',
    'Bound the search by 1 and the biggest order, and say why the top always fits',
    'Handle the impossible case before searching',
  ],
  summary:
    'The slowest whole-number speed that finishes every delivery order within a deadline of whole hours, or -1: binary search on the answer (LeetCode 875).',
  source,
  description,
  functional: true,
  leetcode,
  levels: [],
  hints: [
    'If fewer hours than orders are given, nothing works: every order takes at least one whole hour.',
    'Fix a speed k. Checking whether k fits is easy: add up ceil(x / k) over the orders and compare with hours.',
    'If speed k fits, every faster speed fits too. So the answers for k = 1, 2, 3, ... read no, no, ..., no, yes, yes, ... and you want the first yes.',
    'The search range is 1 to max(orders). At max(orders) every order takes exactly one hour, which fits whenever hours >= the number of orders.',
    'Binary search for the first yes: if mid fits, the answer is mid or lower; if not, it is above mid.',
    'ceil(x / k) without floating point is (x + k - 1) // k in Python.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Can an hour be shared between two orders?</strong> No. That is what makes it <code>ceil(x / k)</code> per order rather than <code>ceil(total / k)</code>.</li>
  <li><strong>What if it is impossible?</strong> Only when <code>hours</code> is less than the number of orders. Return -1.</li>
  <li><strong>Must k be a whole number?</strong> Yes, a positive integer.</li>
  <li><strong>How big?</strong> Up to 10<sup>9</sup> items per order and 10<sup>5</sup> orders, so the total hours can pass 2<sup>31</sup>. Use 64-bit sums in Java or C++.</li>
</ul>

<h3>Binary search on the answer</h3>
<pre><code>def minProcessingSpeed(self, orders, hours):
    if hours &lt; len(orders):
        return -1
    def fits(k):
        return sum((x + k - 1) // k for x in orders) &lt;= hours
    lo, hi = 1, max(orders)
    while lo &lt; hi:
        mid = (lo + hi) // 2
        if fits(mid):
            hi = mid
        else:
            lo = mid + 1
    return lo</code></pre>
<p>The hours needed never go up when the speed goes up, since each
<code>ceil(x / k)</code> can only shrink. So "does speed k fit?" is false up
to some point and true after it, and binary search finds the first true in
O(log max) checks of O(n) each. The loop keeps the invariant that the
answer is in <code>[lo, hi]</code>: <code>hi</code> always fits, and
everything below <code>lo</code> does not.</p>
<p>Why <code>hi = max(orders)</code> is safe: at that speed every order
takes exactly one hour, n hours in all, and the early return already made
sure <code>hours &gt;= n</code>.</p>

<h3>Complexity</h3>
<ul>
  <li>O(n log M) time, M = max(orders), so about 10<sup>5</sup> * 30 steps. O(1) extra space.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Scanning k upwards from 1. Correct and far too slow when the answer is near 10<sup>9</sup>.</li>
  <li><code>hi = mid - 1</code> after a fit. It can skip the answer; the version above keeps a fitting <code>hi</code>.</li>
  <li><code>ceil(x / k)</code> with float division in Python works here, but integer arithmetic is exact and avoids the question.</li>
  <li>Dividing the total by the hours, <code>ceil(sum / hours)</code>. That ignores the whole-hour rule and can be too small: <code>[4, 9, 2, 7]</code> in 6 hours gives <code>ceil(22 / 6) = 4</code>, but speed 4 needs 7 hours. The answer is 5.</li>
  <li>Forgetting -1, or searching anyway and returning <code>max(orders)</code>.</li>
  <li><code>Math.max(...orders)</code> in JavaScript on 10<sup>5</sup> numbers can overflow the call stack in some engines. A loop is safe.</li>
</ul>

<h3>The same idea elsewhere</h3>
<ul>
  <li>Ship packages within D days (LeetCode 1011), on Arena as Batch Settlements Across Days: the same search, with a greedy check that keeps the order.</li>
  <li>Split array largest sum (LeetCode 410) and minimum days to make m bouquets (LeetCode 1482) are this pattern too.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Several dashers in parallel.</strong> With d dashers, a speed fits if the orders can be packed into d queues of at most <code>hours</code> each. That is much harder (bin packing); ask whether orders can be reassigned freely.</li>
  <li><strong>Speed can be a real number.</strong> Binary search on doubles to a tolerance, or note that the hours only change at speeds <code>x / t</code> for an order x and a whole number of hours t, so the answer is one of those.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./doordash-delivery-speed.tests.json').then((module) => module.default as TestCase[]),
}
