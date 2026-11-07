import type { Problem, TestCase } from '../types'
import referencePython from './shopping-cart.reference.py?raw'
import runnerPython from './shopping-cart.runner.py?raw'
import starterPython from './shopping-cart.starter.py?raw'

const description = `
<h3>The idea</h3>
<p>The cart on a shopping site. The shopper adds items, takes some back out,
and looks at what is in the cart and what it costs. Each product has a
<strong>sku</strong>, a short code that names it, like <code>apple</code>. You
build the cart as one class that owns its contents.</p>

<p>This problem has two parts, like the real interview. Part 1 is the basic
cart. Part 2 is the follow-up the interviewer asks next, and it opens once
Part 1 passes.</p>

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
<p>A <strong>line</strong> is one row in the cart: a sku, a quantity and a unit
price. The cart has at most one line per sku. Prices are ints in cents, so
<code>150</code> means 1.50.</p>
<p>Lines stay in the order their sku was first added:</p>
<ul>
  <li>Adding more of a sku that already has a line keeps that line where it is.</li>
  <li>A sku with no line gets a new line at the end.</li>
  <li>A line removed completely is gone. If that sku is added again, it gets a new line at the end, not its old place.</li>
</ul>

<h3>Rules for every part</h3>
<ul>
  <li>Quantities and prices are ints. There are no floats.</li>
  <li>Skus are non-empty strings with no spaces.</li>
  <li>A cart holds up to 10,000 lines.</li>
  <li>The tests check every return value, the exact <code>ValueError</code> messages, and the order and text of <code>lines()</code>.</li>
</ul>
`

export const shoppingCart: Problem = {
  slug: 'shopping-cart',
  title: 'Shopping Cart',
  difficulty: 'Easy',
  budgetMinutes: 25,
  category: 'classic',
  group: 'modelling',
  topics: ['Modelling', 'Encapsulation', 'Integer money', 'Ordering'],
  oopFocus: [
    'Let one class own its data and answer questions about it',
    'Keep the internal shape private so it can change later',
    'Keep a pricing rule apart from the data it prices',
  ],
  summary:
    'Build a cart that owns its lines, merges repeated skus at the newest price, and keeps its order, then add buy x get y free deals.',
  description,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'The cart',
      goal: 'add, remove and the queries',
      description: 'Add and remove items, and answer what the cart holds and costs.',
      statement: `
<h3>Part 1: the cart</h3>
<p>Build the cart. <code>Cart()</code> starts empty.</p>

<h3>add(sku, quantity, unit_price)</h3>
<p>Put <code>quantity</code> items of <code>sku</code> in the cart. Return the
quantity that line holds now.</p>
<ul>
  <li>No line for the sku yet: make one at the end.</li>
  <li>The sku already has a line: add to its quantity, and the line takes the new <code>unit_price</code>. The new price applies to the whole line.</li>
  <li><code>quantity</code> is 0 or less: raise <code>ValueError("quantity must be positive")</code>.</li>
  <li><code>unit_price</code> is negative: raise <code>ValueError("price must not be negative")</code>. A price of 0 is fine.</li>
  <li>Check the quantity first. <code>add("apple", 0, -5)</code> raises <code>"quantity must be positive"</code>.</li>
  <li>A call that raises changes nothing.</li>
</ul>

<h3>remove(sku, quantity)</h3>
<p>Take <code>quantity</code> items of <code>sku</code> out. Return the quantity
left on that line.</p>
<ul>
  <li><code>quantity</code> is 0 or less: raise <code>ValueError("quantity must be positive")</code>, before looking at the sku.</li>
  <li>The sku has no line: return 0 and change nothing.</li>
  <li>Taking out as many as the line holds, or more: delete the line and return 0. It does not raise.</li>
  <li>Otherwise lower the quantity and return what is left. The price stays the same.</li>
</ul>

<h3>Questions about the cart</h3>
<ul>
  <li><code>quantity(sku)</code>: the quantity on that sku's line, or 0 if it has no line.</li>
  <li><code>count()</code>: how many items are in the cart, the sum of every line's quantity.</li>
  <li><code>subtotal()</code>: the sum of <code>quantity * unit_price</code> over every line, in cents.</li>
  <li><code>lines()</code>: one string per line, in cart order, shaped <code>"&lt;sku&gt; x&lt;quantity&gt; @&lt;unit_price&gt;"</code>. For example <code>"apple x3 @150"</code>.</li>
  <li>An empty cart gives <code>[]</code> from <code>lines()</code> and 0 from the others.</li>
  <li>Asking changes nothing.</li>
</ul>

<h3>clear()</h3>
<p>Remove every line. Return how many lines were removed. An empty cart returns
0.</p>

<h3>Watch out</h3>
<p>A line taken down to zero must be deleted, not kept at quantity 0. A zero
line would still show in <code>lines()</code>, and if the sku came back it
would keep its old place instead of going to the end.</p>

<h3>Example</h3>
<pre><code>cart = Cart()
cart.add("apple", 3, 150)   # 3
cart.remove("apple", 1)     # 2
cart.quantity("apple")      # 2
cart.count()                # 2
cart.subtotal()             # 300
cart.lines()                # ["apple x2 @150"]
cart.clear()                # 1</code></pre>
`,
    },
    {
      level: 2,
      minutes: 10,
      title: 'Deals',
      goal: 'Buy x, get y free',
      description: 'The follow-up: a deal rule, and the total after deals.',
      statement: `
<h3>Part 2: deals</h3>
<p>The interviewer's follow-up: "The store runs deals like 'buy 2, get 1 free'.
Let the cart take a deal for a sku, and tell me the total after deals."</p>
<p>Add two methods:</p>

<pre><code>def add_deal(self, sku, buy, free) -&gt; None
def total(self) -&gt; int</code></pre>

<h3>What changes</h3>
<ul>
  <li><code>add_deal(sku, buy, free)</code> means "buy <code>buy</code>, get <code>free</code> more free" on that sku. Return nothing.</li>
  <li>The deal works in groups of <code>buy + free</code> items. In each full group, <code>free</code> items cost nothing. Items left over that do not fill a group are paid in full.</li>
  <li>So a line with a deal gets <code>(quantity // (buy + free)) * free</code> free items, and each one saves the line's unit price.</li>
  <li>A sku has at most one deal. A new <code>add_deal</code> for the same sku replaces the old one.</li>
  <li>A deal belongs to the sku, not to a line. It can be added before the sku is in the cart, and it stays after the line is removed or the cart is cleared.</li>
  <li><code>total()</code> returns <code>subtotal()</code> minus what every deal saves, in cents.</li>
  <li>Nothing else changes. <code>subtotal()</code> is still the price before deals, and <code>lines()</code> looks the same.</li>
  <li><code>buy</code> and <code>free</code> are ints, 1 or more.</li>
</ul>

<h3>Why this is harder</h3>
<p>In Part 1 a line's cost is just quantity times price, and the subtotal is one
sum. A deal is a separate rule that has to be applied to whatever the line holds
right now. If you work out the discount when an item is added and store it on
the line, the next add, remove or price change makes it wrong. And since a deal
can exist with no line at all, it cannot live inside the line.</p>

<h3>Example</h3>
<pre><code>cart = Cart()
cart.add_deal("apple", 2, 1)   # buy 2, get 1 free
cart.add("apple", 5, 100)      # 5
cart.subtotal()                # 500
cart.total()                   # 400, one full group of 3, so 1 apple is free
cart.add("apple", 1, 100)      # 6
cart.total()                   # 400, two full groups, so 2 apples are free
cart.add("bread", 2, 250)      # 2
cart.total()                   # 900, bread has no deal</code></pre>
`,
    },
  ],
  hints: [
    'Part 1: a dict keyed by sku keeps insertion order for free in Python, and every lookup is one step instead of a scan.',
    'Validate once, in a small private helper both add and remove call. Two copies of the same check drift apart.',
    'Deleting the key is what makes a zero line disappear. Leaving it at quantity 0 would show up in lines() and in clear().',
    'Nothing outside should be able to reach your lines. Return new strings and new lists, never the structure itself.',
    'Part 2: keep deals in their own dict keyed by sku, apart from the lines. Then a deal can exist before its line, and survive the line being removed.',
    'Part 2: work out the saving inside total, from the line as it is right now. Full groups are quantity // (buy + free), and each group gives free items.',
  ],
  editorial: `
<h3>Part 1: one class that owns its lines</h3>
<p>This is plain modelling. There is one object, it holds state, and the whole
question is which operations it offers and what they promise. Before writing
code, an interviewer wants to hear you notice the decisions:</p>
<ul>
  <li><strong>Same sku twice?</strong> Merge into one line. Two separate lines is a real alternative, and it changes everything after it.</li>
  <li><strong>Which price wins on a merge?</strong> The newest, since it is the price the shopper just saw.</li>
  <li><strong>Removing too many?</strong> Not an error. Empty the line, and the return value tells the caller what happened.</li>
  <li><strong>Money as float or int?</strong> Integer cents. Say it before anyone writes <code>0.1 + 0.2</code>.</li>
</ul>

<pre><code>@staticmethod
def _check(quantity, unit_price=None):
    if quantity &lt;= 0:
        raise ValueError('quantity must be positive')
    if unit_price is None:
        return
    if unit_price &lt; 0:
        raise ValueError('price must not be negative')</code></pre>
<p><code>add</code> and <code>remove</code> both need the quantity rule, and only
<code>add</code> needs the price rule, so one helper takes an optional price. It
raises before touching anything, which is the easy way to make a rejected call
leave the cart exactly as it was.</p>

<pre><code>if quantity &gt;= line[0]:
    del self._lines[sku]
    return 0</code></pre>
<ul>
  <li>A line at quantity 0 is not the same as no line. It would show up in <code>lines()</code> as <code>'apple x0 @150'</code>, count toward <code>clear()</code>, and keep its old place if the sku came back.</li>
  <li>Deleting the key also gives the ordering rule for free: re-adding makes a fresh key, and a fresh key goes on the end.</li>
  <li><code>&gt;=</code> rather than <code>&gt;</code> is what makes removing exactly the whole line delete it too.</li>
</ul>
<p>Python dicts keep insertion order, so adding to an existing line leaves it
where it was and a new sku lands at the end. Say in a comment that the order is
part of the contract, so nobody swaps in a <code>set</code> later.</p>
<p>The traps:</p>
<ul>
  <li>Returning the internal dict or list from <code>lines()</code>, so a caller can edit the cart without going through it.</li>
  <li>Leaving a zero quantity line in place instead of deleting it.</li>
  <li>Keeping the first price on a merge.</li>
  <li>Letting a rejected <code>add</code> write half its change before raising.</li>
  <li>Treating <code>remove</code> of an unknown sku as an error.</li>
</ul>

<h3>Part 2: a deal is a rule, not part of a line</h3>
<p>The follow-up breaks the idea that a line's cost is quantity times price. The
deal has to be stored somewhere, and the line is the wrong place: a deal can be
added before its sku is in the cart, and it has to survive the line being
removed. So deals get their own dict, and each one is a tiny object that knows
one thing: how much it saves on a given quantity and price.</p>

<pre><code>class Deal:
    def saving(self, quantity, unit_price):
        groups = quantity // (self._buy + self._free)
        return groups * self._free * unit_price

def total(self):
    saved = sum(
        deal.saving(*self._lines[sku])
        for sku, deal in self._deals.items()
        if sku in self._lines
    )
    return self.subtotal() - saved</code></pre>
<ul>
  <li>The saving is worked out when <code>total</code> is asked, from the line as it is now. Nothing is stored that could go stale after an add, a remove or a new price.</li>
  <li><code>subtotal</code> does not change at all. The deal is layered on top of it, which is why both numbers stay easy to check.</li>
  <li>Putting the rule in its own class is the start of the Strategy pattern. A "10% off" or a "spend 50, save 5" deal would be another class with the same <code>saving</code> method, and <code>total</code> would not change.</li>
  <li>The common mistake is storing a discounted price on the line when the item is added. The next add reprices the whole line, and the discount is then wrong.</li>
</ul>

<h3>What else they might ask</h3>
<ul>
  <li><strong>A line as its own object.</strong> Once a line grows a tax rate or a note, the pair in a dict stops being enough and <code>Line</code> becomes a class.</li>
  <li><strong>Money as a value object.</strong> A <code>Money</code> type carries the currency with the amount, which stops currency bugs.</li>
  <li><strong>Stock limits.</strong> The cart would have to ask something else whether a quantity is available, which is its first collaborator.</li>
  <li><strong>Deals that stack.</strong> Two deals on one sku, or a cart wide coupon on top, means deciding an order. Say which one applies first and why.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./shopping-cart.tests.json').then((module) => module.default as TestCase[]),
}
