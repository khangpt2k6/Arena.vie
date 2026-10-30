import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './stripe-shipping-cost.leetcode.json'
import referenceJavaScript from './stripe-shipping-cost.reference.js?raw'
import referencePython from './stripe-shipping-cost.reference.py?raw'
import starterJavaScript from './stripe-shipping-cost.starter.js?raw'
import starterPython from './stripe-shipping-cost.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>A shop ships orders of identical units to many destinations. You are given
its shipping rates as a list of rows, <code>rates</code>. Every row starts
with a destination code, then the kind of row, then numbers:</p>
<ul>
  <li><code>"US,unit,500"</code>: every unit shipped to US costs 500.</li>
  <li><code>"US,tier,10,500"</code>: units up to and including unit 10 cost 500 each (level 2).</li>
  <li><code>"US,tier,*,300"</code>: the last tier, with no upper end (level 2).</li>
  <li><code>"US,base,5,2000"</code>: a flat 2000 pays for units 1 to 5 together (level 3).</li>
</ul>
<p>All amounts are whole cents. Rows have no spaces. Destination codes are
matched exactly, case included: a row for <code>USA</code> says nothing about
<code>US</code>.</p>
<p>Implement <code>calculateShipping(rates, destination, quantity)</code>.
Return the cost of shipping <code>quantity</code> units to
<code>destination</code>.</p>
<ul>
  <li>If no row names <code>destination</code>, return <code>-1</code>, whatever the quantity.</li>
  <li>Otherwise, if <code>quantity</code> is 0 or negative, return <code>0</code>.</li>
</ul>
<p>The signature never changes. Each level adds a kind of row to price.</p>
`

const source = `
<p>A Stripe Software Engineer Intern candidate in Seattle (Glassdoor review
RVW102579691, January 2026, on page 3 of the
<a href="https://www.glassdoor.com/Interview/Stripe-Software-Engineer-Intern-Interview-Questions-EI_IE671932.0,6_KO7,31_IP3.htm" target="_blank" rel="noreferrer">Glassdoor intern interview list</a>)
says the first round was a shipping cost calculation and that they got
through two of its parts. A 1point3acres thread,
<a href="https://www.1point3acres.com/interview/thread/1100528" target="_blank" rel="noreferrer">thread 1100528</a>,
is an internship phone screen on a shipping cost problem, solved in Python.
Its body is locked, so only the title and summary were read.</p>
<p>The three levels follow PracHub's
<a href="https://prachub.com/interview-questions/implement-tiered-shipping-calculator" target="_blank" rel="noreferrer">tiered shipping calculator</a>,
a Stripe Software Engineer technical screen question: a flat price per unit,
then graduated tiers with an inclusive upper bound where each tier prices
only its own units, then a flat charge for the first n units with tiers from
unit n + 1. PracHub returns null for an unknown destination and 0 for a
quantity of 0 or less. Its config is an object keyed by destination. The
judge here passes strings and lists, so the config arrives as rows, and
unknown destinations return -1. Those two changes, cents instead of floats,
and the rule that tier bounds count units from the start of the order (so a
tier that ends inside the base prices nothing) are this version's choices.
Ask about each of them in the real round.</p>
<p>Other Stripe reports have a different shipping question, a cost to send
packages between countries with an intermediate stop. That one is
<em>Shipping Routes</em> on this site.</p>
`

export const stripeShippingCost: Problem = {
  slug: 'stripe-shipping-cost',
  title: 'Tiered Shipping Cost',
  difficulty: 'Medium',
  budgetMinutes: 40,
  companies: ['stripe'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Parsing', 'Simulation', 'Math', 'Off-by-one'],
  oopFocus: [
    'Parse the rows into one shape per destination before pricing anything',
    'Price a range of units at once instead of walking unit by unit',
    'Keep a running "units already paid for" so every pricing rule starts where the last one stopped',
  ],
  summary:
    'Stripe\'s intern shipping round: price an order from rate rows, first a flat unit price, then graduated tiers, then a flat base for the first n units with tiers after it.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 10,
      title: 'A flat price per unit',
      goal: 'Find the destination, handle the two special cases, multiply',
      description: 'Every destination has one unit row.',
      statement: `
<p>In this level, every destination has exactly one row,
<code>"&lt;destination&gt;,unit,&lt;price&gt;"</code>. Shipping
<code>quantity</code> units costs <code>price * quantity</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>0 &lt;= rates.length &lt;= 1000</code></li>
  <li><code>-10<sup>9</sup> &lt;= quantity &lt;= 10<sup>9</sup></code></li>
  <li><code>0 &lt;= price &lt;= 10<sup>6</sup></code></li>
  <li>Destination codes are 1 to 5 letters, and no destination has two unit rows.</li>
</ul>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'Graduated tiers',
      goal: 'Price each tier only for the units that fall inside it',
      description: 'A destination can now be priced by tiers instead of one unit price.',
      statement: `
<p>A destination now has either one unit row, or one or more tier rows
<code>"&lt;destination&gt;,tier,&lt;upTo&gt;,&lt;price&gt;"</code>. All level 1
rules still apply.</p>
<ul>
  <li>A tier covers the units after the previous tier's <code>upTo</code>, up to and including its own. The first tier starts at unit 1.</li>
  <li>Each unit is charged the price of the tier it falls in. So with tiers <code>10 at 500</code> and <code>* at 300</code>, 12 units cost <code>10 * 500 + 2 * 300</code>, not <code>12 * 300</code>.</li>
  <li>A destination's tier rows appear in increasing order of <code>upTo</code>. The last one has <code>upTo</code> equal to <code>*</code>, with no upper end. Rows of different destinations may be interleaved.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>A destination has at most 100 tiers, and every <code>upTo</code> other than <code>*</code> is between 1 and <code>10<sup>9</sup></code>.</li>
  <li><code>quantity</code> can be <code>10<sup>9</sup></code>. Pricing unit by unit times out.</li>
</ul>
`,
    },
    {
      level: 3,
      minutes: 15,
      title: 'A flat base, then tiers',
      goal: 'Charge a block of units once, then start the tiers one unit after it',
      description: 'A tiered destination can now have a flat base for its first units.',
      statement: `
<p>A tiered destination can also have one base row
<code>"&lt;destination&gt;,base,&lt;n&gt;,&lt;amount&gt;"</code>, anywhere among
its rows.</p>
<ul>
  <li>Any quantity from 1 to <code>n</code> costs <code>amount</code>, once.</li>
  <li>A larger quantity costs <code>amount</code> for units 1 to <code>n</code>, plus the tier price of every unit from <code>n + 1</code> on.</li>
  <li>Tier <code>upTo</code> values still count units from the start of the order. A tier that ends at or before <code>n</code> prices nothing, and a tier that straddles <code>n</code> prices only its units after <code>n</code>.</li>
  <li>Destinations with only a unit row, or only tiers, are priced as before.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= n &lt;= 10<sup>9</sup></code> and <code>0 &lt;= amount &lt;= 10<sup>6</sup></code></li>
  <li>A destination with a base row always has tier rows, ending with <code>*</code>.</li>
</ul>
`,
    },
  ],
  hints: [
    'Collect the rows of the one destination you were asked about first: its unit price, its base, its tiers. Then decide "unknown", "0", or price it.',
    'Check the unknown destination before the quantity. An unknown destination is -1 even for quantity 0.',
    'For tiers, keep lower, the previous tier\'s upTo. The units in a tier are lower + 1 through min(upTo, quantity), so the count is min(upTo, quantity) - lower when that is positive.',
    'Treat * as quantity. Then the last tier needs no special case beyond that.',
    'For the base, the units already paid for are 1..n. Start every tier at max(lower, n) instead of lower, and the off-by-one at n + 1 goes away.',
  ],
  editorial: `
<h3>Clarify first</h3>
<ul>
  <li><strong>Money type.</strong> Cents as integers. A float total for 10<sup>9</sup> units collects rounding error.</li>
  <li><strong>Unknown destination and zero quantity.</strong> Which wins? Here the unknown destination does.</li>
  <li><strong>Inclusive or exclusive <code>upTo</code>?</strong> Inclusive. Unit 10 of a tier ending at 10 is in that tier.</li>
  <li><strong>Graduated or all-units?</strong> Graduated: each tier prices only its own units. Some carriers price the whole order at the tier the quantity lands in, so ask.</li>
</ul>

<h3>Level 1</h3>
<p>Scan the rows once, keep the one for the destination, then apply the two
special cases in order:</p>
<pre><code>if not found:
    return -1
if quantity &lt;= 0:
    return 0
return unit * quantity</code></pre>

<h3>Level 2: count the units in each tier</h3>
<p>A tier covers units <code>lower + 1</code> to <code>upTo</code>, where
<code>lower</code> is the previous tier's <code>upTo</code>. Only the part
below <code>quantity</code> is shipped:</p>
<pre><code>total, lower = 0, 0
for up_to, price in tiers:
    upper = quantity if up_to is None else min(up_to, quantity)
    if upper &gt; lower:
        total += (upper - lower) * price
    if up_to is None or up_to &gt;= quantity:
        break
    lower = up_to</code></pre>
<p>It is <code>O(tiers)</code> however large the quantity. A loop over the
units is <code>O(quantity)</code> and times out on the billion unit
cases.</p>

<h3>Level 3: a base is units already paid for</h3>
<p>The base row pays for units 1 to <code>n</code>. Call that number
<code>priced</code>. If the quantity fits inside it, the answer is the base
amount. Otherwise every tier starts at <code>max(lower, priced)</code>
instead of <code>lower</code>:</p>
<pre><code>first = max(lower, priced)
if upper &gt; first:
    total += (upper - first) * price</code></pre>
<p>That one change handles all three positions a tier can have relative to
the base: entirely inside it (nothing to add), straddling it (only the units
after <code>n</code>), and entirely after it (as in level 2). Level 2 is the
case <code>priced = 0</code>, so one loop serves both levels.</p>

<h3>Common traps</h3>
<ul>
  <li>Multiplying the whole quantity by the price of the last tier reached. That is the all-units model, not this one.</li>
  <li>Charging unit <code>n</code> twice, once in the base and once in the first tier, or skipping unit <code>n + 1</code>.</li>
  <li>Returning 0 for an unknown destination with quantity 0.</li>
  <li>Matching codes by prefix or ignoring case. <code>USA</code> is not <code>US</code>.</li>
  <li>Looping over units. Fine for the examples, a timeout at 10<sup>9</sup>.</li>
</ul>

<h3>Follow-ups</h3>
<ul>
  <li><strong>Several products per order, each with its own rates.</strong> Price each line item with this function and add them up.</li>
  <li><strong>Tiers given out of order.</strong> Sort a destination's tiers by <code>upTo</code> with <code>*</code> last before pricing.</li>
  <li><strong>A new pricing model next quarter.</strong> Parse each destination into a small object with a <code>price(quantity)</code> method, so a new model is a new class rather than another branch.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./stripe-shipping-cost.tests.json').then((module) => module.default as TestCase[]),
}
