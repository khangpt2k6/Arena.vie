import type { Problem, TestCase } from '../types'
import referencePython from './shopping-cart.reference.py?raw'
import runnerPython from './shopping-cart.runner.py?raw'
import starterPython from './shopping-cart.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Implement a shopping cart that holds one line per sku. Quantities and
prices change only through the cart's methods.</p>

<p>Implement the following class:</p>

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
<p>A <strong>line</strong> holds a sku, a quantity and a unit price. The cart
has at most one line per sku. Prices are ints in cents, so <code>150</code>
means 1.50.</p>
<p>Lines are kept in the order their sku was first added:</p>
<ul>
  <li>Adding to a sku that already has a line keeps that line in its place.</li>
  <li>A sku that has no line goes on the end.</li>
  <li>A line that is removed completely is gone. If that sku is added again, it gets a new line on the end, not its old place.</li>
</ul>
<p><code>Cart()</code> creates an empty cart.</p>

<h3>Cart.add(sku, quantity, unit_price)</h3>
<p>Add <code>quantity</code> items of <code>sku</code> and return the quantity
the line now holds.</p>
<p>Requirements:</p>
<ul>
  <li>If <code>quantity</code> is <code>0</code> or less, raise <code>ValueError("quantity must be positive")</code>.</li>
  <li>If <code>unit_price</code> is negative, raise <code>ValueError("price must not be negative")</code>. A price of <code>0</code> is allowed.</li>
  <li>The quantity check runs first. <code>add("apple", 0, -5)</code> raises <code>"quantity must be positive"</code>.</li>
  <li>A call that raises changes nothing.</li>
  <li>If the sku has no line, create one with <code>quantity</code> and <code>unit_price</code> at the end of the cart.</li>
  <li>If the sku already has a line, add <code>quantity</code> to it and replace its unit price with <code>unit_price</code>. The new price applies to the whole line.</li>
</ul>

<h3>Cart.remove(sku, quantity)</h3>
<p>Take <code>quantity</code> items of <code>sku</code> off its line and return
the quantity left.</p>
<p>Requirements:</p>
<ul>
  <li>If <code>quantity</code> is <code>0</code> or less, raise <code>ValueError("quantity must be positive")</code>. This check runs before the sku is looked up.</li>
  <li>If the sku has no line, return <code>0</code> and change nothing.</li>
  <li>If <code>quantity</code> is greater than or equal to the line's quantity, delete the line and return <code>0</code>. Removing more than the line holds does not raise.</li>
  <li>Otherwise subtract <code>quantity</code> from the line and return what is left. The unit price does not change.</li>
</ul>

<h3>Queries</h3>
<ul>
  <li><code>quantity(sku)</code> returns the quantity on the sku's line, or <code>0</code> if the sku has no line.</li>
  <li><code>count()</code> returns the sum of the quantities of every line.</li>
  <li><code>subtotal()</code> returns the sum of <code>quantity * unit_price</code> over every line, in cents.</li>
  <li><code>lines()</code> returns one string per line in cart order, each shaped <code>"&lt;sku&gt; x&lt;quantity&gt; @&lt;unit_price&gt;"</code>, for example <code>"apple x3 @150"</code>.</li>
  <li>An empty cart returns <code>[]</code> from <code>lines()</code> and <code>0</code> from <code>quantity</code>, <code>count</code> and <code>subtotal</code>.</li>
</ul>

<h3>Cart.clear()</h3>
<p>Remove every line and return the number of lines removed. Clearing an
empty cart returns <code>0</code>.</p>

<h3>Constraints</h3>
<ul>
  <li><code>quantity</code> and <code>unit_price</code> are ints. There are no floats.</li>
  <li>Skus are non-empty strings with no spaces. They are never parsed.</li>
  <li>A cart holds up to 10,000 lines.</li>
</ul>

<h3>Important</h3>
<ul>
  <li>The tests check the return value of every call, the exact <code>ValueError</code> messages, and the order and text of <code>lines()</code>.</li>
  <li>A line removed down to zero must be deleted, not kept with quantity <code>0</code>. A kept zero line would still appear in <code>lines()</code>, and if the sku were added again it would keep its old place instead of going to the end.</li>
</ul>

<h3>Example</h3>
<pre><code>cart = Cart()

cart.add("apple", 3, 150)   # 3
cart.remove("apple", 1)     # 2
cart.quantity("apple")      # 2
cart.count()                # 2
cart.subtotal()             # 300
cart.lines()                # ["apple x2 @150"]
cart.clear()                # 1</code></pre>
`

export const shoppingCart: Problem = {
  slug: 'shopping-cart',
  title: 'Shopping Cart',
  difficulty: 'Easy',
  budgetMinutes: 20,
  category: 'classic',
  group: 'modelling',
  topics: ['Modelling', 'Encapsulation', 'Integer money', 'Ordering'],
  oopFocus: [
    'Let one class own its data and answer questions about it',
    'Keep the internal shape private so it can change later',
    'Decide what an operation returns, and stick to it',
  ],
  summary:
    'Build a cart that owns its lines, merges repeated skus at the newest price, and keeps its ordering promise.',
  description,
  levels: [],
  hints: [
    'A dict keyed by sku gives you insertion order for free in Python, and it makes every lookup one step instead of a scan.',
    'Validate once, in a small private helper both `add` and `remove` call. Two copies of the same check drift apart.',
    'Deleting the key is what makes a zero line disappear. Leaving it at quantity 0 would show up in `lines()` and in `clear()`.',
    'Nothing outside should be able to reach your lines. Return new strings and new lists, never the structure itself.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>What happens when the same sku is added twice?</strong> Ask. Merging is what people expect; keeping two separate lines is a real alternative and changes everything downstream.</li>
  <li><strong>Which price wins on a merge?</strong> Say the newest, and say why: it is the price the shopper just agreed to. The alternative, keeping the first, means the cart shows a price nobody was quoted.</li>
  <li><strong>Is removing too many an error?</strong> Not here. Clamping to empty is friendlier than an exception, and the return value already tells the caller what happened.</li>
  <li><strong>Does the order of lines matter?</strong> Yes, and this is worth pinning down. If it does not matter, a dict is enough; if it does, saying so is what stops someone swapping in a structure that loses it.</li>
  <li><strong>Money as float or int?</strong> Integer cents. Say it before anyone writes <code>0.1 + 0.2</code>.</li>
</ul>

<h3>What kind of problem is this</h3>
<ul>
  <li>Plain modelling. There is one object, it holds state, and the whole question is which operations it offers and what they promise.</li>
  <li>The interesting part is not the code, it is the contract: merge or not, which price, does order matter, what does removing too much do. Those are decisions, and an interviewer is listening for you to notice they exist.</li>
  <li>Everything the cart holds is private. That is what lets the internal shape change from a dict to a list of line objects later without a single caller noticing.</li>
</ul>

<h3>One validation, two callers</h3>
<pre><code>@staticmethod
def _check(quantity, unit_price=None):
    if quantity &lt;= 0:
        raise ValueError('quantity must be positive')
    if unit_price is None:
        return
    ...</code></pre>
<ul>
  <li><code>add</code> and <code>remove</code> both need the quantity rule, and only <code>add</code> needs the price rule. One helper with an optional second argument beats two helpers that agree today and disagree in a month.</li>
  <li>It raises before touching anything. A rejected call has to leave the cart exactly as it was, and the easiest way to guarantee that is to fail before the first write.</li>
</ul>

<h3>Why the line is deleted, not zeroed</h3>
<pre><code>if quantity &gt;= line[0]:
    del self._lines[sku]
    return 0</code></pre>
<ul>
  <li>A line at quantity 0 is not the same as no line. It would show up in <code>lines()</code> as <code>'apple x0 @150'</code>, it would count toward <code>clear()</code>, and it would keep its old position if the sku came back.</li>
  <li>Deleting the key is also what makes the ordering rule fall out for free: re-adding creates a fresh key, and a fresh key goes on the end.</li>
  <li><code>&gt;=</code> rather than <code>&gt;</code> is what makes removing exactly the whole line delete it too.</li>
</ul>

<h3>The ordering promise</h3>
<ul>
  <li>Python dicts keep insertion order, so adding to an existing line leaves it where it was and a new sku lands at the end. That is exactly the rule, with no bookkeeping.</li>
  <li>Relying on it silently is the mistake. Say in a comment that the order is part of the contract, because the next person to reach for a <code>set</code> or a <code>defaultdict</code> needs to know they cannot.</li>
  <li>If order had to survive a language without ordered dicts, the fix is a list of skus alongside the dict, and then removal has to keep both in step.</li>
</ul>

<h3>Complexity</h3>
<ul>
  <li><code>add</code>, <code>remove</code>, <code>quantity</code>: O(1), one dict lookup.</li>
  <li><code>count</code>, <code>subtotal</code>, <code>lines</code>: O(n) in the number of lines, because each one reads every line.</li>
  <li><code>clear</code>: O(1) as written, because it drops the whole dict rather than deleting keys one at a time.</li>
  <li>If <code>subtotal</code> were called far more often than <code>add</code>, it could be a running total maintained on every write. Worth mentioning as a trade, not doing by reflex: a cached total is a second source of truth.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Returning the internal dict or list from <code>lines()</code>, so a caller can edit the cart without going through it.</li>
  <li>Leaving a zero quantity line in place instead of deleting it.</li>
  <li>Keeping the first price on a merge, so the cart charges a price the shopper never saw.</li>
  <li>Letting a rejected <code>add</code> write half its change before raising.</li>
  <li>Using floats for money.</li>
  <li>Treating <code>remove</code> of an unknown sku as an error, which makes every caller wrap it in a try.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>A line as its own object.</strong> Once a line grows a discount, a tax rate or a note, the pair in a dict stops being enough and <code>Line</code> becomes a class with its own <code>total()</code>.</li>
  <li><strong>Money as a value object.</strong> Integer cents scattered through a cart is how currency bugs start. A <code>Money</code> type carries the currency with the amount.</li>
  <li><strong>Stock limits.</strong> The cart would have to ask something else whether a quantity is available, which is the first collaborator and the first real design decision.</li>
  <li><strong>Discounts.</strong> Percentage off, buy one get one, and a coupon code are three different rules over the same cart, which is Strategy.</li>
  <li><strong>Persistence.</strong> A cart that survives a page reload needs an identity and a serialised form, and suddenly the private dict has to be describable.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./shopping-cart.tests.json').then((module) => module.default as TestCase[]),
}
