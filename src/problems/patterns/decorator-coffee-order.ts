import type { Problem, TestCase } from '../types'
import referencePython from './decorator-coffee-order.reference.py?raw'
import runnerPython from './decorator-coffee-order.runner.py?raw'
import starterPython from './decorator-coffee-order.starter.py?raw'

const description = `
<p>Design a drinks menu that sells three drinks and lets a customer stack any number of add ons on top. An add on has the same shape as a drink, so it wraps a drink or another add on without knowing which it holds.</p>

<h3>The shared contract</h3>
<pre><code>def cost(self) -> float
def description(self) -> str</code></pre>
<ul>
  <li><code>cost()</code> returns the price in dollars, such as <code>1.99</code>. It takes no argument.</li>
  <li><code>description()</code> returns one string such as <code>'Espresso, Milk, Whip'</code>, not a list of labels. It takes no argument.</li>
</ul>

<h3>The three base drinks</h3>
<p>None of them takes an argument.</p>
<ul>
  <li><code>Espresso()</code> costs <code>1.99</code> and describes itself as <code>'Espresso'</code>.</li>
  <li><code>HouseBlend()</code> costs <code>0.89</code> and describes itself as <code>'House Blend'</code>.</li>
  <li><code>DarkRoast()</code> costs <code>1.05</code> and describes itself as <code>'Dark Roast'</code>.</li>
</ul>

<h3>The four add ons</h3>
<p>Each takes the beverage it wraps as its only positional argument, adds to the cost, and appends <code>', Label'</code> to the description.</p>
<ul>
  <li><code>Milk(beverage)</code> adds <code>0.30</code>, label <code>'Milk'</code>.</li>
  <li><code>Mocha(beverage)</code> adds <code>0.45</code>, label <code>'Mocha'</code>.</li>
  <li><code>Whip(beverage)</code> adds <code>0.35</code>, label <code>'Whip'</code>.</li>
  <li><code>Discount(beverage, percent)</code> takes a whole percent, so <code>10</code> and never <code>0.1</code>. It multiplies the cost by <code>1 - percent / 100</code> and appends <code>', -10%'</code> for a percent of 10.</li>
</ul>
<p><code>beverage</code> is any object with <code>cost</code> and <code>description</code>. It is always the wrapped object itself, never a name and never a price. The same add on may be applied more than once, and a wrapper never changes the object underneath it.</p>

<h3>Ordering and the discount</h3>
<p>Milk and mocha commute, so an additive add on hides an ordering mistake. A discount does not. <code>Discount(Whip(drink), 10)</code> and <code>Whip(Discount(drink, 10))</code> are different prices, and the tests check both.</p>

<h3>Extensibility requirement</h3>
<p>The judge brings its own add on class and its own base drink. Neither inherits from anything in the starter. The starter's add ons have to wrap the judge's drink, and the judge's add on has to wrap theirs. Any type check inside a wrapper fails those cases.</p>

<h3>Output format</h3>
<pre><code>add on description -> f'{inner}, {label}'
Discount label     -> f'-{percent}%'   # '-10%'</code></pre>

<h3>Constraints</h3>
<p>This problem prices in <code>float</code> dollars rather than integer cents. Do not round anywhere in the solution. The judge formats to two decimals when it prints, and rounding earlier makes a stacked order drift.</p>
`

export const decoratorCoffeeOrder: Problem = {
  slug: 'decorator-coffee-order',
  title: 'Decorator: Coffee Order',
  difficulty: 'Medium',
  budgetMinutes: 45,
  category: 'pattern',
  group: 'composition',
  topics: ['Decorator', 'Composition', 'Open closed principle'],
  oopFocus: [
    'Prefer composition over an inheritance explosion',
    'Make the wrapper and the wrapped share one interface',
    'Add behaviour without editing the class you extend',
  ],
  summary:
    'Build a drink pricing model where add ons wrap drinks. One class per add on, not one class per combination.',
  description,
  levels: [],
  hints: [
    'A wrapper stores the beverage it received and calls into it. It never rebuilds or copies that object.',
    'Every add on has the same two lines of logic, so a shared Condiment base with a label and a surcharge removes the duplication.',
    'Discount is multiplicative, so it must read the inner cost first and scale the result. Do not accumulate a running total anywhere.',
    'If you feel the urge to write EspressoWithMochaAndWhip, stop. That is the class explosion the pattern exists to delete.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Can the same add on be applied twice?</strong> Yes. Double mocha is a real order, so the model must allow repeats.</li>
  <li><strong>Does the order of add ons matter?</strong> For the flat ones no, for the discount yes. Ask this, because it decides whether nesting or a list is enough.</li>
  <li><strong>Is a discount applied before or after the add ons?</strong> Whatever it wraps is what it discounts. Nesting is the rule.</li>
  <li><strong>Can an add on wrap another add on?</strong> Yes, arbitrarily deep, and that is what makes it a decorator rather than a field.</li>
  <li><strong>Where do we round?</strong> Only when printing. Rounding inside cost makes stacked discounts drift.</li>
</ul>

<h3>What kind of problem is this</h3>
<ul>
  <li>Three drinks and four add ons is 48 combinations. Subclassing gives you 48 classes, which is the trap the question is set to catch.</li>
  <li><strong>Decorator</strong> turns the multiplication into an addition: 3 drinks plus 4 add ons is 7 classes, and a fifth add on adds one more.</li>
  <li>The mechanism is composition at runtime instead of inheritance at compile time. A wrapper is a beverage that holds a beverage.</li>
</ul>

<h3>Entities and who owns what</h3>
<table>
  <tr><th>Class</th><th>Owns</th><th>Answers</th></tr>
  <tr><td>Beverage (contract)</td><td>nothing</td><td>cost and description</td></tr>
  <tr><td>Espresso, HouseBlend, DarkRoast</td><td>a fixed price and a name</td><td>the base of the order</td></tr>
  <tr><td>Condiment (shared wrapper)</td><td>the beverage it wraps</td><td>how a wrapper delegates</td></tr>
  <tr><td>Milk, Mocha, Whip</td><td>a label and a surcharge</td><td>what do I add</td></tr>
  <tr><td>Discount</td><td>the wrapped beverage and a percent</td><td>how do I scale what is below me</td></tr>
</table>

<h3>The thinking process, in order</h3>
<ol>
  <li>Write the contract: two methods, no arguments.</li>
  <li>Write the three base drinks. Each method is one line, and those lines are the base cases of the recursion.</li>
  <li>Write one wrapper that stores a beverage and delegates. Everything else is that wrapper plus two constants.</li>
  <li>Ask what a wrapper is allowed to know about what it wraps. The answer is: only the two contract methods.</li>
  <li>Add the multiplicative decorator last, because it is what proves the nesting order is real.</li>
</ol>

<h3>The code that carries the idea</h3>
<pre><code>class Condiment(Beverage):
    label = ''
    surcharge = 0.0

    def __init__(self, beverage):
        self._beverage = beverage

    def cost(self):
        return self._beverage.cost() + self.surcharge

    def description(self):
        return self._beverage.description() + ', ' + self.label


class Mocha(Condiment):
    label = 'Mocha'
    surcharge = 0.45</code></pre>
<ul>
  <li>Three add ons collapse into two class attributes each. That compression is the sign the abstraction is right.</li>
  <li><code>Discount</code> deliberately does not inherit <code>Condiment</code>, because it scales rather than adds. Forcing it into the same base would mean a surcharge that depends on what is below, which is a different idea.</li>
</ul>

<h3>Complexity</h3>
<ul>
  <li><code>cost</code> and <code>description</code>: O(d) where d is the nesting depth, since each call walks the chain once.</li>
  <li>Memory: O(d) objects and O(d) stack frames per call.</li>
  <li>If a menu item were priced thousands of times per second you would memoise the cost on construction, which is safe here precisely because a wrapper never mutates.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Mutating the wrapped drink instead of holding it. The tests read the inner drink after wrapping.</li>
  <li>Type checking what you wrap, which fails the moment the judge hands you a drink it wrote.</li>
  <li>Keeping a list of add ons inside the base drink. That works and puts knowledge of every add on into the drink.</li>
  <li>Rounding inside <code>cost</code>, which makes two stacked fifty percent discounts disagree with one seventy five percent discount.</li>
  <li>Building the description by walking a list of labels, which cannot express where the discount sat.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Size.</strong> A large that scales the base but not the syrups is a decorator that has to sit in a specific place. Ask where.</li>
  <li><strong>Constraints.</strong> No whip on an iced drink is a rule that no single wrapper can see. That usually means a validator over the finished chain.</li>
  <li><strong>Introspection.</strong> Counting how many mochas an order has needs a traversal method on the contract, which is Composite creeping in.</li>
  <li><strong>Serialisation.</strong> Persisting an order means recording the chain, which is where a Builder or a recipe list starts to pay for itself.</li>
</ul>
`,
  classMap: {
    nodes: [
      {
        name: 'Beverage',
        owns: [
          'nothing, it is the contract'
        ],
        answers: [
          'what do I cost',
          'what am I called'
        ]
      },
      {
        name: 'Espresso',
        owns: [
          'a fixed price'
        ],
        answers: [
          'just my own price'
        ]
      },
      {
        name: 'HouseBlend',
        owns: [
          'a fixed price'
        ],
        answers: [
          'just my own price'
        ]
      },
      {
        name: 'DarkRoast',
        owns: [
          'a fixed price'
        ],
        answers: [
          'just my own price'
        ]
      },
      {
        name: 'Condiment',
        owns: [
          'the beverage it wraps, whatever kind that is'
        ],
        answers: [
          'my price plus whatever is inside me'
        ]
      },
      {
        name: 'Milk',
        owns: [
          'its own surcharge'
        ],
        answers: [
          'inside plus milk'
        ]
      },
      {
        name: 'Mocha',
        owns: [
          'its own surcharge'
        ],
        answers: [
          'inside plus mocha'
        ]
      },
      {
        name: 'Whip',
        owns: [
          'its own surcharge'
        ],
        answers: [
          'inside plus whip'
        ]
      },
      {
        name: 'Discount',
        owns: [
          'the beverage it wraps',
          'a rate'
        ],
        answers: [
          'what is inside me, multiplied down'
        ]
      }
    ],
    edges: [
      {
        from: 'Beverage',
        to: 'Espresso',
        label: 'implemented by'
      },
      {
        from: 'Beverage',
        to: 'HouseBlend',
        label: 'implemented by'
      },
      {
        from: 'Beverage',
        to: 'DarkRoast',
        label: 'implemented by'
      },
      {
        from: 'Beverage',
        to: 'Condiment',
        label: 'implemented by'
      },
      {
        from: 'Beverage',
        to: 'Discount',
        label: 'implemented by'
      },
      {
        from: 'Condiment',
        to: 'Milk',
        label: 'implemented by'
      },
      {
        from: 'Condiment',
        to: 'Mocha',
        label: 'implemented by'
      },
      {
        from: 'Condiment',
        to: 'Whip',
        label: 'implemented by'
      }
    ],
    flows: {
      cost: [
        'Beverage',
        'Condiment',
        'Milk'
      ],
      description: [
        'Beverage',
        'Condiment',
        'Mocha'
      ]
    }
  },
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./decorator-coffee-order.tests.json').then((module) => module.default as TestCase[]),
}
