import type { Problem, TestCase } from '../types'
import cases from './observer-stock-ticker.tests.json'
import referencePython from './observer-stock-ticker.reference.py?raw'
import runnerPython from './observer-stock-ticker.runner.py?raw'
import starterPython from './observer-stock-ticker.starter.py?raw'

const description = `
<p>A stock ticker has to notify several interested parties whenever a price moves. This problem drills the Observer pattern: the subject that publishes must know nothing about the concrete classes that listen.</p>

<h3>The Stock class, your subject</h3>
<ul>
  <li><code>Stock(symbol, price)</code> creates a symbol at a starting price.</li>
  <li><code>subscribe(observer)</code> adds a listener. Subscribing the same object twice is a no op, never a duplicate.</li>
  <li><code>unsubscribe(observer)</code> removes a listener. Removing an object that is not subscribed does nothing.</li>
  <li><code>set_price(price)</code> changes the price. If the new price equals the old one, nobody is notified. Otherwise call <code>on_price_change(symbol, old_price, new_price)</code> on every listener, in subscription order.</li>
  <li><code>price</code> is a read only property returning the current price.</li>
</ul>

<h3>Two concrete listeners</h3>
<ul>
  <li><code>PriceLogger()</code> appends <code>SYMBOL old -&gt; new</code> to its <code>messages</code> list, two decimal places. For example <code>ACME 100.00 -&gt; 101.50</code>.</li>
  <li><code>ThresholdAlert(threshold)</code> only records when the price crosses the threshold upward, meaning the old price is at or below the threshold and the new price is strictly above it. The string is <code>ALERT SYMBOL new_price</code>, two decimal places.</li>
</ul>
<p>Both must expose a <code>messages</code> list of strings, because the judge reads that list directly.</p>

<h3>The deciding requirement</h3>
<p>The judge brings its own listener class. It inherits from nothing you wrote and has exactly one method, <code>on_price_change</code>. If <code>Stock</code> checks types or calls into a concrete class, level 3 fails.</p>
`

export const observerStockTicker: Problem = {
  slug: 'observer-stock-ticker',
  title: 'Observer: Stock Ticker',
  difficulty: 'Easy',
  category: 'pattern',
  topics: ['Observer', 'Decoupling', 'Callbacks'],
  oopFocus: [
    'Program against an interface, not a concrete class',
    'Keep the subject ignorant of its listeners',
    'Manage a subscriber list safely',
  ],
  summary:
    'Implement the Observer pattern for a price feed. The subject has to accept any object that exposes the right method.',
  description,
  levels: [
    {
      level: 1,
      title: 'Subject and logger',
      goal: 'Subscribe, unsubscribe, publish',
      description:
        'Implement Stock with its subscriber list, plus PriceLogger. Three small rules matter: no duplicates on repeat subscribe, no notification when the price is unchanged, and unsubscribe takes effect immediately.',
    },
    {
      level: 2,
      title: 'A second listener',
      goal: 'Add behaviour without touching Stock',
      description:
        'Add ThresholdAlert. If Stock needs a single line changed to accommodate the new class, the design is wrong. You should only be adding a class.',
    },
    {
      level: 3,
      title: 'A foreign listener',
      goal: 'Prove the subject is not type bound',
      description:
        'The judge passes in an object it wrote itself. Stock has to accept it because it has the right method name, with no inheritance involved.',
    },
  ],
  hints: [
    'Keep subscribers in a list so notification order matches subscription order.',
    'Iterate over a copy of the list when publishing. A listener may unsubscribe itself from inside its own callback.',
    'Never use isinstance inside Stock. If you feel the need for it, the pattern has already been broken.',
    'The crossing condition is old price at or below the threshold and new price strictly above it. Landing exactly on the threshold is not a crossing.',
  ],
  editorial: `
<p>The entire value of the Observer pattern fits in one sentence: the subject knows a contract, not a class.</p>
<h3>The key point</h3>
<p>In Python you do not even need a base class. Calling <code>observer.on_price_change(...)</code> is enough, because any object with that method works. The <code>Observer</code> class here is documentation, not enforcement.</p>
<h3>Why iterate over a copy</h3>
<p>If a listener calls <code>unsubscribe</code> while it is being notified, the underlying list mutates mid loop and some listeners get skipped. Iterating <code>list(self._observers)</code> removes that whole class of bug.</p>
<h3>Common traps</h3>
<ul>
  <li>Notifying even when the price did not change. The spec says not to.</li>
  <li>Storing subscribers in a set. Sets do not preserve order, so the results become unstable.</li>
  <li>Writing <code>if isinstance(observer, PriceLogger)</code> and branching. That is precisely what this pattern exists to delete.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  tests: cases as TestCase[],
}
