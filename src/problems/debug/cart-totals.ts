import type { Problem, TestCase } from '../types'
import referencePython from './cart-totals.reference.py?raw'
import runnerPython from './cart-totals.runner.py?raw'
import starterPython from './cart-totals.starter.py?raw'

const description = `
<p>This editor already holds a complete shopping cart. It runs, and it is wrong.</p>

<p>Two bugs are planted in it. Some of the tests pass right now and have to keep
passing, which is the part that makes this harder than writing the class from
scratch: the fix must not break what already works.</p>

<h3>What the cart is supposed to do</h3>
<pre><code>add(sku, qty, price) -&gt; the quantity now held. An existing line takes the new price.
remove(sku, qty)     -&gt; what is left on the line, or 0 once the line is gone.
quantity(sku)        -&gt; how many of that sku, or 0.
count()              -&gt; total items across every line.
subtotal()           -&gt; total price in cents.
lines()              -&gt; one string per line, shaped 'apple x3 @150'.
clear()              -&gt; empty the cart, return how many lines were dropped.</code></pre>

<h3>Also name them</h3>
<p>Fixing the code is half of it. Fill in the <code>BUGS</code> list at the top of
the file, one entry per bug, as a tuple of the method name and one line on the
root cause. Methods are written <code>Class.method</code>. The
<code>Declare</code> test reads that list back, and the names are judged.</p>

<pre><code>BUGS = [
    ('Cart.add', 'one line on why this was wrong'),
]</code></pre>

<p class="note">The reasons are never compared against anything. They are there
because naming a bug is the thing a debugging round is actually asking for.</p>

<h3>These two do not hide each other</h3>
<p>Both bugs fail on their own inputs and neither masks the other. Fix one and
the tests it owns go green, on their own. That is what makes this the easy end of
the track, so use it to practise the habit: change one thing, run, read the
failure, then change the next thing.</p>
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
