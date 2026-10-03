import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './gemini-batch-settlements.leetcode.json'
import referenceJavaScript from './gemini-batch-settlements.reference.js?raw'
import referencePython from './gemini-batch-settlements.reference.py?raw'
import starterJavaScript from './gemini-batch-settlements.starter.js?raw'
import starterPython from './gemini-batch-settlements.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Part of the Gemini online assessment set. Spread a queue of settlements
over a fixed number of days so the busiest day is as light as possible, in
LeetCode's format. It is LeetCode 410, Split Array Largest Sum, and the prompt
reported from an April 2024 Gemini CoderPad round.</p>
`

export const geminiBatchSettlements: Problem = {
  slug: 'gemini-batch-settlements',
  title: 'Batch Settlements Across Days',
  difficulty: 'Hard',
  budgetMinutes: 45,
  companies: ['gemini'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Binary search', 'Greedy', 'Dynamic programming', 'Arrays'],
  oopFocus: [
    'Binary search over the answer when checking a candidate is easier than finding it',
    'Prove the check is monotonic before you search',
    'Pick the search bounds from the problem, not from 0 and infinity',
  ],
  summary:
    'Split a queue of settlement amounts into d contiguous daily batches and minimise the largest daily total.',
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      title: 'Minimise the busiest day',
      goal: 'Split the queue into d contiguous batches with the smallest possible maximum',
      description: 'Spread a queue of settlements over d days, minimising the largest daily total.',
      statement: `
<p>A queue of pending settlements has to clear over the next
<code>days</code> days. <code>amounts[i]</code> is the size of the
<code>i</code>-th settlement, and the queue has to clear in order: each day
settles the next contiguous block of the queue, and every day settles at least
one item.</p>
<p>The load of a day is the sum of the amounts it settles. Choose where each
day's block ends so that the largest daily load is as small as possible, and
return that load.</p>
<p>Write <code>minPeakDay(amounts, days)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= amounts.length &lt;= 10<sup>4</sup></code></li>
  <li><code>0 &lt;= amounts[i] &lt;= 10<sup>6</sup></code></li>
  <li><code>1 &lt;= days &lt;= amounts.length</code></li>
</ul>
<p><strong>Follow-up:</strong> the dynamic program over (items settled, days
used) is O(n<sup>2</sup> x days), far too slow for 10,000 items over 5,000
days. Checking whether a given daily cap is enough takes one pass. Can you
search for the smallest cap that is?</p>
<p><strong>Where this comes from</strong></p>
<p>Reported: an April 2024 Gemini CoderPad round gave
<code>arr = {8, 9, 10}</code> and <code>d = 2</code>, with the answer 17.
That is Example 1. The same problem also sits on prep-site lists (TechPrep,
Dataford) as LeetCode 410.</p>
`,
    },
  ],
  hints: [
    'Turn the question around: given a cap on each day\'s load, can the queue clear in at most days days? That check is a single greedy pass.',
    'Greedy check: keep adding items to today while they fit under the cap, and start a new day when the next item would not fit. Count the days.',
    'If a cap works, every larger cap works too. So the answer is the smallest working cap, which binary search finds.',
    'Search between max(amounts), below which the biggest item never fits, and sum(amounts), which always fits in one day.',
    'Using fewer days than allowed is fine: splitting a day into two never raises the largest load, so the extra days can always be filled.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Can the order change?</strong> No. Each day takes a contiguous block. Reordering makes it a much harder bin packing problem.</li>
  <li><strong>Must every day settle something?</strong> Yes, and <code>days &lt;= amounts.length</code> makes that possible.</li>
  <li><strong>Zero amounts?</strong> Allowed. They do not change any load.</li>
</ul>

<h3>Approach 1: dynamic programming</h3>
<p><code>best[j][i]</code> is the smallest possible peak when the first
<code>i</code> items are settled in <code>j</code> days. It tries every place
the last day can start:
<code>best[j][i] = min over t of max(best[j-1][t], sum(t..i-1))</code>. With
prefix sums that is O(n<sup>2</sup> x days) time. Correct, and a good answer
to say first, but on 10,000 items and 5,000 days it is about
5 x 10<sup>11</sup> steps.</p>

<h3>Approach 2: binary search on the cap</h3>
<pre><code>def days_needed(cap):
    used, today = 1, 0
    for amount in amounts:
        if today + amount &gt; cap:
            used += 1
            today = 0
        today += amount
    return used

low, high = max(amounts), sum(amounts)
while low &lt; high:
    mid = (low + high) // 2
    if days_needed(mid) &lt;= days:
        high = mid
    else:
        low = mid + 1
return low</code></pre>
<p>Two facts make it correct. The greedy pass uses the fewest days possible for
a cap, since closing a day early never helps. And <code>days_needed</code>
only goes down as the cap goes up, so the caps that work form a range
<code>[answer, sum]</code>, and the search finds its left end. A cap that needs
fewer than <code>days</code> days is still fine, because splitting any day of
two or more items keeps every load at or under the cap.</p>
<p>Trace Example 1: amounts <code>[8, 9, 10]</code>, two days. The search runs
over <code>[10, 27]</code>. A cap of 16 needs three days (8, then 9, then 10).
A cap of 17 needs two (8 + 9, then 10). So the answer is 17.</p>

<h3>Complexity</h3>
<ul>
  <li>Binary search: O(n log S) time for S = sum(amounts), about 10,000 x 34 steps here. O(1) extra space.</li>
  <li>Dynamic programming: O(n<sup>2</sup> x days) time, O(n x days) space, or O(n) with rolling rows.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Starting the search at 0 or 1. With a cap below the largest item, the greedy loop opens a new day for that item and still overflows, so it reports a wrong count. Start at <code>max(amounts)</code>.</li>
  <li>Requiring <code>days_needed(cap) == days</code> instead of <code>&lt;=</code>. A cap that clears early is still valid.</li>
  <li>An off by one in the search loop. With <code>high = mid</code> and <code>low = mid + 1</code> the loop ends with <code>low == high</code> on the answer.</li>
  <li>Trying every split point recursively. That is exponential and fails well before the hidden cases.</li>
</ul>

<h3>Follow-ups</h3>
<ul>
  <li><strong>Return the plan, not just the peak.</strong> Run the greedy pass once more at the answer to get the day boundaries, then split days if it used fewer than <code>days</code>.</li>
  <li><strong>Unit capacity per day.</strong> If each day can settle at most <code>c</code> items as well, add that to the greedy check. The search stays the same.</li>
  <li><strong>The same idea elsewhere.</strong> Shipping packages within D days (LeetCode 1011) and Koko eating bananas (LeetCode 875) are this pattern: binary search over an answer with a monotonic greedy check.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./gemini-batch-settlements.tests.json').then((module) => module.default as TestCase[]),
}
