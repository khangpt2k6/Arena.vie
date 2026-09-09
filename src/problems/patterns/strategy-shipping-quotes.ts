import type { Problem, TestCase } from '../types'
import referencePython from './strategy-shipping-quotes.reference.py?raw'
import runnerPython from './strategy-shipping-quotes.runner.py?raw'
import starterPython from './strategy-shipping-quotes.starter.py?raw'

const description = `
<p>A shop needs shipping quotes from several pricing schemes, and the list of schemes keeps growing. Each scheme is its own class, and the quoting service calls one shared method on whichever it was given.</p>

<h3>The scheme contract</h3>
<pre><code>def quote(self, weight: float, distance: float) -> float</code></pre>
<ul>
  <li><code>StandardShipping</code> charges <code>0.5 * weight + 0.1 * distance</code>.</li>
  <li><code>ExpressShipping</code> charges <code>1.2 * weight + 0.25 * distance + 5.0</code>.</li>
  <li><code>FreightShipping</code> charges a flat <code>40.0</code> below 50 kg, and <code>0.3 * weight + 0.05 * distance</code> at 50 kg and above.</li>
</ul>

<h3>ShippingCalculator</h3>
<pre><code>ShippingCalculator()
def register(self, name: str, strategy) -> None
def unregister(self, name: str) -> None
def names(self) -> list[str]
def quote(self, name: str, weight: float, distance: float) -> float
def quote_all(self, weight: float, distance: float) -> list[tuple[str, float]]
def cheapest(self, weight: float, distance: float) -> tuple[str, float] | None</code></pre>
<ul>
  <li><code>register(name, strategy)</code> registers any object with a <code>quote</code> method. Registering the same name again replaces the old scheme and keeps its original position in the ordering.</li>
  <li><code>unregister(name)</code> removes a scheme, and does nothing for a name that is not there. It does not raise and does not return a bool.</li>
  <li><code>names()</code> returns the scheme names in registration order.</li>
  <li><code>quote(name, weight, distance)</code> returns a bare price, not a tuple and not a string. An unregistered name raises <code>KeyError</code>.</li>
  <li><code>quote_all(weight, distance)</code> returns one <code>(name, price)</code> tuple per registered scheme, in registration order.</li>
  <li><code>cheapest(weight, distance)</code> returns a single <code>(name, price)</code> tuple, with the earlier registration winning a tie. With nothing registered it returns <code>None</code>, not <code>[]</code> and not an empty tuple.</li>
</ul>

<h3>Extensibility requirement</h3>
<p>The judge registers classes it wrote itself, which inherit from nothing in the starter. A <code>ShippingCalculator</code> that branches on a name or on a type anywhere fails those cases.</p>

<h3>Constraints</h3>
<ul>
  <li>Weight is kilograms and distance is kilometres, both <code>float</code>. A price comes back as an unrounded <code>float</code> in dollars, because the caller decides how to print it.</li>
  <li>A scheme <code>name</code> is a <code>str</code> such as <code>'standard'</code>.</li>
</ul>
`

export const strategyShippingQuotes: Problem = {
  slug: 'strategy-shipping-quotes',
  title: 'Strategy: Shipping Quotes',
  difficulty: 'Easy',
  category: 'pattern',
  group: 'interfaces',
  topics: ['Strategy', 'Polymorphism', 'Open closed principle'],
  oopFocus: [
    'Replace an if else chain with polymorphism',
    'Extend by adding a class, not by editing one',
    'Keep registration order stable',
  ],
  summary:
    'Implement the Strategy pattern for shipping quotes. Adding a new pricing scheme should mean adding a class, not editing the calculator.',
  description,
  levels: [],
  hints: [
    'A Python dict preserves insertion order, so one dict covers both the registry and the ordering.',
    'Reassigning an existing dict key keeps its original position. That is exactly the replace behaviour the spec asks for.',
    'Build cheapest on top of quote_all instead of repeating the computation. Fewer places to get it wrong.',
    'Use a strict less than when hunting for the cheapest. Less than or equal picks the later registration on a tie.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Are the pricing rules fixed or will more arrive?</strong> More will arrive. That is the whole reason this is not an if else chain.</li>
  <li><strong>Can a rule be swapped at runtime?</strong> Yes. Register and unregister exist precisely so the set of rules is data, not code.</li>
  <li><strong>Does a rule hold state between quotes?</strong> No. Each quote is a pure function of weight and distance, which makes a strategy instance safely shareable.</li>
  <li><strong>What happens on an unknown name?</strong> It raises. Decide with the interviewer whether a missing rule is an error or a None.</li>
  <li><strong>How are ties in cheapest broken?</strong> The first registered wins, so registration order is part of the contract.</li>
</ul>

<h3>What kind of problem is this</h3>
<ul>
  <li>Several interchangeable algorithms with the same signature and different bodies. That is <strong>Strategy</strong>.</li>
  <li>The tell is that the branches of the if else chain you were about to write differ only in arithmetic, never in what they return.</li>
  <li>Strategy plus a registry gives you an open closed design: adding a rule is a new class and one <code>register</code> call, with no edit to anything that already works.</li>
</ul>

<h3>Entities and who owns what</h3>
<table>
  <tr><th>Class</th><th>Owns</th><th>Answers</th></tr>
  <tr><td>ShippingStrategy (contract)</td><td>nothing</td><td>quote(weight, distance)</td></tr>
  <tr><td>StandardShipping</td><td>its own coefficients</td><td>what does the standard rule charge</td></tr>
  <tr><td>ExpressShipping</td><td>coefficients and a flat surcharge</td><td>what does express charge</td></tr>
  <tr><td>FreightShipping</td><td>a minimum weight and a floor price</td><td>what does freight charge, including the floor</td></tr>
  <tr><td>ShippingCalculator</td><td>a name to strategy registry</td><td>which rules exist, what does each say, which is cheapest</td></tr>
</table>

<h3>The thinking process, in order</h3>
<ol>
  <li>Write the contract first: one method, two arguments, a float out.</li>
  <li>Move each arithmetic branch into its own class, unchanged. Resist tidying the formulas while you are moving them.</li>
  <li>Give the freight floor to freight. A special case that lives in the caller is a special case that leaks.</li>
  <li>Build the registry as a plain dict from name to strategy object.</li>
  <li>Write <code>quote_all</code> once and define <code>cheapest</code> in terms of it, so the tie rule is stated in exactly one place.</li>
</ol>

<h3>The code that carries the idea</h3>
<pre><code>def quote(self, name, weight, distance):
    if name not in self._strategies:
        raise KeyError(name)
    return self._strategies[name].quote(float(weight), float(distance))</code></pre>
<ul>
  <li>The calculator never mentions standard, express or freight. It looks up an object and calls one method on it.</li>
  <li>Because <code>cheapest</code> is built on <code>quote_all</code>, and <code>quote_all</code> walks the registry in insertion order, the strictly less than comparison keeps the first registered rule on a tie. That is a deliberate choice, not an accident.</li>
</ul>

<h3>Complexity</h3>
<ul>
  <li><code>quote</code>: O(1) lookup plus O(1) arithmetic.</li>
  <li><code>quote_all</code> and <code>cheapest</code>: O(k) in the number of registered rules.</li>
  <li>Memory: O(k). Strategies are stateless, so one instance per rule is enough no matter how many quotes you serve.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Keeping the if else chain and calling it a strategy because the branches were moved into methods of one class.</li>
  <li>Putting the freight minimum in the calculator, which makes the calculator know a rule it should not.</li>
  <li>Using less than or equal in <code>cheapest</code>, which flips the tie to the last registered rule and breaks reproducibility.</li>
  <li>Returning early from <code>cheapest</code> on an empty registry with a zero price instead of None.</li>
  <li>Instantiating a fresh strategy per quote, which is harmless here and expensive the moment a strategy loads a rate table.</li>
</ul>

<h3>Follow ups the interviewer will reach for</h3>
<ul>
  <li><strong>Rules from config.</strong> If a rule is data rather than code, one parameterised strategy replaces three classes. Ask when that trade is worth it.</li>
  <li><strong>Composite pricing.</strong> A surcharge that applies to every rule is Decorator wrapped around Strategy, not a fourth class.</li>
  <li><strong>Context in the signature.</strong> When quotes need a destination country or a date, pass a request object rather than growing the argument list.</li>
  <li><strong>Selection policy.</strong> Cheapest is one policy. Fastest under a budget is another, and it belongs in the calculator, not in a strategy.</li>
</ul>
`,
  classMap: {
    nodes: [
      {
        name: 'ShippingCalculator',
        owns: [
          'name to the strategy behind it'
        ],
        answers: [
          'what can I quote',
          'which of these is cheapest'
        ]
      },
      {
        name: 'ShippingStrategy',
        owns: [
          'nothing, it is one method'
        ],
        answers: [
          'what does this weight over this distance cost'
        ]
      },
      {
        name: 'StandardShipping',
        owns: [
          'its own rates'
        ],
        answers: [
          'the slow price'
        ]
      },
      {
        name: 'ExpressShipping',
        owns: [
          'its own rates'
        ],
        answers: [
          'the fast price'
        ]
      },
      {
        name: 'FreightShipping',
        owns: [
          'its own rates and a minimum'
        ],
        answers: [
          'the heavy price'
        ]
      }
    ],
    edges: [
      {
        from: 'ShippingCalculator',
        to: 'ShippingStrategy',
        label: 'holds n'
      },
      {
        from: 'ShippingStrategy',
        to: 'StandardShipping',
        label: 'implemented by'
      },
      {
        from: 'ShippingStrategy',
        to: 'ExpressShipping',
        label: 'implemented by'
      },
      {
        from: 'ShippingStrategy',
        to: 'FreightShipping',
        label: 'implemented by'
      }
    ],
    flows: {
      quote: [
        'ShippingCalculator',
        'ShippingStrategy',
        'ExpressShipping'
      ],
      cheapest: [
        'ShippingCalculator',
        'ShippingStrategy'
      ],
      register: [
        'ShippingCalculator',
        'ShippingStrategy'
      ]
    }
  },
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./strategy-shipping-quotes.tests.json').then((module) => module.default as TestCase[]),
}
