import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './gemini-order-backlog.leetcode.json'
import referenceJavaScript from './gemini-order-backlog.reference.js?raw'
import referencePython from './gemini-order-backlog.reference.py?raw'
import starterJavaScript from './gemini-order-backlog.starter.js?raw'
import starterPython from './gemini-order-backlog.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Gemini runs an order book for one trading pair. The book starts empty and
the limit orders in <code>orders</code> reach it one at a time, first to
last. Each <code>orders[i] = [price, amount, side]</code> offers to trade
<code>amount</code> units at <code>price</code>, buying when
<code>side</code> is <code>0</code> and selling when it is
<code>1</code>.</p>
<p>When an order arrives:</p>
<ul>
  <li>A <strong>buy</strong> looks at the resting sell with the lowest price. If that price is at or below the buy's price, they trade: the smaller of the two remaining amounts is filled and removed from both orders. The buy keeps trading against the next lowest sell while it has amount left and the price still crosses.</li>
  <li>A <strong>sell</strong> works the same way against the resting buy with the highest price, trading while that price is at or above the sell's price.</li>
  <li>A resting order whose amount reaches 0 leaves the book. Whatever is left of the incoming order rests in the book at its own price.</li>
</ul>
<p>Once the last order has been handled, add up the amounts still resting on
both sides of the book. The sum can get big, so return it modulo
<code>10<sup>9</sup> + 7</code>. The price a trade happens at does not
matter.</p>
<p>Write <code>backlogAfter(orders)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>There are between 1 and 10<sup>5</sup> orders.</li>
  <li>Every order is a triple <code>[price, amount, side]</code>.</li>
  <li>Prices and amounts are whole numbers from 1 to 10<sup>9</sup>.</li>
  <li>A side is always <code>0</code> (buy) or <code>1</code> (sell).</li>
</ul>
<p><strong>Follow-up:</strong> hidden cases rest 15,000 orders in the book and
trade amounts of 10<sup>9</sup>. Scanning the whole book for the best price,
or filling one unit at a time, is too slow. Can each step take O(log n)
time?</p>
`

const source = `
<p>LeetCode 1801, Number of Orders in the Backlog, as a Gemini order
book.</p>
<p>Gemini's Engine team sent a matching engine take-home from about 2020 to
2023 (Matching Engine on this site). This is its algorithmic core: the same
two heaps and partial fills, without order ids or trade reports. No report
quotes this exact prompt in an online assessment, so treat it as practice for
that round.</p>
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
  source,
  description,
  functional: true,
  leetcode,
  levels: [],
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
