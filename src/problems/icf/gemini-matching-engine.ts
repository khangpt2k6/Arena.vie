import type { Problem, TestCase } from '../types'
import referencePython from './gemini-matching-engine.reference.py?raw'
import runnerPython from './gemini-matching-engine.runner.py?raw'
import starterPython from './gemini-matching-engine.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Implement the matching engine of a crypto exchange in one class,
<code>MatchingEngine</code>. Orders arrive one line at a time. The engine
matches each order against the orders already <strong>resting</strong> in the
book and reports every trade.</p>

<p>Implement the following class:</p>

<pre><code>class MatchingEngine:
    def __init__(self)
    def process(self, line: str) -&gt; list[str]
    def remaining(self) -&gt; list[str]</code></pre>

<p>How you split the work into classes is up to you.</p>

<p class="note">Level 1 is the core. Level 2 is a stretch level.</p>

<h3>Order lines</h3>
<p>An order line has five fields:</p>
<pre><code>OrderID Side Instrument Quantity Price</code></pre>
<ul>
  <li>Fields are separated by one or more spaces or tabs.</li>
  <li><code>OrderID</code> is a unique token of letters and digits.</li>
  <li><code>Side</code> is <code>BUY</code> or <code>SELL</code>.</li>
  <li><code>Instrument</code> is a token such as <code>BTCUSD</code>.</li>
  <li><code>Quantity</code> and <code>Price</code> are positive integers up to 10^9.</li>
</ul>

<h3>How the tests run</h3>
<ul>
  <li>The runner creates one <code>MatchingEngine</code> and calls <code>process(line)</code> for every non-blank input line, in order.</li>
  <li>It prints each string <code>process</code> returns, one per line.</li>
  <li>An input line that is exactly <code>BOOK</code> is not passed to <code>process</code>. The runner prints <code>BOOK</code>, then each string <code>remaining()</code> returns. Every test ends with one.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li>Inputs are well formed. Order ids are never reused.</li>
  <li>The largest test feeds 20,000 orders, and thousands of them rest in the book at once.</li>
</ul>
`

const source = `
<p>This was the take-home Gemini's Engine team sent from about 2020 to 2023.
Level 1 is the original prompt.</p>
<p>LeetCode 1801, Number of Orders in the Backlog, is the algorithmic core
of level 1: the same two heaps and partial fills, without order ids or
trade reports. Prep lists for Gemini's online assessment carry it, but no
report quotes it as an OA question.</p>
`

export const geminiMatchingEngine: Problem = {
  slug: 'gemini-matching-engine',
  title: 'Order Matching Engine',
  difficulty: 'Hard',
  companies: ['gemini'],
  budgetMinutes: 45,
  category: 'icf',
  group: 'simulation',
  topics: ['Simulation', 'Order book', 'Priority queue', 'Finance'],
  oopFocus: [
    'Model an order, a book side and a book instead of one dict of lists',
    'Keep two orders of the same data: price priority to match, arrival order to print',
    'Turn execution options into objects rather than branches in the match loop',
  ],
  summary:
    "Gemini's engine take-home: a price-time priority order book for many instruments, then the exchange's IOC, FOK and maker-or-cancel options plus cancels.",
  description,
  source,
  levels: [
    {
      level: 1,
      minutes: 45,
      title: 'Limit orders',
      goal: 'Match with price-time priority',
      description: 'Match orders, trade at the resting price, print the book.',
      statement: `
<h3>Objective</h3>
<p>Match limit orders with price-time priority and report what is left in the
book.</p>

<h3>MatchingEngine.process(line)</h3>
<p>Take one order line, match it, and return the trades it caused, in the order
they happened. If nothing trades, return <code>[]</code>.</p>
<p>Requirements:</p>
<ul>
  <li>Each instrument has its own book. Orders never match across instruments.</li>
  <li>Resting orders rank by price first: the highest <code>BUY</code> price and the lowest <code>SELL</code> price are best. Between equal prices, the order that arrived first is first.</li>
  <li>An incoming order matches the best resting order on the other side of its instrument while the prices cross. An incoming <code>BUY</code> needs a price greater than or equal to the best <code>SELL</code> price. An incoming <code>SELL</code> needs a price less than or equal to the best <code>BUY</code> price.</li>
  <li>Each match fills the smaller of the two open quantities and returns one string: <code>"TRADE Instrument IncomingOrderID RestingOrderID Quantity Price"</code>.</li>
  <li>The trade price is always the resting order's price.</li>
  <li>A partly filled resting order keeps its place in the queue with the smaller quantity.</li>
  <li>Whatever is left of the incoming order rests in the book at its own price.</li>
</ul>

<h3>MatchingEngine.remaining()</h3>
<p>Return every resting order as
<code>"OrderID Side Instrument RemainingQty Price"</code>.</p>
<p>Requirements:</p>
<ul>
  <li>Books come in the order each instrument first appeared in an order line, even when that order no longer rests.</li>
  <li>Within a book, every <code>SELL</code> order comes first, then every <code>BUY</code> order.</li>
  <li>Within a side, orders come in arrival order. Not price order.</li>
  <li>Fully filled orders are gone. An empty book returns <code>[]</code>.</li>
</ul>

<h3>Important</h3>
<p>The book is ranked by price for matching but printed in arrival order,
sells before buys.</p>
<p>The 20,000 order test is too large to scan every resting order to find the
best one.</p>

<h3>Example</h3>
<pre><code>12345 BUY BTCUSD 5 10000       (rests)
zod42 SELL BTCUSD 2 10001      (rests)
13471 BUY BTCUSD 6 9971        (rests)
11431 BUY ETHUSD 9 175         (rests)
abe14 SELL BTCUSD 7 9800       TRADE BTCUSD abe14 12345 5 10000
                               TRADE BTCUSD abe14 13471 2 9971
plu401 SELL ETHUSD 5 170       TRADE ETHUSD plu401 11431 5 175
45691 BUY ETHUSD 3 180         (rests)
BOOK                           BOOK
                               zod42 SELL BTCUSD 2 10001
                               13471 BUY BTCUSD 4 9971
                               11431 BUY ETHUSD 4 175
                               45691 BUY ETHUSD 3 180</code></pre>
<p><code>abe14</code> sells 7 at 9800. The best bid is 10000, so it fills 5
there, then 2 at the next bid, 9971.</p>
`,
    },
    {
      level: 2,
      minutes: 30,
      stretch: true,
      title: 'Execution options and cancels',
      goal: 'IOC, FOK, maker-or-cancel and CANCEL',
      description: "The order options Gemini's own API supports, plus cancelling a resting order.",
      statement: `
<h3>Objective</h3>
<p>Support the execution options of Gemini's order API, and cancels. There
are no new methods: <code>process</code> accepts two new kinds of line. All
level 1 rules still apply.</p>

<h3>Execution options</h3>
<p>Gemini has no market orders. Every order carries a limit price, plus an
optional execution option. An order line may now have a sixth field:</p>
<ul>
  <li><code>IOC</code> (immediate or cancel): match what you can, then drop the rest. It never rests.</li>
  <li><code>FOK</code> (fill or kill): if the whole quantity can fill right now at prices within the limit, fill it. Otherwise do nothing at all and return no trades.</li>
  <li><code>MOC</code> (maker or cancel, also called post only): if it would match any resting order, drop it and return no trades. Otherwise it rests like a plain limit order.</li>
  <li>No sixth field means a plain limit order, exactly as in level 1.</li>
</ul>

<h3>Cancels</h3>
<p>A new line type:</p>
<pre><code>CANCEL OrderID</code></pre>
<ul>
  <li>Remove that order from the book and return <code>[]</code>.</li>
  <li>If the order is unknown, already filled or already cancelled, change nothing and return <code>[]</code>.</li>
  <li>An order that never rested (an <code>IOC</code> remainder, a killed <code>FOK</code>, a dropped <code>MOC</code>) counts as unknown.</li>
</ul>

<h3>remaining()</h3>
<ul>
  <li>Dropped, killed and cancelled orders never appear.</li>
  <li>A resting <code>MOC</code> order prints like any other order, without the option.</li>
  <li>An instrument still counts as appeared from its first order line, even if that order was killed or dropped.</li>
</ul>

<h3>Important</h3>
<p>A <code>FOK</code> decides before it changes the book. Quantity priced
beyond its limit, and quantity that was cancelled, does not count toward
filling it.</p>

<h3>Example</h3>
<pre><code>a1 SELL BTCUSD 5 100           (rests)
a2 SELL BTCUSD 5 101           (rests)
f1 BUY BTCUSD 11 101 FOK       (killed, only 10 offered)
f2 BUY BTCUSD 6 101 FOK        TRADE BTCUSD f2 a1 5 100
                               TRADE BTCUSD f2 a2 1 101
i1 BUY BTCUSD 10 101 IOC       TRADE BTCUSD i1 a2 4 101
b1 BUY BTCUSD 2 98             (rests)
m1 SELL BTCUSD 3 98 MOC        (dropped, it would trade with b1)
m2 SELL BTCUSD 3 99 MOC        (rests)
BOOK                           BOOK
                               m2 SELL BTCUSD 3 99
                               b1 BUY BTCUSD 2 98</code></pre>
`,
    },
  ],
  hints: [
    'Keep one book per instrument, and in each book one side for bids and one for asks. Each side maps a price to a FIFO queue of orders at that price.',
    'You need the best price on a side fast. A heap of prices (negated for bids) works if you skip entries for prices that have emptied out.',
    'remaining() wants arrival order, which the price structure does not keep. Keep a second insertion-ordered dict of resting orders by id and delete from it when an order fills.',
    'Keep a running total of open quantity per price level. FOK can then add up whole levels from the best price instead of walking every order.',
    'Cancel can mark the order as zero quantity and leave it in its queue. The match loop pops zero-quantity orders when it meets them.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>At what price does a trade happen?</strong> The resting order's price, always. The incoming order is the one crossing the spread.</li>
  <li><strong>Does a partly filled order lose its place?</strong> No. It keeps its time priority with a smaller quantity.</li>
  <li><strong>What order does the book print in?</strong> Instruments by first appearance, sells before buys, then arrival order. Not price order. Ask, because it is the opposite of how the book is stored.</li>
  <li><strong>Can quantities overflow?</strong> In Python no. In Java three 10^9 orders at one level overflow an <code>int</code> level total, so use <code>long</code>.</li>
  <li><strong>Does FOK partly fill?</strong> Never. It checks first and either fills completely or leaves the book untouched.</li>
</ul>

<h3>Entities and who owns what</h3>
<table>
  <tr><th>Class</th><th>Owns</th><th>Answers</th></tr>
  <tr><td>Order</td><td>id, side, instrument, open quantity, price</td><td>nothing, it is a record</td></tr>
  <tr><td>BookSide</td><td>a FIFO queue and a total per price, a heap of prices</td><td>best price, does this limit cross, how much is fillable, match this order</td></tr>
  <tr><td>Book</td><td>the bid side and the ask side of one instrument</td><td>which side is mine, which side do I hit</td></tr>
  <tr><td>Execution</td><td>whether a remainder rests</td><td>may this order start matching at all</td></tr>
  <tr><td>MatchingEngine</td><td>books in first-appearance order, resting orders in arrival order</td><td>the public API</td></tr>
</table>
<p>The four execution options differ in exactly two answers: may the order
start, and does what is left rest. Making each one a small class keeps the
match loop identical for all of them.</p>

<h3>The code that carries the idea</h3>
<pre><code>def match(self, incoming):                      # on BookSide
    fills = []
    while incoming.quantity and self.crosses(incoming.price):
        price = self.best_price()
        queue = self._queues[price]
        while incoming.quantity and queue:
            resting = queue[0]
            size = min(incoming.quantity, resting.quantity)
            if size:                             # 0 means a cancelled tombstone
                resting.quantity -= size
                incoming.quantity -= size
                self._totals[price] -= size
                fills.append((resting, size, price))
            if resting.quantity == 0:
                queue.popleft()
        if self._totals[price] == 0:
            self._drop(price)
    return fills


class FillOrKill(Execution):
    rests = False

    def may_start(self, order, opposite):
        return opposite.fillable(order.price, order.quantity) &gt;= order.quantity</code></pre>
<ul>
  <li>The resting order is never re-queued. It stays at the front of its level until it is empty, which is what keeps time priority after a partial fill.</li>
  <li>The level total is kept in step with every fill and every cancel. That one number makes FOK cheap and tells you when a level is empty.</li>
  <li>The engine keeps a separate dict of resting orders by id. Python dicts keep insertion order, so <code>remaining()</code> is one pass grouped by instrument.</li>
</ul>

<h3>Complexity</h3>
<p>With P price levels on a side:</p>
<ul>
  <li>Adding a resting order: O(log P) for a new level, O(1) otherwise.</li>
  <li>Each fill: O(1), plus O(log P) when a level empties.</li>
  <li>Cancel: O(1) to tombstone, plus O(log P) when the level empties.</li>
  <li>FOK check: O(k log P) for the k levels it has to add up.</li>
  <li><code>remaining()</code>: O(resting orders).</li>
  <li>Scanning every resting order for the best price is O(book) per fill. On the 20,000 order test that is around a hundred times slower.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Trading at the incoming price instead of the resting price.</li>
  <li>Putting a partly filled resting order back at the end of its queue.</li>
  <li>Printing the book in price order, or buys before sells.</li>
  <li>Ordering books by the oldest order still resting instead of the first order line ever seen.</li>
  <li>Splitting on a single space. The input uses runs of spaces and tabs, so use <code>split()</code> with no argument.</li>
  <li>A FOK that counts quantity beyond its limit, or cancelled quantity still sitting in a queue.</li>
  <li>With a lazy heap, a level that empties and comes back leaves two heap entries for one price. Skip the duplicate when FOK walks the levels.</li>
  <li>Letting a cancel of an IOC remainder or a killed FOK do anything.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Modify.</strong> Reducing quantity usually keeps priority. Raising it or changing the price loses it, which is a cancel plus a new order.</li>
  <li><strong>Self-trade prevention.</strong> Two orders from the same account must not match. Decide whether to cancel the incoming one, the resting one, or both.</li>
  <li><strong>Market data.</strong> Top of book or level 2 depth after each event. The per-level totals already are level 2.</li>
  <li><strong>Concurrency.</strong> One single-threaded engine per instrument fed from a queue is the usual answer. Locks around a shared book are not.</li>
  <li><strong>Replay.</strong> The input is an event log, so the engine is a deterministic state machine that can be rebuilt by replaying it.</li>
  <li><strong>Decimal prices.</strong> Real prices have many decimal places. Store them as integer ticks, never as floats.</li>
</ul>
`,
  classMap: {
    nodes: [
      {
        name: 'MatchingEngine',
        owns: ['books by instrument, first appearance order', 'resting orders by id, arrival order'],
        answers: ['what traded on this line', 'what is still resting'],
      },
      {
        name: 'Book',
        owns: ['a bid side and an ask side'],
        answers: ['which side does this order rest on', 'which side does it hit'],
      },
      {
        name: 'BookSide',
        owns: ['a FIFO queue per price', 'open quantity per price', 'a heap of prices'],
        answers: ['what is the best price', 'how much could fill within this limit'],
      },
      {
        name: 'Execution',
        owns: ['whether a remainder rests'],
        answers: ['may this order start matching'],
      },
      {
        name: 'Order',
        owns: ['id, side, instrument, open quantity, price'],
        answers: ['nothing, it is a record'],
      },
    ],
    edges: [
      { from: 'MatchingEngine', to: 'Book', label: 'owns n' },
      { from: 'MatchingEngine', to: 'Execution', label: 'uses 4' },
      { from: 'MatchingEngine', to: 'Order', label: 'indexes n' },
      { from: 'Book', to: 'BookSide', label: 'owns 2' },
      { from: 'BookSide', to: 'Order', label: 'queues n' },
    ],
    flows: {
      process: ['MatchingEngine', 'Book', 'BookSide', 'Order'],
      remaining: ['MatchingEngine', 'Order'],
    },
  },
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./gemini-matching-engine.tests.json').then((module) => module.default as TestCase[]),
}
