import type { Problem, TestCase } from '../types'
import referencePython from './cart-totals.reference.py?raw'
import runnerPython from './cart-totals.runner.py?raw'
import starterPython from './cart-totals.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>The editor holds a complete shopping cart. It runs, but it has two bugs. Fix
both bugs and name them in the <code>BUGS</code> list.</p>

<p>The cart has the following class:</p>

<pre><code>class Cart:
    def __init__(self)
    def add(self, sku, quantity, unit_price) -&gt; int
    def remove(self, sku, quantity) -&gt; int
    def quantity(self, sku) -&gt; int
    def count(self) -&gt; int
    def subtotal(self) -&gt; int
    def lines(self) -&gt; list[str]
    def clear(self) -&gt; int</code></pre>

<h3>Lines</h3>
<p>The cart holds one line per sku. A line has a quantity and a unit price in
cents.</p>
<p>Lines are kept in the order their sku was first added. A sku whose line was
deleted and is added again goes to the end.</p>

<h3>Cart.add(sku, quantity, unit_price)</h3>
<p>Add items to the line for <code>sku</code> and return the quantity now on that
line.</p>
<p>Requirements:</p>
<ul>
  <li>If <code>quantity &lt;= 0</code>, raise <code>ValueError('quantity must be positive')</code>.</li>
  <li>If <code>unit_price &lt; 0</code>, raise <code>ValueError('price must not be negative')</code>.</li>
  <li>The quantity is checked before the price. When an error is raised, the cart is unchanged.</li>
  <li>If there is no line for <code>sku</code>, create one at the end of the cart.</li>
  <li>If the line exists, add <code>quantity</code> to it and set its unit price to <code>unit_price</code>. The line keeps its position.</li>
</ul>

<h3>Cart.remove(sku, quantity)</h3>
<p>Remove items from the line for <code>sku</code> and return the quantity left on
that line.</p>
<p>Requirements:</p>
<ul>
  <li>If <code>quantity &lt;= 0</code>, raise <code>ValueError('quantity must be positive')</code>.</li>
  <li>If there is no line for <code>sku</code>, return <code>0</code>.</li>
  <li>If <code>quantity</code> is greater than or equal to the quantity on the line, delete the line and return <code>0</code>.</li>
  <li>Otherwise subtract <code>quantity</code> from the line and return what is left.</li>
</ul>

<h3>Cart.quantity(sku), Cart.count(), Cart.subtotal()</h3>
<ul>
  <li><code>quantity(sku)</code> returns the quantity on the line for <code>sku</code>, or <code>0</code> if there is no line.</li>
  <li><code>count()</code> returns the total quantity over every line.</li>
  <li><code>subtotal()</code> returns the sum of quantity times unit price over every line, in cents.</li>
</ul>

<h3>Cart.lines()</h3>
<p>Return one string per line, in cart order, formatted as
<code>'&lt;sku&gt; x&lt;quantity&gt; @&lt;unit_price&gt;'</code>, for example
<code>'apple x3 @150'</code>. An empty cart returns an empty list.</p>

<h3>Cart.clear()</h3>
<p>Delete every line and return how many lines were deleted.</p>

<h3>BUGS list</h3>
<p>Fill in the <code>BUGS</code> list at the top of the file, one entry per bug.
Each entry is a tuple of the method name and one line on the root cause. Methods
are written <code>Class.method</code>.</p>

<pre><code>BUGS = [
    ('Cart.add', 'one line on why this was wrong'),
]</code></pre>

<p>The <code>Declare</code> test prints <code>bug &lt;name&gt;</code> for each entry,
sorted by name. The names are judged. The reasons are not compared.</p>

<h3>Constraints</h3>
<ul>
  <li><code>sku</code> is a string with no spaces.</li>
  <li><code>quantity</code> and <code>unit_price</code> are ints.</li>
</ul>

<h3>Important</h3>
<p>The tests check the value returned by every call, every string from
<code>lines()</code>, and the exact message of every <code>ValueError</code>.</p>
<p>Some tests already pass on the starter. They must still pass after the fix.</p>
<p>The two bugs are independent. Each one fails its own tests, and fixing one
does not change the result of the tests that fail because of the other.</p>
<p>Change only the methods that hold a bug. A rewrite of the class is reported as
a rewrite, not a fix.</p>

<h3>Example</h3>
<pre><code>cart = Cart()
cart.add("apple", 3, 150)   # 3
cart.add("pear", 2, 90)     # 2
cart.quantity("apple")      # 3
cart.count()                # 5
cart.subtotal()             # 630
cart.lines()                # ["apple x3 @150", "pear x2 @90"]
cart.remove("pear", 1)      # 1
cart.clear()                # 2
cart.add("plum", 2, 60)     # 2
cart.remove("plum", 1)      # 1</code></pre>
`

export const debugCartTotals: Problem = {
  slug: 'debug-cart-totals',
  title: 'Debug: Cart Totals',
  difficulty: 'Easy',
  budgetMinutes: 20,
  category: 'debug',
  group: 'debugging',
  topics: ['Debugging', 'Encapsulation', 'Collections'],
  oopFocus: [
    'Reading a design you did not write before changing it',
    'Narrowing a failure to one method using the tests that already pass',
    'Noticing that two accessors disagree about the same object',
  ],
  summary: 'A complete shopping cart with two bugs in it. Find them, fix them, and name them.',
  description,
  levels: [],
  hints: [
    'Start with the tests that already pass. They tell you which paths are sound, which narrows where a bug can be hiding.',
    'One bug needs the same sku added twice before it shows. Read add and ask what changes on a line that already exists.',
    'The other bug needs a line removed down to exactly nothing. Read the comparison in remove and count what happens at the boundary.',
    'count() and quantity() both look right while lines() is wrong. A line holding zero would explain all three at once.',
  ],
  editorial: `
<p>Two bugs, one per public method, and they do not interact.</p>

<h3>Cart.add</h3>
<p>Adding to an existing line updated the quantity and forgot the price. Nothing
breaks until the same sku is added twice at two different prices, which is why
every single-add test stays green. The rule the statement gives is that the
newest price applies to the whole line, so the reprice is not an extra: it is the
behaviour.</p>

<h3>Cart.remove</h3>
<p>The boundary. <code>quantity &gt; line[0]</code> drops the line only when the
caller asks for more than it holds, so asking for exactly what it holds leaves a
line at quantity 0 behind. The reason this is worth planting is what it does to
the other accessors: <code>count()</code> sums zero and stays right,
<code>quantity()</code> reads the zero off the ghost and stays right, and only
<code>lines()</code> ever says anything is wrong. A bug that one window sees and
three others do not is the normal case in real code, not the exception.</p>

<h3>Why nothing was masked here</h3>
<p>These two sit in different methods and fail on different inputs, so fixing one
moves exactly the tests it owns and leaves the rest where they were. That is not
how it usually goes. Debug: LRU Eviction is the same round with three bugs that
share a code path, where fixing one can leave a test just as red as it was.</p>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./cart-totals.tests.json').then((module) => module.default as TestCase[]),
}
