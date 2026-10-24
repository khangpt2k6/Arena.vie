import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './amazon-flash-sale.leetcode.json'
import referenceJavaScript from './amazon-flash-sale.reference.js?raw'
import referencePython from './amazon-flash-sale.reference.py?raw'
import starterJavaScript from './amazon-flash-sale.starter.js?raw'
import starterPython from './amazon-flash-sale.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>A flash sale sells one product from several suppliers. The price of a
unit is the stock its supplier holds at the moment of the sale, so every
sale from a supplier makes its next unit one cheaper. Each level adds one
method to <code>class Solution</code> in Python, or one function in
JavaScript.</p>
<p>Level 1 is the question as an Amazon intern candidate reported it, with
limits that a heap handles. Level 2 is the same sale with a billion orders,
which is where the real test cases of this kind usually go. It is LeetCode
1648 without the modulo.</p>
`

const source = `
<p>An Amazon SDE intern candidate posted this as
<a href="https://leetcode.com/discuss/post/7669794/amazon-intern-oa-q1-by-oavo-zqf2/" target="_blank" rel="noreferrer">question 1 of their online assessment</a>
on LeetCode Discuss in March 2026: suppliers with limited stock, revenue per
unit equal to the supplier's current stock, a number of orders to fill, and
the example <code>supplierStock = [3, 5]</code>, <code>orders = 6</code>
with answer 19. The post gives the statement and the example but no
constraints and no location.</p>
<p>The limits are this version's choice. Level 1 keeps orders small enough
for a heap. Level 2 is not from the report: it raises orders to
10<sup>9</sup>, as LeetCode 1648 (Sell Diminishing-Valued Colored Balls)
does, so that only the price band solution fits in time. The stock is capped
at 10<sup>6</sup> so the answer stays below 2<sup>53</sup> and no modulo is
needed.</p>
`

export const amazonFlashSale: Problem = {
  slug: 'amazon-flash-sale',
  title: 'Flash Sale Revenue',
  difficulty: 'Medium',
  budgetMinutes: 35,
  companies: ['amazon'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Greedy', 'Heap', 'Sorting', 'Math'],
  oopFocus: [
    'Argue why the largest stock is always the right unit to sell',
    'Use a heap when the number of sales is small',
    'Sell a whole price band at once with an arithmetic series when it is not',
  ],
  summary:
    'Sell units whose price is the supplier’s remaining stock, maximizing revenue: a heap for small orders, price bands and arithmetic series for a billion.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'Greedy sale',
      goal: 'Always sell the most expensive unit on offer',
      description: 'The OA question: the most revenue from a given number of orders.',
      statement: `
<p><code>supplierStock[i]</code> is the number of units supplier
<code>i</code> holds. You have to fill exactly <code>orders</code> orders,
one unit each. The sale follows these rules:</p>
<ul>
  <li>Each order is one unit from one supplier of your choice.</li>
  <li>The revenue for that unit is the supplier's stock just before the sale. A supplier holding 5 sells at 5, then at 4, and so on.</li>
  <li>A supplier with no stock left cannot sell.</li>
</ul>
<p>Return the largest total revenue you can make.</p>
<p>Write <code>maxRevenue(supplierStock, orders)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= supplierStock.length &lt;= 10<sup>5</sup></code></li>
  <li><code>1 &lt;= supplierStock[i] &lt;= 10<sup>5</sup></code></li>
  <li><code>1 &lt;= orders &lt;= min(10<sup>5</sup>, sum(supplierStock))</code></li>
</ul>
<p><strong>Follow-up:</strong> scanning every supplier for the largest stock
before each sale is O(orders &times; n), 2 &times; 10<sup>8</sup> steps on
the hidden cases. Can you make each sale O(log n)?</p>
`,
    },
    {
      level: 2,
      minutes: 20,
      title: 'A billion orders',
      goal: 'Sell a price band at a time',
      description: 'The same sale with up to 10^9 orders: one unit at a time is too slow.',
      statement: `
<p>Same rules as level 1, at Prime Day scale. There can be a billion
orders, so any solution that does work per unit sold runs out of time.</p>
<p>Write <code>maxRevenueAtScale(supplierStock, orders)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= supplierStock.length &lt;= 10<sup>5</sup></code></li>
  <li><code>1 &lt;= supplierStock[i] &lt;= 10<sup>6</sup></code></li>
  <li><code>1 &lt;= orders &lt;= min(10<sup>9</sup>, sum(supplierStock))</code></li>
  <li>The answer is below 2<sup>53</sup>, so a JavaScript number holds it exactly. The value of a band you end up not selling in full can be larger.</li>
</ul>
<p><strong>Follow-up:</strong> aim for O(n log n), independent of
<code>orders</code>.</p>
`,
    },
  ],
  hints: [
    'Level 1: the unit with the highest price right now is the one from the supplier with the most stock. Selling it first never costs you anything later, because it only lowers that one supplier.',
    'Keep the stocks in a max heap. Pop the top, add it to the revenue, push it back one lower. In Python, heapq is a min heap: store negated stocks.',
    'Level 2: sort the stocks high to low. The first k suppliers can be brought down together to the level of supplier k + 1, and every unit sold on the way is worth more than anything else on offer.',
    'Bringing k suppliers from level top down to level below sells k * (top - below) units, worth k * (top + (below + 1)) * (top - below) / 2.',
    'When the orders run out inside a band, sell floor(orders / k) full rows of k units, then orders % k more units at the next price down.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Is the price the stock before or after the sale?</strong> Before. A supplier holding 1 sells its last unit at 1.</li>
  <li><strong>Can there be more orders than units?</strong> Not here: <code>orders &lt;= sum(supplierStock)</code>. Ask in the real OA, the statement usually says.</li>
  <li><strong>Does the answer need a modulo?</strong> LeetCode 1648 takes it mod 10<sup>9</sup> + 7. These limits keep it below 2<sup>53</sup>, so no.</li>
  <li><strong>How big is <code>orders</code>?</strong> That one number picks the algorithm: per unit at level 1, per price band at level 2.</li>
</ul>

<h3>Why the greedy is right</h3>
<p>The order of the sales does not matter, only how many units each
supplier sells. A supplier holding 5 that sells 3 units earns 5 + 4 + 3,
whenever those sales happen. So write down every supplier's price list
(5, 4, 3, 2, 1 for that one) and pick <code>orders</code> prices in total,
each supplier's from the top of its own list. The best you can do is the
<code>orders</code> largest prices overall, and because every list is
already sorted high to low, taking the largest current price again and
again picks exactly those.</p>

<h3>Level 1: a max heap</h3>
<pre><code>def maxRevenue(self, supplierStock, orders):
    heap = [-s for s in supplierStock]
    heapq.heapify(heap)
    revenue = 0
    for _ in range(orders):
        top = -heap[0]
        revenue += top
        heapq.heapreplace(heap, -(top - 1))
    return revenue</code></pre>
<p>O(n + orders log n). A supplier at 0 stays in the heap, which is fine:
it is never on top while any stock is left, and there is always stock left
for every order.</p>

<h3>Level 2: whole price bands</h3>
<pre><code>def maxRevenueAtScale(self, supplierStock, orders):
    stock = sorted(supplierStock, reverse=True) + [0]
    revenue = 0
    for i in range(len(stock) - 1):
        width, top, below = i + 1, stock[i], stock[i + 1]
        if top == below:
            continue
        units = width * (top - below)
        if units &lt;= orders:
            revenue += units * (top + below + 1) // 2
            orders -= units
        else:
            rows, extra = divmod(orders, width)
            low = top - rows
            revenue += width * rows * (top + low + 1) // 2
            revenue += extra * low
            orders = 0
        if orders == 0:
            break
    return revenue</code></pre>
<p>The heap at level 1 always sells from the tallest supplier, which means
the tallest suppliers come down together, as a block. After sorting, the
first <code>width</code> suppliers are that block. Lowering it from
<code>top</code> to <code>below</code> sells one row of
<code>width</code> units at each price from <code>top</code> down to
<code>below + 1</code>: an arithmetic series. If the orders run out first,
sell as many full rows as fit, then the remainder at the next price.</p>
<p>The other standard solution binary searches the final price level
<code>T</code>: the largest <code>T</code> with
<code>sum(max(0, s - T)) &gt;= orders</code>. Then everything above
<code>T</code> sells and the leftover orders sell at <code>T</code>. Same
complexity, a little more room for off by one mistakes.</p>
<p>On <code>[7, 7, 7, 3]</code> with 8 orders: the block of three sells at
7 and at 6 (6 units, 39), which would take it down to 5, still above 3. Two
orders are left, fewer than a full row of three, so two units sell at 5.
Total 49.</p>

<h3>Complexity</h3>
<ul>
  <li>Level 1: O(n + orders log n) time, O(n) space.</li>
  <li>Level 2: O(n log n) time for the sort, O(n) space. The loop itself is O(n), whatever <code>orders</code> is.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Selling the whole of the biggest supplier before touching the next one. On <code>[4, 6]</code> with 5 orders that gives 6 + 5 + 4 + 3 + 2 = 20, not 22.</li>
  <li>Python's <code>heapq</code> is a min heap. Forgetting to negate sells the cheapest unit every time.</li>
  <li>The per unit loop at level 2. A billion iterations is minutes, not seconds.</li>
  <li>Forgetting the sentinel 0 after the last supplier, so the last band never gets sold.</li>
  <li>In JavaScript, pricing a whole band before checking that the orders cover it. A band of 10<sup>5</sup> suppliers dropping from 10<sup>6</sup> to 0 is worth about 5 &times; 10<sup>16</sup>, past 2<sup>53</sup>, so the number is already wrong when you compare it. Check <code>units &lt;= orders</code> first.</li>
  <li>Integer division in the series: <code>units * (top + below + 1)</code> is always even, so divide after multiplying, not before.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Return the answer modulo 10<sup>9</sup> + 7.</strong> Reduce after each band. In JavaScript, use BigInt for the products.</li>
  <li><strong>The stock left at each supplier afterwards.</strong> Everything above the final level is cut to it, and <code>extra</code> suppliers sit one lower.</li>
  <li><strong>Minimize cost instead.</strong> Always sell the cheapest unit, a min heap, which is the same idea upside down.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./amazon-flash-sale.tests.json').then((module) => module.default as TestCase[]),
}
