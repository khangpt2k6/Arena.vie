import type { Problem, TestCase } from '../types'
import referencePython from './decorator-coffee-order.reference.py?raw'
import runnerPython from './decorator-coffee-order.runner.py?raw'
import starterPython from './decorator-coffee-order.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Implement three base drinks and four add ons. An add on wraps a drink or
another add on and has the same two methods as a drink, so add ons can be
stacked in any order and any number.</p>

<p>The starter defines the interface every drink and add on has:</p>

<pre><code>class Beverage:
    def cost(self) -&gt; float
    def description(self) -&gt; str</code></pre>

<p>The test harness also brings its own base drink and its own add on. Neither
inherits from anything in the starter. They have exactly this interface:</p>

<pre><code>class JudgeBrew:
    def cost(self) -&gt; float
    def description(self) -&gt; str


class JudgeCaramel:
    def __init__(self, beverage)
    def cost(self) -&gt; float
    def description(self) -&gt; str</code></pre>

<p><code>JudgeBrew</code> costs <code>2.0</code> and describes itself as
<code>'Judge Brew'</code>. <code>JudgeCaramel</code> adds <code>0.25</code> to
the cost and appends <code>', Caramel'</code> to the description.</p>

<p>Implement the following classes:</p>

<pre><code>class Espresso(Beverage):
    def cost(self) -&gt; float
    def description(self) -&gt; str


class HouseBlend(Beverage):
    def cost(self) -&gt; float
    def description(self) -&gt; str


class DarkRoast(Beverage):
    def cost(self) -&gt; float
    def description(self) -&gt; str


class Milk(Beverage):
    def __init__(self, beverage)
    def cost(self) -&gt; float
    def description(self) -&gt; str


class Mocha(Beverage):
    def __init__(self, beverage)
    def cost(self) -&gt; float
    def description(self) -&gt; str


class Whip(Beverage):
    def __init__(self, beverage)
    def cost(self) -&gt; float
    def description(self) -&gt; str


class Discount(Beverage):
    def __init__(self, beverage, percent)
    def cost(self) -&gt; float
    def description(self) -&gt; str</code></pre>

<h3>Wrapping</h3>
<ul>
  <li><code>beverage</code> is any object with <code>cost()</code> and <code>description()</code>: a base drink, an add on, or one of the harness's classes. It is always the wrapped object itself, never a name or a price.</li>
  <li>An add on computes its cost and description from <code>beverage.cost()</code> and <code>beverage.description()</code> each time it is asked.</li>
  <li>An add on never changes the beverage it wraps. After <code>Milk(drink)</code>, <code>drink.cost()</code> is unchanged.</li>
  <li>The same add on may be applied more than once. <code>Mocha(Mocha(HouseBlend()))</code> adds <code>0.45</code> twice.</li>
</ul>

<h3>Order and the discount</h3>
<ul>
  <li>A discount applies to everything it wraps. It does not apply to add ons wrapped around it.</li>
  <li><code>Discount(Whip(Mocha(DarkRoast())), 10)</code> costs <code>(1.05 + 0.45 + 0.35) * 0.9</code>, which is <code>1.665</code>.</li>
  <li><code>Whip(Discount(Mocha(DarkRoast()), 10))</code> costs <code>(1.05 + 0.45) * 0.9 + 0.35</code>, which is <code>1.70</code>.</li>
  <li>Two discounts multiply. Two 50 percent discounts on <code>Espresso()</code> cost <code>1.99 * 0.5 * 0.5</code>, which is <code>0.4975</code>.</li>
</ul>

<h3>Extensibility requirement</h3>
<p>Your add ons must wrap the harness's drink, and the harness's add on must be
able to wrap your drinks and add ons. An add on must use only
<code>cost()</code> and <code>description()</code> on what it wraps, and must
not check its type.</p>

<h3>Espresso(), HouseBlend(), DarkRoast()</h3>
<p>The base drinks. Their constructors take no argument.</p>
<p>Requirements:</p>
<ul>
  <li><code>Espresso</code>: <code>cost()</code> returns <code>1.99</code>, <code>description()</code> returns <code>'Espresso'</code>.</li>
  <li><code>HouseBlend</code>: <code>cost()</code> returns <code>0.89</code>, <code>description()</code> returns <code>'House Blend'</code>.</li>
  <li><code>DarkRoast</code>: <code>cost()</code> returns <code>1.05</code>, <code>description()</code> returns <code>'Dark Roast'</code>.</li>
</ul>

<h3>Milk(beverage), Mocha(beverage), Whip(beverage)</h3>
<p>Add ons with a fixed surcharge. Each constructor takes the beverage it wraps as its only argument.</p>
<p>Requirements:</p>
<ul>
  <li><code>cost()</code> returns <code>beverage.cost()</code> plus the surcharge: <code>0.30</code> for <code>Milk</code>, <code>0.45</code> for <code>Mocha</code>, <code>0.35</code> for <code>Whip</code>.</li>
  <li><code>description()</code> returns <code>beverage.description() + ', ' + label</code>. The label is <code>'Milk'</code>, <code>'Mocha'</code> or <code>'Whip'</code>. For example <code>'Dark Roast, Mocha, Whip'</code>.</li>
</ul>

<h3>Discount(beverage, percent)</h3>
<p>An add on that takes a whole percent, such as <code>10</code> for ten percent.</p>
<p>Requirements:</p>
<ul>
  <li><code>cost()</code> returns <code>beverage.cost() * (1 - percent / 100)</code>.</li>
  <li><code>description()</code> returns <code>beverage.description()</code> followed by <code>', -&lt;percent&gt;%'</code>. For a percent of 10 it appends <code>', -10%'</code>.</li>
  <li>A percent of <code>0</code> leaves the cost unchanged and still appends <code>', -0%'</code>.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li><code>percent</code> is an <code>int</code> from <code>0</code> to <code>100</code>.</li>
  <li>Prices are <code>float</code> dollars.</li>
</ul>

<h3>Important</h3>
<p>The tests print <code>cost()</code> formatted to two decimals with
<code>'%.2f'</code>, and compare <code>description()</code> exactly.</p>
<p><code>cost()</code> must return the unrounded value. Rounding inside an add
on can make a stacked order come out one cent off.</p>

<h3>Example</h3>
<pre><code>drink = Espresso()
drink.cost()          # 1.99
drink.description()   # 'Espresso'

order = Discount(Whip(Mocha(DarkRoast())), 10)
order.cost()          # 1.665, printed as 1.67
order.description()   # 'Dark Roast, Mocha, Whip, -10%'</code></pre>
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
