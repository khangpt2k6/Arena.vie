import type { Problem, TestCase } from '../types'
import cases from './strategy-shipping-quotes.tests.json'
import referencePython from './strategy-shipping-quotes.reference.py?raw'
import runnerPython from './strategy-shipping-quotes.runner.py?raw'
import starterPython from './strategy-shipping-quotes.starter.py?raw'

const description = `
<p>A shop needs shipping quotes from several different pricing schemes, and the list of schemes will keep growing. This problem drills the Strategy pattern: each scheme is its own class, and the quoting service just calls one shared method.</p>

<h3>Three built in schemes</h3>
<table>
  <tr><th>Class</th><th>Formula</th></tr>
  <tr><td><code>StandardShipping</code></td><td><code>0.5 * weight + 0.1 * distance</code></td></tr>
  <tr><td><code>ExpressShipping</code></td><td><code>1.2 * weight + 0.25 * distance + 5.0</code></td></tr>
  <tr><td><code>FreightShipping</code></td><td>Below 50 kg it is a flat <code>40.0</code>. At 50 kg and above it is <code>0.3 * weight + 0.05 * distance</code>.</td></tr>
</table>
<p>Each class needs exactly one method, <code>quote(weight, distance)</code>, returning a float.</p>

<h3>The ShippingCalculator class</h3>
<ul>
  <li><code>register(name, strategy)</code> binds a scheme to a name. Registering the same name again replaces the old scheme and keeps its original position in the ordering.</li>
  <li><code>unregister(name)</code> drops that name. Dropping a name that is not there does nothing.</li>
  <li><code>names()</code> returns the names in registration order.</li>
  <li><code>quote(name, weight, distance)</code> returns the price. An unregistered name raises <code>KeyError</code>.</li>
  <li><code>quote_all(weight, distance)</code> returns a list of name and price pairs in registration order.</li>
  <li><code>cheapest(weight, distance)</code> returns the name and price of the cheapest option. On a tie the earlier registration wins. With nothing registered it returns <code>None</code>.</li>
</ul>

<h3>The deciding requirement</h3>
<p>The judge registers classes it wrote itself, which inherit from nothing you wrote. If <code>ShippingCalculator</code> branches on a name or on a type anywhere, level 3 fails.</p>
`

export const strategyShippingQuotes: Problem = {
  slug: 'strategy-shipping-quotes',
  title: 'Strategy: Shipping Quotes',
  difficulty: 'Easy',
  category: 'pattern',
  topics: ['Strategy', 'Polymorphism', 'Open closed principle'],
  oopFocus: [
    'Replace an if else chain with polymorphism',
    'Extend by adding a class, not by editing one',
    'Keep registration order stable',
  ],
  summary:
    'Implement the Strategy pattern for shipping quotes. Adding a new pricing scheme should mean adding a class, not editing the calculator.',
  description,
  levels: [
    {
      level: 1,
      title: 'Three schemes and a registry',
      goal: 'Register, drop, quote one name',
      description:
        'Implement the three pricing classes and the registry inside ShippingCalculator. An unregistered name raises KeyError rather than returning a default value.',
    },
    {
      level: 2,
      title: 'Bulk quoting',
      goal: 'quote_all and cheapest',
      description:
        'Return every quote in registration order, then pick the cheapest. Two edge cases matter: nothing registered, and two schemes tied on price.',
    },
    {
      level: 3,
      title: 'A foreign scheme',
      goal: 'Prove the calculator is not type bound',
      description:
        'The judge registers its own class. Your calculator has to use it immediately, without knowing anything about what that class is.',
    },
  ],
  hints: [
    'A Python dict preserves insertion order, so one dict covers both the registry and the ordering.',
    'Reassigning an existing dict key keeps its original position. That is exactly the replace behaviour the spec asks for.',
    'Build cheapest on top of quote_all instead of repeating the computation. Fewer places to get it wrong.',
    'Use a strict less than when hunting for the cheapest. Less than or equal picks the later registration on a tie.',
  ],
  editorial: `
<p>Strategy solves exactly one thing: a computation with many variants, where the list of variants keeps growing.</p>
<h3>How to spot where Strategy belongs</h3>
<p>When you see a function shaped like if the kind is A compute this way, if it is B compute that way, and every new kind means opening that same function again, you are looking at a Strategy.</p>
<h3>Python makes it lighter</h3>
<p>You do not need an abstract base class. Any object with <code>quote(weight, distance)</code> works, even a small wrapper around a function. The <code>ShippingStrategy</code> class exists to state the contract for a reader.</p>
<h3>Common traps</h3>
<ul>
  <li>Returning 0.0 or None for an unregistered name. The spec says raise KeyError, and silently swallowing the error is harder to debug.</li>
  <li>Using less than or equal when finding the cheapest, which breaks the earlier registration wins rule.</li>
  <li>Deleting then reinserting on replace, which pushes the entry to the end of the ordering.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  tests: cases as TestCase[],
}
