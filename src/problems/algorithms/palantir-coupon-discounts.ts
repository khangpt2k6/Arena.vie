import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './palantir-coupon-discounts.leetcode.json'
import referenceJavaScript from './palantir-coupon-discounts.reference.js?raw'
import referencePython from './palantir-coupon-discounts.reference.py?raw'
import starterJavaScript from './palantir-coupon-discounts.starter.js?raw'
import starterPython from './palantir-coupon-discounts.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>A grocery chain is piloting coupons at checkout, and its point of sale
system has no discount step yet. You are writing it. A cart is a list of
items. Each item is an object with a <code>name</code> and a
<code>price</code> in whole cents. Every level hands you a cart and a list
of coupons and asks for totals in cents.</p>
<p>Implement the following methods in the provided <code>Solution</code>
class (top-level functions in JavaScript). Each level adds one method.</p>
`

const source = `
<p>This is the three part HackerRank online assessment that Palantir sent
to Forward Deployed Software Engineer intern candidates in the Summer 2027
cycle. A PracHub write-up
(<a href="https://prachub.com/interview-experiences/palantir-intern-software-engineer-interview-experience-three-part-fde-oa-building-a-grocery-coupon-system-watch-the-rounding" target="_blank" rel="noreferrer">Palantir, intern, online assessment, August 2026, published 19 September 2026</a>)
gives all three parts with their starter code: a grocery chain's coupon
pilot, then category coupons that stack under an 80% cap, then choosing
coupons on a budget of 20 points. The candidate took about 90 minutes and
warned about rounding. FastPrep files the same three parts as
<a href="https://www.fastprep.io/problems/palantir-basic-item-discounts" target="_blank" rel="noreferrer">Basic Item Discounts</a>,
<a href="https://www.fastprep.io/problems/palantir-stacked-item-category-discounts" target="_blank" rel="noreferrer">Stacked Item and Category Discounts</a> and
<a href="https://www.fastprep.io/problems/palantir-optimize-discount-selection" target="_blank" rel="noreferrer">Optimize Discount Selection Under a Point Budget</a>,
tagged HackerRank, intern and new grad, first reported on 15 September 2026
and seen again on 3 November 2026
(<a href="https://www.fastprep.io/experience/palantir-fdse-intern-oa-and-interviews-3-experiences-e6kz0thwvn" target="_blank" rel="noreferrer">FastPrep's intern report page</a>).
The two sites probably describe the same candidate report, so count this as
one detailed report plus one repeat sighting.</p>
<p>Kept from the report: items with a name and a price in whole cents,
coupons with a name and a percent off, unmatched coupons ignored, at most
one coupon per item name and per category, item coupon before category
coupon, the 80% cap with a partly applied coupon, one rounding per item with
Python's <code>round()</code>, and the point prices 2, 5 and 20.</p>
<p>Changed here so it can be judged. The real functions take the same
dictionaries but return a dictionary with the keys <code>subtotal</code>,
<code>total_discount</code> and <code>final_total</code>; here you return
those three numbers as a list. Parts 1 and 2 share one function name in the
real assessment and have two names here. The real part 3 returns the chosen
coupons and the points used, is scored by the savings your choice reaches,
and allows unlimited submissions; here level 3 returns the best savings and
the fewest points that reach it, and the exact best is required. The report
gives no input limits, so the limits, every example and the tie rule are
this version's own.</p>
`

export const palantirCouponDiscounts: Problem = {
  slug: 'palantir-coupon-discounts',
  title: 'Grocery Coupons: Apply, Stack, Then Choose',
  difficulty: 'Medium',
  budgetMinutes: 50,
  companies: ['palantir'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Hash map', 'Simulation', 'Math', 'Backtracking'],
  oopFocus: [
    'Look a coupon up by name instead of scanning the coupon list per item',
    'Keep money in whole cents and round exactly once per item',
    'Reuse the level 2 total as the scoring function of the search',
  ],
  summary:
    "Palantir's three part intern OA: apply item coupons with one rounding per item, stack category coupons on top under an 80% cap, then pick the coupons that save the most on a budget of 20 points.",
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 10,
      title: 'Item coupons',
      goal: 'Match coupons by name and round once per item',
      description: 'Apply percent-off coupons by item name and return the subtotal, the total discount and the final total.',
      statement: `
<p>Implement <code>applyDiscounts(items, discounts)</code>.</p>
<ul>
  <li>Each item is <code>{"name": ..., "price": ...}</code>. The price is in whole cents.</li>
  <li>Each coupon is <code>{"name": ..., "percent_off": ...}</code>. It applies to every item in the cart with exactly that name. Names are case sensitive.</li>
  <li>There is at most one coupon per item name. A coupon that matches nothing in the cart is ignored.</li>
  <li>An item's discount is <code>price * percent_off / 100</code>, rounded to the nearest cent. Round once per item, never the sum.</li>
  <li>An exact half cent rounds to the even cent: 12.5 becomes 12 and 37.5 becomes 38. Python's <code>round()</code> does this. JavaScript's <code>Math.round</code> does not.</li>
</ul>
<p>Return <code>[subtotal, totalDiscount, finalTotal]</code>: the sum of the
original prices, the sum of the rounded discounts, and the first minus the
second. All three are whole numbers of cents.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>items</code> has 1 to 2,000 entries and <code>discounts</code> has 0 to 2,000.</li>
  <li>Every price is between 0 and 10<sup>7</sup> cents.</li>
  <li>Every <code>percent_off</code> is a whole number from 0 to 100.</li>
  <li>Names are non-empty strings of at most 20 characters.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case has 1,000 items and 400
coupons. Can you price each item with one lookup instead of a scan of the
coupon list?</p>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'Category coupons and stacking',
      goal: 'Stack two coupons by multiplying, cap at 80%, still round once',
      description: 'Add category coupons that stack on item coupons, with no item saving more than 80%.',
      statement: `
<p>The pilot worked, and marketing wants more. Implement
<code>applyStackedDiscounts(items, discounts)</code>.</p>
<ul>
  <li>Each item is now <code>{"name": ..., "price": ..., "category": ...}</code>.</li>
  <li>Each coupon is now <code>{"type": ..., "name": ..., "percent_off": ...}</code>. The type is <code>"item"</code> or <code>"category"</code>.</li>
  <li>An item coupon applies to every item with that name. A category coupon applies to every item in the category with that name, for example 20% off all Dairy.</li>
  <li>Item names and category names are separate. An item coupon named Dairy does nothing for the Dairy category.</li>
  <li>There is at most one item coupon per item name and at most one category coupon per category. Coupons that match nothing are ignored.</li>
</ul>
<p>An item can get both kinds, and they stack by multiplying. Apply the item
coupon first, then the category coupon on what is left. 10% and then 20%
leaves <code>price * 0.90 * 0.80</code>, which is 72% of the price, so the
item saves 28%.</p>
<p>No item may save more than 80% of its price. If a coupon would push the
saving past 80%, it is applied only far enough to reach exactly 80%.</p>
<p>Round as before: work out the item's whole saving after stacking and the
cap, then round it once to the nearest cent, exact halves to the even cent.
Do not round between the two coupons.</p>
<p>Return <code>[subtotal, totalDiscount, finalTotal]</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>items</code> has 1 to 2,000 entries and <code>discounts</code> has 0 to 2,000.</li>
  <li>Every price is between 0 and 10<sup>7</sup> cents.</li>
  <li>Every <code>percent_off</code> is a whole number from 0 to 100.</li>
  <li>Names and categories are non-empty strings of at most 20 characters.</li>
</ul>
<p><strong>Follow-up:</strong> <code>0.85 * 0.85</code> is not exactly
0.7225 in floating point. How would you compute the saving so that a half
cent is always recognised as a half cent?</p>
`,
    },
    {
      level: 3,
      minutes: 25,
      title: 'Coupons on a point budget',
      goal: 'Search the affordable sets of coupons and score each with level 2',
      description: 'Each coupon now costs points. Find the largest total discount 20 points can buy.',
      statement: `
<p>The chain turns the coupons into a loyalty game. Coupons are no longer
applied automatically. A shopper gets 20 discount points per transaction and
spends them to activate coupons.</p>
<ul>
  <li>Activating an item coupon costs 2 points.</li>
  <li>Activating a category coupon costs 5 points.</li>
  <li>The points spent cannot exceed 20.</li>
  <li>Only activated coupons apply. Everything else works as in level 2: item coupon first, then category coupon, stacking by multiplying, the 80% cap, one rounding per item.</li>
</ul>
<p>Implement <code>optimizeDiscounts(items, discounts)</code>. The items and
coupons have the level 2 shape. Choose which coupons to activate so that the
total discount over the whole cart is as large as possible.</p>
<p>Return <code>[bestTotalDiscount, pointsUsed]</code>. When several sets of
coupons reach the best total discount, <code>pointsUsed</code> is the
smallest cost among them. Activating nothing is allowed and costs 0.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>items</code> has 1 to 60 entries and <code>discounts</code> has 0 to 12.</li>
  <li>Every price is between 0 and 10<sup>7</sup> cents.</li>
  <li>Every <code>percent_off</code> is a whole number from 0 to 100.</li>
  <li>There is at most one item coupon per item name and at most one category coupon per category.</li>
</ul>
<p><strong>Follow-up:</strong> with 12 coupons there are at most 4,096 sets
to try. What would you do with 40 coupons? Which sets can you skip without
pricing the cart, and when can two coupons be decided independently?</p>
`,
    },
  ],
  hints: [
    'Level 1: build a dictionary from coupon name to percent once. Then each item is one lookup, with 0 for a name that has no coupon.',
    'Prices are whole cents and percents are whole numbers, so price * percent_off is a whole number of hundredths of a cent. The discount is that number divided by 100, and only this division needs rounding.',
    'Half to even without floats: take the quotient and remainder of the division by 100. A remainder above 50 rounds up, below 50 rounds down, and exactly 50 rounds up only when the quotient is odd.',
    'Level 2: two dictionaries, one per coupon type. For an item with coupons of a% and b%, the part of the price that is left is (100 - a) * (100 - b) out of 10,000. The saving is the rest.',
    'The cap never needs a special case per coupon. Work out the stacked saving in hundredths of a percent, take the smaller of that and 8,000, then multiply by the price and divide by 10,000 with one rounding.',
    'Level 3: you already have a function that prices a cart for a given list of coupons. Call it on every set of coupons that costs at most 20 points and keep the best.',
    'Build the affordable sets one coupon at a time: start with the empty set, and for each coupon add a copy of every set so far that can still afford it. Compare by saving first, then by fewer points.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Can two items share a name?</strong> Yes, and the coupon applies to each of them. Each one is rounded on its own. Two limes at 33 cents with 10% off save 3 + 3 = 6, not round(6.6) = 7.</li>
  <li><strong>What does "nearest cent" do with a half?</strong> The real assessment says to use Python's <code>round()</code>, which sends an exact half to the even neighbour. Say that out loud, because most people expect halves to go up.</li>
  <li><strong>Does the cap apply to one coupon on its own?</strong> Yes. A single 90% item coupon saves 80%.</li>
  <li><strong>What should level 3 return on a tie?</strong> The real grader scores only the savings. This version also asks for the cheapest way to reach them, so the answer is one fixed pair of numbers.</li>
</ul>

<h3>Level 1: a lookup and one careful rounding</h3>
<p>Turn the coupon list into a dictionary so each item costs one lookup.
The only real decision is the rounding. In Python the float version passes:
<code>round(price * percent / 100)</code>. The integer version is the one to
trust in any language, because it never asks whether 37.5 was stored as
37.49999.</p>
<pre><code>def round_half_even(numerator, denominator):
    quotient, remainder = divmod(numerator, denominator)
    if 2 * remainder &gt; denominator:
        return quotient + 1
    if 2 * remainder == denominator and quotient % 2 == 1:
        return quotient + 1
    return quotient

def applyDiscounts(self, items, discounts):
    percent_by_name = {d["name"]: d["percent_off"] for d in discounts}
    subtotal = total_discount = 0
    for item in items:
        percent = percent_by_name.get(item["name"], 0)
        subtotal += item["price"]
        total_discount += round_half_even(item["price"] * percent, 100)
    return [subtotal, total_discount, subtotal - total_discount]</code></pre>
<p>O(items + coupons) time. In JavaScript, <code>Math.round(12.5)</code> is
13, so write the helper above with <code>Math.floor</code> and the
remainder.</p>

<h3>Level 2: stack in whole numbers, cap, round once</h3>
<p>With an item coupon of a% and a category coupon of b%, the shopper pays
(100 - a)% of (100 - b)% of the price. Multiply the two whole numbers and
you have what is left in hundredths of a percent, with no fractions yet.
The saving is 10,000 minus that, capped at 8,000.</p>
<pre><code>def saving(self, item, by_item, by_category):
    a = by_item.get(item["name"], 0)
    b = by_category.get(item["category"], 0)
    off = min(10000 - (100 - a) * (100 - b), 8000)
    return round_half_even(item["price"] * off, 10000)</code></pre>
<p>The order of the two coupons does not change the product, and the "apply
only part of the coupon" rule comes out the same as "the saving is the
smaller of the stacked saving and 80%". Saying so shows you read the rule
and saw through it. The order would matter if a later version put a cap on
one coupon type only, so keep the item coupon first in the code anyway.</p>
<p>The trap the candidate warned about is rounding between the coupons. A
290 cent item with 15% and 15% saves 27.75% of 290 = 80.475, which is 80.
Rounding the first coupon to 44 and the second to 37 gives 81.</p>

<h3>Level 3: try every affordable set</h3>
<p>The level 2 function already scores a list of coupons, so level 3 is a
search around it. With at most 12 coupons there are at most 4,096 sets, and
the budget removes many of them: at most 10 item coupons or 4 category
coupons fit in 20 points.</p>
<pre><code>def optimizeDiscounts(self, items, discounts):
    subsets = [([], 0)]
    for discount in discounts:
        cost = 2 if discount["type"] == "item" else 5
        subsets += [(chosen + [discount], points + cost)
                    for chosen, points in subsets if points + cost &lt;= 20]
    best_saving = best_points = 0
    for chosen, points in subsets:
        saving = self.applyStackedDiscounts(items, chosen)[1]
        if saving &gt; best_saving or (saving == best_saving and points &lt; best_points):
            best_saving, best_points = saving, points
    return [best_saving, best_points]</code></pre>
<p>Starting from the empty set with a best of 0 for 0 points handles a cart
where no coupon helps. The time is the number of affordable sets times the
size of the cart, at most about 250,000 item prices at the limits.</p>
<p>Greedy by "savings per point" is wrong. Coupons interact through the
stacking and the cap: an item coupon is worth less once its category coupon
is on, and worth nothing once the item is at 80%. That is why the real part
3 tells you to get something working first and improve it.</p>

<h3>Common traps</h3>
<ul>
  <li>Rounding the total discount instead of each item's discount.</li>
  <li>Rounding after the item coupon and again after the category coupon.</li>
  <li>Using <code>Math.round</code>, or <code>int(x + 0.5)</code>, which send every half up.</li>
  <li>Applying the cap to each coupon separately. 60% and then 60% is 84% together, although neither is over 80%.</li>
  <li>Letting an item coupon match a category of the same name, or the other way round.</li>
  <li>Level 3: spending points on a coupon that matches nothing, or that adds nothing because the item is already at the cap. The best savings are right, the points are not.</li>
</ul>

<h3>Follow-ups the interviewer may reach for</h3>
<ul>
  <li><strong>More coupons than you can enumerate.</strong> Group the cart first. A category coupon and the item coupons of items in that category only affect that category's items, so when no item name spans two categories each category can be solved on its own: for every number of points, the best saving inside the category. A knapsack over categories with capacity 20 then combines them.</li>
  <li><strong>Pruning.</strong> Drop coupons that match nothing before the search. Skip any set that is over budget as soon as it goes over, which the construction above already does.</li>
  <li><strong>Return the chosen coupons.</strong> Keep the set next to the best pair and return it, as the real function does.</li>
  <li><strong>A cap per coupon type or a fixed amount off.</strong> Now the order of application matters, and the saving has to be computed step by step in a fixed order.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () => import('./palantir-coupon-discounts.tests.json').then((module) => module.default as TestCase[]),
}
