import type { Problem, TestCase } from '../types'
import cases from './decorator-coffee-order.tests.json'
import referencePython from './decorator-coffee-order.reference.py?raw'
import runnerPython from './decorator-coffee-order.runner.py?raw'
import starterPython from './decorator-coffee-order.starter.py?raw'

const description = `
<p>A coffee shop sells three drinks and lets a customer stack any number of add ons on top. Modelling that with one class per combination explodes immediately. The Decorator pattern solves it by making an add on the same shape as a drink, so an add on can wrap a drink or another add on without noticing the difference.</p>

<h3>The contract</h3>
<p>Everything in this problem answers two questions, <code>cost()</code> and <code>description()</code>. That is the whole interface.</p>

<h3>Three base drinks</h3>
<ul>
  <li><code>Espresso()</code> costs 1.99 and describes itself as <code>Espresso</code>.</li>
  <li><code>HouseBlend()</code> costs 0.89 and describes itself as <code>House Blend</code>.</li>
  <li><code>DarkRoast()</code> costs 1.05 and describes itself as <code>Dark Roast</code>.</li>
</ul>

<h3>Four add ons</h3>
<p>Each one takes the beverage it wraps as its only positional argument, adds to the cost, and appends <code>, Label</code> to the description.</p>
<ul>
  <li><code>Milk(beverage)</code> adds 0.30, label <code>Milk</code>.</li>
  <li><code>Mocha(beverage)</code> adds 0.45, label <code>Mocha</code>.</li>
  <li><code>Whip(beverage)</code> adds 0.35, label <code>Whip</code>.</li>
  <li><code>Discount(beverage, percent)</code> multiplies the cost by <code>1 - percent / 100</code> and appends <code>, -10%</code> for a percent of 10.</li>
</ul>
<p>The same add on may be applied more than once, and every wrapper must leave the object underneath it untouched.</p>

<h3>Why the discount is here</h3>
<p>Milk and mocha commute, so an additive add on hides ordering mistakes. A discount does not. <code>Discount(Whip(drink), 10)</code> and <code>Whip(Discount(drink, 10))</code> are different prices, and the tests check both.</p>

<h3>The deciding requirement</h3>
<p>The judge brings its own add on class and its own base drink. Neither inherits from anything you wrote. Your add ons have to wrap the judge's drink, and the judge's add on has to wrap yours. Any type check inside a wrapper fails those cases.</p>
`

export const decoratorCoffeeOrder: Problem = {
  slug: 'decorator-coffee-order',
  title: 'Decorator: Coffee Order',
  difficulty: 'Easy',
  category: 'pattern',
  topics: ['Decorator', 'Composition', 'Open closed'],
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
<p>Three drinks and four add ons is 3 times 2 to the fourth, or 48 combinations. Writing one class per combination is the trap. Decorator turns it into 7 classes.</p>
<h3>The one idea</h3>
<p>A wrapper is a beverage that holds a beverage. Because it satisfies the same interface, nothing above it can tell how deep the stack goes. <code>cost()</code> recurses down the chain, adds its own bit, and hands the number back up.</p>
<h3>Where the duplication goes</h3>
<p>Milk, Mocha and Whip differ only in a label and a number. Put the wrapping in a <code>Condiment</code> base and let each subclass be two class attributes. That is the whole body of three classes.</p>
<h3>Order is real</h3>
<p>Additive add ons commute, which is exactly why the discount is in the spec. <code>Discount(Whip(x), 10)</code> discounts the whip, <code>Whip(Discount(x, 10))</code> does not. The nesting order is the pricing rule, so build it in the order the customer asked for.</p>
<h3>Common traps</h3>
<ul>
  <li>Mutating the wrapped drink instead of holding it. The tests read the inner drink after wrapping.</li>
  <li>Type checking what you wrap. The judge's drink is not any class you know.</li>
  <li>Keeping a list of add ons inside the base drink. That is a different design, and it puts knowledge of every add on into the drink.</li>
  <li>Rounding inside <code>cost()</code>. Stacked discounts drift if you round early. Round only when printing.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  tests: cases as TestCase[],
}
