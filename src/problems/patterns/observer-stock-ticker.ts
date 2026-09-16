import type { Problem, TestCase } from '../types'
import referencePython from './observer-stock-ticker.reference.py?raw'
import runnerPython from './observer-stock-ticker.runner.py?raw'
import starterPython from './observer-stock-ticker.starter.py?raw'

const description = `
<p>Design a stock ticker that notifies several interested parties whenever a price moves. The subject that publishes knows nothing about the concrete classes that listen.</p>

<h3>Stock, the subject</h3>
<pre><code>Stock(symbol: str, price: float)
price: float                                   # read only property
def subscribe(self, observer) -> None
def unsubscribe(self, observer) -> None
def set_price(self, price: float) -> None</code></pre>
<ul>
  <li><code>Stock(symbol, price)</code> creates a symbol at a starting price. Store it as <code>float(price)</code>, so an <code>int</code> handed to the constructor still reads back as a float.</li>
  <li><code>price</code> is a read only property giving the current price. The judge reads <code>stock.price</code> with no brackets.</li>
  <li><code>subscribe(observer)</code> registers any object with <code>on_price_change</code> and <code>messages</code>. Subscribing the same object twice changes nothing and never creates a duplicate.</li>
  <li><code>unsubscribe(observer)</code> removes a listener. Removing one that is not subscribed changes nothing and does not raise.</li>
  <li><code>set_price(price)</code> notifies nobody when the new price equals the old one. Otherwise it calls <code>on_price_change(symbol, old_price, new_price)</code> on every listener, in subscription order.</li>
</ul>

<h3>The two listeners</h3>
<p>Both expose <code>on_price_change(symbol: str, old_price: float, new_price: float) -> None</code> and a <code>messages</code> list starting at <code>[]</code>.</p>
<ul>
  <li><code>PriceLogger()</code> takes no arguments and appends <code>'ACME 100.00 -&gt; 101.50'</code>, both prices at two decimal places.</li>
  <li><code>ThresholdAlert(threshold)</code> records only when the price crosses the threshold upward, meaning the old price is at or below it and the new price is strictly above it. The string is <code>'ALERT ACME 101.50'</code>, at two decimal places.</li>
</ul>

<h3>Extensibility requirement</h3>
<p>The judge brings its own listener class. It inherits from nothing in the starter and has exactly one method, <code>on_price_change</code>, plus a <code>messages</code> list. A <code>Stock</code> that checks types or calls into a concrete class fails those cases.</p>

<h3>Output format</h3>
<pre><code>PriceLogger    -> f'{symbol} {old:.2f} -&gt; {new:.2f}'
ThresholdAlert -> f'ALERT {symbol} {new:.2f}'</code></pre>

<h3>Constraints</h3>
<ul>
  <li>Prices are <code>float</code> throughout, so <code>100.0</code> and not <code>100</code>. A symbol is a <code>str</code> such as <code>'ACME'</code>.</li>
  <li>The judge reads <code>observer.messages</code> directly, so both the attribute name and the element format are part of the answer.</li>
</ul>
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
