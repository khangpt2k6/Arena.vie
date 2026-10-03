import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './gemini-order-backlog.leetcode.json'
import referenceJavaScript from './gemini-order-backlog.reference.js?raw'
import referencePython from './gemini-order-backlog.reference.py?raw'
import starterJavaScript from './gemini-order-backlog.starter.js?raw'
import starterPython from './gemini-order-backlog.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Part of the Gemini online assessment set. Run limit orders through a one
pair order book and report what is left resting, in LeetCode's format. It is
LeetCode 1801, Number of Orders in the Backlog: two heaps, one per side of the
book, and the care is in partial fills.</p>
`

export const geminiOrderBacklog: Problem = {
  slug: 'gemini-order-backlog',
  title: 'Order Book Backlog',
  difficulty: 'Medium',
  budgetMinutes: 40,
  companies: ['gemini'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Heap', 'Priority queue', 'Simulation', 'Matching engine'],
  oopFocus: [
    'Keep each side of the book in a heap so the best price is always on top',
    'Fill partially, in a loop, until prices stop crossing or the order is used up',
    'Know when to take a modulus and when the language already makes it safe',
  ],
  summary:
    'Match incoming buy and sell limit orders against a resting order book, with partial fills, and return the total amount left resting modulo 10^9 + 7.',
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      title: 'Match the orders',
      goal: 'Match each order against the best price on the other side, then rest what is left',
      description: 'Run limit orders through an order book and total what is left resting.',
      statement: `
<p>An exchange runs an order book for one trading pair. Orders arrive in the
order given. <code>orders[i] = [price, amount, side]</code> is a limit order
for <code>amount</code> units at <code>price</code>, where
<code>side</code> is <code>0</code> for a buy and <code>1</code> for a sell.
The book starts empty.</p>
<p>When a buy arrives, it looks at the resting sell with the lowest price. If
that price is at or below the buy's price, the two trade: the smaller of the
two remaining amounts is filled, and that much is removed from both orders. A
resting order whose amount reaches 0 leaves the book. The buy keeps trading
against the next lowest sell for as long as it has amount left and that sell's
price is still at or below its own. Whatever is left of the buy then rests in
the book at its own price.</p>
<p>A sell works the same way against the resting buy with the highest price,
trading while that price is at or above the sell's price.</p>
<p>The price a trade happens at does not matter here. Return the total amount
of all orders resting in the book after the last order, modulo
<code>10<sup>9</sup> + 7</code>.</p>
<p>Write <code>backlogAfter(orders)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= orders.length &lt;= 10<sup>5</sup></code></li>
  <li><code>orders[i].length == 3</code></li>
  <li><code>1 &lt;= price, amount &lt;= 10<sup>9</sup></code></li>
  <li><code>side</code> is <code>0</code> or <code>1</code>.</li>
</ul>
<p><strong>Follow-up:</strong> hidden cases rest 15,000 orders in the book
and trade amounts of 10<sup>9</sup>. Scanning the whole book for the best
price, or filling one unit at a time, is too slow. Can each step take O(log n)
time?</p>
<p><strong>Where this comes from</strong></p>
<p>Reported: Gemini's Engine team sent a matching engine take-home from about
2020 to 2023 (Matching Engine on this site). This is the algorithmic core of
it in LeetCode 1801's shape: the same two heaps and partial fills, without
order ids or trade reports. No report quotes this exact prompt in an online
assessment, so treat it as practice for that round.</p>
`,
    },
  ],
  hints: [
    'You always need the cheapest resting sell and the most expensive resting buy. A min heap of sells and a max heap of buys give you each in O(1) and update in O(log n).',
    'Python has only a min heap. Store buys as (-price, amount), and remember to negate again when you compare prices.',
    'Fill in a loop: take min(remaining, top amount), subtract it from both, pop the top if it reached 0, and stop when the order is used up or the top no longer crosses.',
    'JavaScript has no built-in heap in this judge. A small binary heap with push and pop is about 30 lines. Write it once and keep it for other problems.',
    'Sum every resting amount at the end and take the modulus once. Python integers never overflow, and in JavaScript 10^5 orders of 10^9 stay below 2^53.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Does a trade need a strictly better price?</strong> No. A buy at 10 trades with a sell at 10.</li>
  <li><strong>Which resting order goes first?</strong> The best price on the other side: the lowest sell for a buy, the highest buy for a sell. Ties between equal prices do not change the answer here, so any order among them is fine.</li>
  <li><strong>Can one order trade with several resting orders?</strong> Yes. That is the loop, and it is the part people get wrong.</li>
  <li><strong>What is returned?</strong> The total resting amount, not the number of resting orders, modulo 10<sup>9</sup> + 7.</li>
</ul>

<h3>Approach: one heap per side</h3>
<pre><code>bids, asks = [], []           # bids hold [-price, amount], asks hold [price, amount]
for price, amount, side in orders:
    if side == 0:                                   # buy
        while amount and asks and asks[0][0] &lt;= price:
            filled = min(amount, asks[0][1])
            amount -= filled
            asks[0][1] -= filled
            if asks[0][1] == 0:
                heappop(asks)
        if amount:
            heappush(bids, [-price, amount])
    else:                                           # sell, mirrored
        while amount and bids and -bids[0][0] &gt;= price:
            ...
return (sum of every resting amount) % (10**9 + 7)</code></pre>
<p>Editing the top entry's amount in place is safe: it only goes down, and the
heap is ordered by price first.</p>

<h3>Complexity</h3>
<ul>
  <li>Time O(n log n). Every order is pushed at most once and popped at most once. A loop step that does not pop ends the loop, so there are at most n of those too.</li>
  <li>Space O(n) for the two heaps.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Matching one resting order and stopping. A large buy can sweep several sells.</li>
  <li>Filling one unit per loop step. With amounts of 10<sup>9</sup> that is a billion steps for one trade.</li>
  <li>Forgetting the minus sign when reading a price from a negated max heap, which flips the crossing test.</li>
  <li>Scanning a list for the best price on every order, which is O(n<sup>2</sup>) once the book is deep.</li>
  <li>Returning the number of resting orders instead of their total amount.</li>
  <li>In Java or C++, summing into a 32 bit integer. The modulus exists because the total can reach 10<sup>14</sup>.</li>
</ul>

<h3>Follow-ups</h3>
<ul>
  <li><strong>Price time priority.</strong> Real books fill equal prices oldest first. Add an arrival counter as the second heap key, or keep a FIFO queue per price level in a sorted map.</li>
  <li><strong>Cancels.</strong> A heap cannot remove from the middle. Mark cancelled order ids and skip them when they reach the top (lazy deletion), or switch to a sorted map of price levels.</li>
  <li><strong>Report the fills.</strong> Return each trade as (buy id, sell id, price, amount), with the trade at the resting order's price, which is the usual rule.</li>
  <li><strong>Market orders.</strong> An order with no limit trades until it is filled or the other side is empty, and never rests.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./gemini-order-backlog.tests.json').then((module) => module.default as TestCase[]),
}
