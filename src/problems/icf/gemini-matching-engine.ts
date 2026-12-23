import type { Problem } from '../types'
import { testsFrom } from '../tests'
import referencePython from './gemini-matching-engine.reference.py?raw'
import runnerPython from './gemini-matching-engine.runner.py?raw'
import starterPython from './gemini-matching-engine.starter.py?raw'

const description = `
<h3>Your task</h3>
<p>Build <code>MatchingEngine</code>, the part of an exchange that pairs buy and sell orders. An unmatched order waits in an order book until a later order can trade with it.</p>
<h3>Input and interface</h3>
<ul>
<li><code>process(line)</code> receives one order as <code>OrderID Side Instrument Quantity Price</code>. Fields are separated by spaces or tabs. Side is BUY or SELL; instrument is a token such as BTCUSD.</li>
<li>Order ids are unique letters/digits and never reused. Quantity and price are positive integers up to 10^9. Inputs are well formed.</li>
<li>Return a list of trade strings from process. <code>remaining()</code> returns the orders still waiting. The runner handles the special BOOK command; it is not passed to process.</li>
<li>The largest test has 20,000 orders with thousands waiting at once. Choose a structure that avoids scanning the entire book for every match.</li>
</ul>
<pre><code>class MatchingEngine:
    def __init__(self)
    def process(self, line: str) -&gt; list[str]
    def remaining(self) -&gt; list[str]</code></pre>
<p>Each level builds on the earlier levels. Implement the public methods shown in the starter; helper classes and internal structure are your choice.</p>
<p class="note">Level 1 is the core. Level 2 is a stretch level.</p>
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
<h3>Your task</h3>
<p>Match ordinary limit orders, then report the orders still waiting.</p>
<h3>process(line): matching rules</h3>
<ul>
<li>Each instrument has a separate book. A buy can trade with a sell only when the buy price is at least the sell price.</li>
<li>An incoming buy takes the lowest-priced waiting sell. An incoming sell takes the highest-priced waiting buy. Equal prices use arrival order.</li>
<li>Trade the smaller remaining quantity at the waiting order's price. Return <code>"TRADE Instrument IncomingOrderID RestingOrderID Quantity Price"</code> for each match, in match order.</li>
<li>Continue while the incoming order has quantity left and another price-compatible order exists. A partly filled waiting order keeps its position. Any incoming remainder waits at its own price. With no trades, return <code>[]</code>.</li>
</ul>
<h3>remaining(): output order</h3>
<ul>
<li>Each entry is <code>"OrderID Side Instrument RemainingQty Price"</code>. Fully filled orders are excluded.</li>
<li>List instruments in first-seen order, even if their first order was filled. Within each instrument, list all sells then all buys. Within each side, use arrival order, not price order. Return <code>[]</code> for an empty book.</li>
</ul>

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
<h3>Your task</h3>
<p>Stretch: accept cancellation and an optional sixth field on orders. The same two methods handle everything.</p>
<h3>Execution options</h3>
<ul>
<li><code>IOC</code> (immediate or cancel): trade as much as possible now, then discard any remainder.</li>
<li><code>FOK</code> (fill or kill): trade only if the entire incoming quantity can fill now within its price limit. Otherwise return <code>[]</code> and leave the book unchanged. Check before making any trade.</li>
<li><code>MOC</code> (maker or cancel): discard the order if it could trade immediately. Otherwise let it wait like an ordinary order.</li>
<li>Without a sixth field, use the level 1 rules. All orders still have a limit price.</li>
</ul>
<h3>Cancellation and book reports</h3>
<ul>
<li><code>process("CANCEL OrderID")</code> removes a waiting order and returns <code>[]</code>. Missing, filled, discarded, and already-cancelled ids have no effect.</li>
<li>Reports exclude discarded and cancelled orders. A waiting MOC prints without its option. An instrument counts as first seen even if its first order was discarded.</li>
</ul>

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
  loadTests: testsFrom('gemini-matching-engine'),
}
