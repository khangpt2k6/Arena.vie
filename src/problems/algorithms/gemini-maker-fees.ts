import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './gemini-maker-fees.leetcode.json'
import referenceJavaScript from './gemini-maker-fees.reference.js?raw'
import referencePython from './gemini-maker-fees.reference.py?raw'
import starterJavaScript from './gemini-maker-fees.starter.js?raw'
import starterPython from './gemini-maker-fees.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Part of the Gemini online assessment set. Find the most a trader can make
from a price series when every round trip pays a fee, in LeetCode's format. It
is LeetCode 714, Best Time to Buy and Sell Stock with Transaction Fee: a two
state dynamic program that fits in two variables.</p>
`

export const geminiMakerFees: Problem = {
  slug: 'gemini-maker-fees',
  title: 'Trading With Maker Fees',
  difficulty: 'Medium',
  budgetMinutes: 35,
  companies: ['gemini'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Dynamic programming', 'Greedy', 'Arrays', 'State machine'],
  oopFocus: [
    'Name the states first (holding or flat), then write one transition per state',
    'Shrink a table to the two values the next day actually reads',
    'See why the greedy "take every rise" answer breaks once a fee exists',
  ],
  summary:
    'Given daily prices and a fee per round trip, return the most profit from any number of buy then sell trips, holding at most one unit at a time.',
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      title: 'Most profit after fees',
      goal: 'Choose round trips so profit after one fee per trip is as large as possible',
      description: 'Maximise trading profit when each round trip pays a fee.',
      statement: `
<p>You trade one asset whose price on day <code>i</code> is
<code>prices[i]</code>. You start with no position and can hold at most one
unit at a time, so you must sell before you buy again. Each day you may buy
one unit, sell the unit you hold, or do nothing.</p>
<p>Every round trip, one buy followed by one sell, pays the exchange a fee of
<code>fee</code>. The profit of a trip bought at <code>a</code> and sold at
<code>b</code> is <code>b - a - fee</code>, and you may make as many trips as
you like.</p>
<p>Return the largest total profit you can end with. Doing nothing at all
earns <code>0</code>, so the answer is never negative.</p>
<p>Write <code>maxProfit(prices, fee)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= prices.length &lt;= 5 * 10<sup>4</sup></code></li>
  <li><code>1 &lt;= prices[i] &lt; 5 * 10<sup>4</sup></code></li>
  <li><code>0 &lt;= fee &lt; 5 * 10<sup>4</sup></code></li>
</ul>
<p><strong>Follow-up:</strong> trying every buy day against every later sell
day is O(n<sup>2</sup>) before you even combine trips, and hidden cases have
30,000 days. Can you do it in one pass with O(1) extra space?</p>
<p><strong>Where this comes from</strong></p>
<p>The Best Time to Buy and Sell Stock family shows up on prep-site lists
(TechPrep, Dataford) for Gemini, and the fee variant fits an exchange. No
round report quotes this exact prompt, so treat it as likely practice rather
than a known question.</p>
`,
    },
  ],
  hints: [
    'At the end of each day you are in one of two states: flat (holding nothing) or holding one unit. Track the best cash you can have in each.',
    'flat today is the better of staying flat, or selling the unit you held: holding + price - fee.',
    'holding today is the better of keeping the unit, or buying one with your flat cash: flat - price.',
    'Start with flat = 0 and holding = -prices[0], and the answer is flat after the last day.',
    'Taking every upward move, as you would with no fee, pays the fee on every small rise. One long trip across several rises pays it once.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>When is the fee paid?</strong> Once per round trip. Charging it on the buy or on the sell gives the same answer; just do not charge it on both.</li>
  <li><strong>Can I hold more than one unit?</strong> No, and you cannot sell short.</li>
  <li><strong>Can I sell and buy on the same day?</strong> It never helps. It pays a fee for no change in position.</li>
</ul>

<h3>Why the no-fee greedy breaks</h3>
<p>Without a fee, the best answer takes every rise from one day to the next.
With a fee of 2 and prices <code>[1, 3, 5]</code>, that is two trips,
(3 - 1 - 2) + (5 - 3 - 2) = 0, while one trip from 1 to 5 makes
5 - 1 - 2 = 2. Joining trips saves fees, so the choice of where to split is
the real problem.</p>

<h3>Approach: two states</h3>
<pre><code>def maxProfit(self, prices, fee):
    flat, holding = 0, -prices[0]
    for price in prices[1:]:
        flat = max(flat, holding + price - fee)
        holding = max(holding, flat - price)
    return flat</code></pre>
<p>This is the table <code>dp[i][0 or 1]</code> with only the last row kept.
Using the new <code>flat</code> when updating <code>holding</code> on the same
day is safe: it would only mean selling and buying back the same day, which
never beats keeping the unit.</p>

<h3>Complexity</h3>
<ul>
  <li>Time O(n), space O(1).</li>
  <li>A full table is O(n) space and the same time, and it is a fine first version to say out loud.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Taking every rise, which pays the fee again and again.</li>
  <li>Charging the fee on both the buy and the sell.</li>
  <li>Starting <code>holding</code> at 0, which pretends the first unit was free.</li>
  <li>Returning <code>holding</code>, or <code>max(flat, holding)</code>. Ending with a unit still held is never better than having sold it or never bought it.</li>
  <li>Trying every split recursively. It is exponential and fails long before 30,000 days.</li>
</ul>

<h3>Follow-ups</h3>
<ul>
  <li><strong>A cooldown day after each sell.</strong> Add a third state, or read <code>flat</code> from two days back (LeetCode 309).</li>
  <li><strong>At most k trips.</strong> Keep a flat and a holding value per trip count (LeetCode 188).</li>
  <li><strong>Percentage fees.</strong> A fee of a fraction of the trade value. The states are the same; the sell transition becomes <code>holding + price * (1 - rate)</code>.</li>
  <li><strong>Return the trades.</strong> Store which choice won each day and walk back from the end.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./gemini-maker-fees.tests.json').then((module) => module.default as TestCase[]),
}
