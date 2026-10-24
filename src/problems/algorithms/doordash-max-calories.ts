import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './doordash-max-calories.leetcode.json'
import referenceJavaScript from './doordash-max-calories.reference.js?raw'
import referencePython from './doordash-max-calories.reference.py?raw'
import starterJavaScript from './doordash-max-calories.starter.js?raw'
import starterPython from './doordash-max-calories.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>You are ordering food on DoorDash with a fixed budget, and you want as
many calories as the budget can buy. Item <code>i</code> on the menu has
<code>calories[i]</code> calories and costs <code>prices[i]</code> dollars.
Prices and the budget are dollar amounts with at most two decimal places,
given as floating point numbers, for example <code>1.25</code> for
$1.25.</p>
<p>Each level adds one method to <code>class Solution</code> in Python, or
one function in JavaScript.</p>
`

const source = `
<p>A DoorDash phone screen question reported three times. A candidate posted
it on
<a href="https://leetcode.com/discuss/post/4703815/" target="_blank" rel="noreferrer">LeetCode Discuss</a>
in February 2024 with a two item example and a $31 budget. An E4 candidate
named the same task, most calories within a dollar budget, in
<a href="https://leetcode.com/discuss/post/6637658/" target="_blank" rel="noreferrer">April 2025</a>.
In
<a href="https://leetcode.com/discuss/post/7246312/" target="_blank" rel="noreferrer">October 2025</a>
another candidate posted the Java stub they worked in, with prices and the
budget as doubles and one test case. Level 1 sample 1 is that test case, and
level 2 sample 1 is the 2024 example.</p>
<p>The 2024 post says items can be bought more than once, but its own answer
only holds if each item is bought once. So level 1 is each item at most
once, which matches both posted answers, and level 2 is the unlimited
reading. Ask which one the interviewer means. None of these reports is from an intern; an SF intern in
<a href="https://www.glassdoor.com/Interview/DoorDash-Interview-E813073-RVW83253268.htm" target="_blank" rel="noreferrer">January 2024</a>
reported dynamic programming and graph questions without naming them.</p>
`

export const doordashMaxCalories: Problem = {
  slug: 'doordash-max-calories',
  title: 'Max Calories on a Budget',
  difficulty: 'Medium',
  budgetMinutes: 35,
  companies: ['doordash'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Dynamic programming', 'Knapsack', 'Floating point'],
  oopFocus: [
    'Convert dollars to whole cents by rounding before anything else',
    'Index the table by budget in cents, not by item combinations',
    'Choose the loop direction that says "once" or "any number of times"',
  ],
  summary:
    'Most calories a dollar budget can buy, first with each menu item at most once (0/1 knapsack), then with repeats allowed, with prices that floating point turns into the wrong number of cents.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 20,
      title: 'Each item once',
      goal: '0/1 knapsack over cents',
      description: 'The question as posted: buy each item at most once.',
      statement: `
<p>Choose a set of menu items, each one at most once, whose total price is
at most <code>budget</code>. Return the largest total calories such a set
can have. Buying nothing is allowed and gives 0.</p>
<ul>
  <li>Amounts are exact to the cent: an item at <code>1.15</code> does not fit in a budget of <code>1.14</code>, and two items at <code>2.10</code> and <code>2.25</code> fit exactly in <code>4.35</code>.</li>
  <li>The same dish may appear twice on the menu; those are two separate items.</li>
</ul>
<p>Write <code>maxCalories(calories, prices, budget)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>0 &lt;= n &lt;= 100</code>, where <code>n = calories.length = prices.length</code></li>
  <li><code>0 &lt;= calories[i] &lt;= 5000</code></li>
  <li><code>0.01 &lt;= prices[i] &lt;= 100.00</code> and <code>0 &lt;= budget &lt;= 100.00</code>, each with at most two decimal places.</li>
</ul>
<p><strong>Follow-up:</strong> trying every subset is 2<sup>100</sup> on the
hidden cases. Can you make it O(n * budget in cents)?</p>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'Repeats allowed',
      goal: 'Unbounded knapsack, one loop turned around',
      description: 'The 2024 wording: you can buy an item more than once.',
      statement: `
<p>Same menu and budget, but now you may buy any item as many times as you
like. Return the largest total calories within the budget.</p>
<p>Write <code>maxCaloriesUnlimited(calories, prices, budget)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong> the same as level 1.</p>
`,
    },
  ],
  hints: [
    'Turn every price and the budget into whole cents first. Use round, not int or a cast: 4.35 * 100 is 434.99999999999994 in floating point.',
    'Sorting by calories per dollar and buying greedily is wrong. Calories [90, 150, 170] at $8, $15 and $22 with $37 is the counterexample.',
    'Let best[b] be the most calories you can get for at most b cents. Start it at all zeros, then fold in one item at a time.',
    'For an item costing c cents with v calories: best[b] = max(best[b], best[b - c] + v).',
    'Level 1: walk b from the budget down to c. Then best[b - c] still describes the items before this one, so the item is used at most once.',
    'Level 2: walk b from c up to the budget. Now best[b - c] may already include this item, which is what buying another copy means.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Once or many times?</strong> The posts disagree with themselves, so ask. Level 1 is once, level 2 is many.</li>
  <li><strong>Can prices have fractions of a cent?</strong> No, at most two decimal places. That is what makes cents safe as integers.</li>
  <li><strong>Does the budget have to be spent exactly?</strong> No, at most the budget.</li>
  <li><strong>How big is the budget?</strong> Up to $100.00, so 10,000 cents. That size is what decides whether a table over the budget is affordable.</li>
</ul>

<h3>Money first: cents, rounded</h3>
<p>Doubles cannot hold most decimal fractions exactly. <code>1.15 * 100</code>
is <code>114.99999999999999</code> and <code>4.35 * 100</code> is
<code>434.99999999999994</code>. Truncating with <code>int()</code> or a
<code>(int)</code> cast turns those into 114 and 434, which makes a $1.15
item fit in $1.14 and two items worth exactly $4.35 not fit in $4.35. Round
to the nearest cent instead: <code>round(x * 100)</code> in Python,
<code>Math.round(x * 100)</code> in JavaScript. The partial code in the October 2025
post converts with exactly that truncating cast, so say this out loud.</p>

<h3>Level 1: 0/1 knapsack</h3>
<pre><code>def maxCalories(self, calories, prices, budget):
    cap = round(budget * 100)
    best = [0] * (cap + 1)
    for cal, price in zip(calories, prices):
        cost = round(price * 100)
        for b in range(cap, cost - 1, -1):
            best[b] = max(best[b], best[b - cost] + cal)
    return best[cap]</code></pre>
<p><code>best[b]</code> is the most calories for at most <code>b</code>
cents using the items folded in so far. Folding in one item either skips it
(<code>best[b]</code> stays) or buys it on top of the best plan for the
remaining <code>b - cost</code> cents. Walking <code>b</code> downwards
means <code>best[b - cost]</code> has not been updated for this item yet, so
the item is bought at most once. O(n * C) time and O(C) space, where C is the
budget in cents: 100 * 10,000 = 10<sup>6</sup> steps.</p>
<p>The greedy answer posted under the 2024 question sorts by calories per
dollar and takes items while they fit. Calories <code>[90, 150, 170]</code>
at $8, $15 and $22 with $37 breaks it: greedy takes the first two for 240,
while the last two cost exactly $37 for 320.</p>

<h3>Level 2: unbounded knapsack</h3>
<pre><code>for cal, price in zip(calories, prices):
    cost = round(price * 100)
    for b in range(cost, cap + 1):
        best[b] = max(best[b], best[b - cost] + cal)</code></pre>
<p>The only change is the direction. Walking upwards, <code>best[b - cost]</code>
may already include this item, so taking it again is allowed. The 2024
example shows the difference: at level 1 the answer is 250, here three of
the $10 item give 600.</p>

<h3>Complexity</h3>
<ul>
  <li>Both levels: O(n * C) time, O(C) space, C = budget in cents.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Truncating cents. Fails on the hidden one cent cases.</li>
  <li>Comparing doubles directly, <code>total + price &lt;= budget</code>, which drifts after a few additions.</li>
  <li>Greedy by calories per dollar. Wrong for both levels.</li>
  <li>The level 1 loop walking upwards, which quietly solves level 2 instead.</li>
  <li>Recursion over every subset without memoising. Fine for the samples, 2<sup>100</sup> on the hidden cases.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Which items?</strong> Keep a 2D table, or remember for each budget which item last improved it, and walk back from <code>best[cap]</code>.</li>
  <li><strong>A budget of $10,000.</strong> 10<sup>6</sup> cents times 100 items is 10<sup>8</sup>. If calories are small, flip the table: the cheapest price for each calorie total.</li>
  <li><strong>At most k of each item.</strong> Bounded knapsack: split each item into copies of size 1, 2, 4, ... so k copies cost log k items.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./doordash-max-calories.tests.json').then((module) => module.default as TestCase[]),
}
