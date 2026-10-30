import type { Problem, TestCase } from '../types'
import referencePython from './observer-stock-ticker.reference.py?raw'
import runnerPython from './observer-stock-ticker.runner.py?raw'
import starterPython from './observer-stock-ticker.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Implement a stock ticker that notifies its listeners whenever the price
changes. The stock does not know the concrete classes of its listeners.</p>

<p>The tests define their own listener class. It does not inherit from
anything in the starter:</p>

<pre><code>class SpyObserver:
    messages: list[str]
    def on_price_change(self, symbol, old_price, new_price) -&gt; None  # appends "{symbol} {old:.2f}&gt;{new:.2f}"</code></pre>

<p>Implement the following classes:</p>

<pre><code>class Stock:
    def __init__(self, symbol, price)
    @property
    def price(self) -&gt; float
    def subscribe(self, observer) -&gt; None
    def unsubscribe(self, observer) -&gt; None
    def set_price(self, price) -&gt; None


class PriceLogger:
    messages: list[str]
    def __init__(self)
    def on_price_change(self, symbol, old_price, new_price) -&gt; None


class ThresholdAlert:
    messages: list[str]
    def __init__(self, threshold)
    def on_price_change(self, symbol, old_price, new_price) -&gt; None</code></pre>

<h3>Listeners</h3>
<ul>
  <li>A listener is any object with a method <code>on_price_change(symbol, old_price, new_price)</code> and a <code>messages</code> list.</li>
  <li><code>messages</code> starts as <code>[]</code>. The tests read it directly.</li>
  <li><code>PriceLogger</code> appends <code>"{symbol} {old_price:.2f} -&gt; {new_price:.2f}"</code> on every call, for example <code>"ACME 100.00 -&gt; 101.50"</code>.</li>
  <li><code>ThresholdAlert(threshold)</code> appends <code>"ALERT {symbol} {new_price:.2f}"</code> only when <code>old_price &lt;= threshold &lt; new_price</code>, for example <code>"ALERT ACME 101.50"</code>. Any other change appends nothing.</li>
</ul>

<h3>Extensibility</h3>
<ul>
  <li><code>Stock</code> must not name any listener class and must not check types.</li>
  <li><code>Stock</code> may only call <code>on_price_change</code> on a listener.</li>
  <li><code>SpyObserver</code> must work exactly like the built-in listeners, including on several stocks at once.</li>
</ul>

<h3>Stock(symbol, price)</h3>
<p>Create a stock with a symbol, a starting price and no listeners.</p>
<p>Requirements:</p>
<ul>
  <li>Store the price as <code>float(price)</code>.</li>
</ul>

<h3>Stock.price</h3>
<p>A read-only property that returns the current price. It is accessed as
<code>stock.price</code>, without parentheses.</p>

<h3>Stock.subscribe(observer)</h3>
<p>Add <code>observer</code> to the listeners.</p>
<p>Requirements:</p>
<ul>
  <li>New listeners are notified after the ones already subscribed.</li>
  <li>If <code>observer</code> is already subscribed, do nothing. It is notified once per change, not twice.</li>
</ul>

<h3>Stock.unsubscribe(observer)</h3>
<p>Remove <code>observer</code> from the listeners.</p>
<p>Requirements:</p>
<ul>
  <li>If <code>observer</code> is not subscribed, do nothing. Do not raise.</li>
</ul>

<h3>Stock.set_price(price)</h3>
<p>Set the current price and notify the listeners.</p>
<p>Requirements:</p>
<ul>
  <li>If the new price equals the current price, do nothing and notify nobody.</li>
  <li>Otherwise store the new price, then call <code>on_price_change(symbol, old_price, new_price)</code> on every listener, in subscription order.</li>
  <li>A listener subscribed to two stocks is notified by each stock with that stock's symbol.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li><code>symbol</code> is a non-empty string, for example <code>"ACME"</code>.</li>
  <li>Prices and thresholds are floats.</li>
</ul>

<h3>Important</h3>
<p>The tests verify:</p>
<ol>
  <li>The value of <code>stock.price</code>, printed with two decimals</li>
  <li>The contents of every listener's <code>messages</code> list, in order</li>
</ol>
<p><code>ThresholdAlert</code> fires only on an upward crossing. A price that
moves to exactly the threshold does not fire, and a price that is already above
the threshold and rises again does not fire.</p>

<h3>Example</h3>
<pre><code>stock = Stock("ACME", 100.0)
logger = PriceLogger()

stock.subscribe(logger)
stock.set_price(101.5)
# logger.messages is ["ACME 100.00 -&gt; 101.50"]

stock.price
# 101.5

stock.unsubscribe(logger)</code></pre>
`

export const observerStockTicker: Problem = {
  slug: 'observer-stock-ticker',
  title: 'Observer: Stock Ticker',
  difficulty: 'Easy',
  budgetMinutes: 20,
  category: 'pattern',
  group: 'interfaces',
  topics: ['Observer', 'Decoupling', 'Callbacks'],
  oopFocus: [
    'Program against an interface, not a concrete class',
    'Keep the subject ignorant of its listeners',
    'Manage a subscriber list safely',
  ],
  summary:
    'Implement the Observer pattern for a price feed. The subject has to accept any object that exposes the right method.',
  description,
  levels: [],
  hints: [
    'Keep subscribers in a list so notification order matches subscription order.',
    'Iterate over a copy of the list when publishing. A listener may unsubscribe itself from inside its own callback.',
    'Never use isinstance inside Stock. If you feel the need for it, the pattern has already been broken.',
    'The crossing condition is old price at or below the threshold and new price strictly above it. Landing exactly on the threshold is not a crossing.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<p>In a real interview these are the questions that separate a candidate who models from one who guesses. Each one has an answer in this spec, but you should ask.</p>
<ul>
  <li><strong>Push or pull?</strong> Push. The subject hands the listener the symbol and both prices, so a listener never calls back into the subject.</li>
  <li><strong>Is subscribe idempotent?</strong> Yes. Subscribing twice must not deliver twice.</li>
  <li><strong>Is notification order defined?</strong> Yes, subscription order. Say this out loud, because it rules out a set.</li>
  <li><strong>Can a listener unsubscribe from inside its own callback?</strong> Yes, and it must not corrupt the iteration.</li>
  <li><strong>Must listeners inherit a base class?</strong> No. The contract is a method, not a type.</li>
  <li><strong>Does an unchanged price notify?</strong> No. Nothing is published when nothing moved.</li>
</ul>

<h3>What kind of problem is this</h3>
<ul>
  <li>One object changes, an unknown number of others need to react. That is the definition of <strong>Observer</strong>.</li>
  <li>The alternative, having <code>Stock</code> call a logger and an alerter directly, means editing <code>Stock</code> every time a new reaction appears. Observer exists to delete that edit.</li>
  <li>The pattern is really a dependency inversion: the subject depends on a contract, and the concrete listeners depend on the same contract.</li>
</ul>

<h3>Entities and who owns what</h3>
<table>
  <tr><th>Class</th><th>Owns</th><th>Answers</th></tr>
  <tr><td>Stock (subject)</td><td>symbol, price, the ordered subscriber list</td><td>what is the price, who has to hear about a change</td></tr>
  <tr><td>Observer (contract)</td><td>nothing</td><td>on_price_change, and nothing else</td></tr>
  <tr><td>PriceLogger</td><td>its own messages</td><td>how do I record any change</td></tr>
  <tr><td>ThresholdAlert</td><td>threshold, its own messages</td><td>was this change a crossing</td></tr>
</table>
<p>Notice that the crossing rule lives in the alert, not in the stock. If the subject knew about thresholds it would have to know about every future listener too.</p>

<h3>The thinking process, in order</h3>
<ol>
  <li>Name the two roles out loud: one subject, many listeners.</li>
  <li>Fix the callback signature before anything else. It is the contract, and everything else is built against it.</li>
  <li>Choose the container. A list keeps order, a set does not, so it is a list plus a membership check.</li>
  <li>Write set_price as three steps: compare, assign, notify. Return early when nothing moved.</li>
  <li>Ask what happens if a listener mutates the subscriber list mid notification, and iterate a copy.</li>
  <li>Write each listener so it decides for itself whether the change is interesting.</li>
</ol>

<h3>The code that carries the idea</h3>
<pre><code>def set_price(self, price):
    old = self._price
    new = float(price)
    if new == old:
        return                       # nothing moved, nobody is told
    self._price = new
    for observer in list(self._observers):   # a copy, so a listener may unsubscribe
        observer.on_price_change(self.symbol, old, new)</code></pre>
<ul>
  <li>Six lines, and no listener class is named anywhere in them. That is the test.</li>
  <li><code>list(self._observers)</code> is the reentrancy guard. Without it a listener that unsubscribes itself makes the loop skip its neighbour.</li>
  <li>In Python the contract needs no base class at all. The <code>Observer</code> class in the reference is documentation for a reader, not enforcement for the runtime.</li>
</ul>

<h3>Complexity</h3>
<ul>
  <li><code>subscribe</code> and <code>unsubscribe</code>: O(n) because of the membership check on a list.</li>
  <li><code>set_price</code>: O(n) in the number of listeners, plus whatever each listener does.</li>
  <li>Memory: O(n) for the subscriber list. If n gets large, keep a dict from id to position alongside the list to make membership O(1) while order is preserved.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Notifying when the price did not change. The spec says not to, and the test for it is the second case.</li>
  <li>Storing subscribers in a set. It fixes duplicates and destroys order, so results stop being reproducible.</li>
  <li>Iterating the live list while a listener unsubscribes, which silently skips listeners.</li>
  <li>Writing <code>if isinstance(observer, PriceLogger)</code> and branching. That single line is the whole pattern undone.</li>
  <li>Putting the threshold rule inside the subject, so every new alert type edits the subject.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>A listener raises.</strong> Should one broken subscriber silence the rest? Wrap each call and collect failures, or let it propagate and say why.</li>
  <li><strong>Memory leaks.</strong> A subscriber that is never unsubscribed keeps the object alive. Weak references solve it and change the ordering guarantees.</li>
  <li><strong>Threading.</strong> Copy the list under a lock and call the listeners outside it, otherwise a listener that subscribes deadlocks you.</li>
  <li><strong>Volume.</strong> At a hundred thousand ticks per second you stop calling listeners inline and push onto a queue, which trades latency for isolation.</li>
  <li><strong>Push versus pull.</strong> When the payload grows, pass the subject and let each listener read what it needs.</li>
</ul>
`,
  classMap: {
    nodes: [
      {
        name: 'Stock',
        owns: [
          'its symbol and price',
          'the listeners that asked to hear'
        ],
        answers: [
          'did the price actually move',
          'who do I have to tell'
        ]
      },
      {
        name: 'Observer',
        owns: [
          'nothing, it is one method'
        ],
        answers: [
          'the price changed, here is old and new'
        ]
      },
      {
        name: 'PriceLogger',
        owns: [
          'every message it has been sent'
        ],
        answers: [
          'write it all down'
        ]
      },
      {
        name: 'ThresholdAlert',
        owns: [
          'a threshold',
          'the alerts it raised'
        ],
        answers: [
          'was that an upward crossing'
        ]
      }
    ],
    edges: [
      {
        from: 'Stock',
        to: 'Observer',
        label: 'notifies n'
      },
      {
        from: 'Observer',
        to: 'PriceLogger',
        label: 'implemented by'
      },
      {
        from: 'Observer',
        to: 'ThresholdAlert',
        label: 'implemented by'
      }
    ],
    flows: {
      set_price: [
        'Stock',
        'Observer',
        'PriceLogger'
      ],
      subscribe: [
        'Stock',
        'Observer'
      ]
    }
  },
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./observer-stock-ticker.tests.json').then((module) => module.default as TestCase[]),
}
