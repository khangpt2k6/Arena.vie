import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './decagon-recipe-cart.leetcode.json'
import referenceJavaScript from './decagon-recipe-cart.reference.js?raw'
import referencePython from './decagon-recipe-cart.reference.py?raw'
import starterJavaScript from './decagon-recipe-cart.starter.js?raw'
import starterPython from './decagon-recipe-cart.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>You are given a sequence of calls to a cooking app cart that holds whole
recipes. Each recipe is a list of ingredients, and an ingredient that
appears across several recipes earns a bulk discount. Implement the
<code>RecipeCart</code> class: first the cart and its discount, then undo
and redo, then numbered versions you can return to. Each level adds to the
same class.</p>

<p>Each test case is two lines: the operations, then their arguments. The
judge builds the object with the first operation and calls the rest in
order. The expected answer is the list of return values, with
<code>null</code> for the constructor.</p>
`

const source = `
<p>A Software Engineer candidate interviewed in July 2026 wrote this round up
on
<a href="https://prachub.com/interview-experiences/decagon-software-engineer-interview-experience-shopping-cart-versioning-then-rejected-on-tic-tac-toe" target="_blank" rel="noreferrer">PracHub</a>
and called it the cart question other reports mention too. In short: a
cooking app cart holds recipes, each a list of ingredients, and an
ingredient that adds up across recipes earns a bulk discount. Part 1 added
and removed recipes and totalled the discounts. Part 2 added numbered
versions, where going back to one drops every newer one. The interviewer
wanted it space efficient, so the candidate logged each add and remove
instead of copying the cart.</p>
<p>Other reports put undoing and redoing in the same cart. A Software Engineer
loop from September 2026 on
<a href="https://prachub.com/interview-experiences/decagon-software-engineer-interview-experience-rejected-after-the-onsite-culture-screen" target="_blank" rel="noreferrer">PracHub</a>
opened its technical phone screen with a shopping cart that supported
undoing and redoing, and PracHub's locked
<a href="https://prachub.com/coding-questions/implement-a-recipe-cart" target="_blank" rel="noreferrer">Implement a Recipe Cart</a>
(technical screen, May 2026) is summed up as ingredient counts, tiered bulk
discounts and a history for undoing and redoing. The
<a href="https://www.1point3acres.com/interview/company/decagon" target="_blank" rel="noreferrer">1point3acres Decagon list</a>
has five full time SWE phone screen threads on the cooking app cart from May
to July 2026, among them
<a href="https://www.1point3acres.com/interview/thread/1177948" target="_blank" rel="noreferrer">one with undoing and redoing</a>
(May 2026) and
<a href="https://www.1point3acres.com/interview/thread/1180593" target="_blank" rel="noreferrer">one on recipe management with undoing and redoing</a>
(June 2026); only their summaries are public. A Glassdoor review of a 45
minute phone screen (June 2026) describes a two part shopping API to design
and implement, and InterviewDB counts 8 reports of a "Shopping"
question, the latest in October 2026. None of these is an intern loop.</p>
<p>The exact discount rule is not public, so the tiers here are
reconstructed: one flat discount per ingredient from the highest tier its
count reaches. Folding versions and undoing into one history with a cursor
is this problem's choice too. Ask in the real round how discounts are priced
and whether undoing a change should count as a new change.</p>
`

export const decagonRecipeCart: Problem = {
  slug: 'decagon-recipe-cart',
  title: 'Recipe Cart with Undo and Versions',
  difficulty: 'Medium',
  budgetMinutes: 45,
  companies: ['decagon'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Design', 'Hash map', 'Stack', 'Versioning'],
  oopFocus: [
    'Keep the discount total up to date as counts move, instead of recomputing it',
    'Store each change and its inverse, not a copy of the cart for every change',
    'Let undoing, redoing and going back share one history and one cursor',
  ],
  summary:
    'Add and remove recipes and keep a bulk discount total over shared ingredients, then undo and redo changes, then check out an earlier version and drop everything after it.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'Cart and discounts',
      goal: 'Counts per ingredient and a running total',
      description: 'Add and remove recipes, count ingredients, and total the bulk discounts.',
      statement: `
<p>Implement the following methods in the <code>RecipeCart</code>
class:</p>
<ul>
  <li><code>RecipeCart(int[][] tiers)</code>: starts an empty cart. Each tier is <code>[minCount, amount]</code>.</li>
  <li><code>boolean addRecipe(String name, List&lt;String&gt; ingredients)</code>: adds a recipe to the cart. If a recipe with that name is already in the cart, return <code>false</code> and change nothing.</li>
  <li><code>boolean removeRecipe(String name)</code>: removes the recipe from the cart. If it is not in the cart, return <code>false</code> and change nothing.</li>
  <li><code>int count(String ingredient)</code>: returns how many times the ingredient appears across all recipes in the cart.</li>
  <li><code>int totalDiscount()</code>: returns the bulk discount of the whole cart, in cents.</li>
</ul>
<p>Discount rules:</p>
<ul>
  <li>An ingredient listed twice in one recipe counts twice.</li>
  <li>An ingredient with count <code>c</code> earns the <code>amount</code> of the highest tier with <code>minCount &lt;= c</code>, or nothing if no tier is reached. Tiers do not add up: only the highest one counts.</li>
  <li><code>totalDiscount</code> is the sum over all ingredients.</li>
</ul>
<p>With tiers <code>[[2, 50], [3, 120]]</code>, garlic in three recipes
earns 120, chicken in two earns 50, and rice in one earns nothing: 170 in
total.</p>
<p>Names and ingredients are compared exactly, so <code>"Garlic"</code> and
<code>"garlic"</code> are different. A name that was removed can be added
again, with any ingredients.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= tiers.length &lt;= 10</code>, sorted by <code>minCount</code>, all different, with <code>1 &lt;= minCount &lt;= 100</code> and <code>0 &lt;= amount &lt;= 10<sup>4</sup></code>.</li>
  <li>A recipe has 0 to 20 ingredients.</li>
  <li>At most <code>10<sup>4</sup></code> calls per case.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case adds 700 recipes of 8
ingredients each and asks for the total after every add, with a 300 ms
limit. Can <code>totalDiscount</code> run in O(1)?</p>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'Undo and redo',
      goal: 'A history of changes and their inverses',
      description: 'Undo the latest change, redo what was undone.',
      statement: `
<p>Add two methods. All level 1 methods and rules still apply.</p>
<ul>
  <li><code>boolean undo()</code>: reverts the most recent change that has not been undone. Return <code>false</code> if there is none.</li>
  <li><code>boolean redo()</code>: reapplies the most recently undone change. Return <code>false</code> if there is none.</li>
</ul>
<p>Rules:</p>
<ul>
  <li>A <strong>change</strong> is a call to <code>addRecipe</code> or <code>removeRecipe</code> that returned <code>true</code>. A call that returned <code>false</code> is not in the history and does not affect it.</li>
  <li>Undoing a remove puts the recipe back with the ingredients it had.</li>
  <li>A new change after an undo discards everything that could still be redone.</li>
  <li><code>count</code> and <code>totalDiscount</code> always reflect the cart after the undo or redo.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The level 1 constraints hold.</li>
</ul>
<p><strong>Follow-up:</strong> can an undo cost only the size of the recipe
it reverts, rather than the size of the whole cart?</p>
`,
    },
    {
      level: 3,
      minutes: 15,
      title: 'Versions and checkout',
      goal: 'Go back to any version without snapshots',
      description: 'Number the versions, and check out an earlier one, dropping what came after.',
      statement: `
<p>Every change now creates a <strong>version</strong>. Version
<code>0</code> is the empty cart, and each change creates the version one
higher than the current one. Add two methods. All earlier methods and rules
still apply.</p>
<ul>
  <li><code>int version()</code>: returns the current version.</li>
  <li><code>boolean checkout(int version)</code>: restores the cart to how it was at <code>version</code> and discards every version after it. Unless <code>0 &lt;= version &lt;= version()</code>, return <code>false</code> and change nothing.</li>
</ul>
<p>Interaction with level 2:</p>
<ul>
  <li><code>undo</code> moves back one version and <code>redo</code> moves forward one. Neither creates a new version.</li>
  <li>A version that was undone and not redone is newer than the current one, so it cannot be checked out.</li>
  <li>After <code>checkout(v)</code>, <code>version()</code> is <code>v</code>, nothing can be redone, and the next change creates version <code>v + 1</code>.</li>
  <li><code>checkout(version())</code> is allowed. It only discards what could have been redone.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The level 1 constraints hold.</li>
  <li><code>-10 &lt;= version &lt;= 10<sup>4</sup></code></li>
</ul>
<p><strong>Follow-up:</strong> keeping one copy of the cart per version
takes O(versions x cart) memory. Can you use less?</p>
`,
    },
  ],
  hints: [
    'Level 1: keep a map from recipe name to its ingredient list, and a map from ingredient to its count.',
    'The discount of one ingredient depends only on its own count. When a count moves from old to new, add discount(new) - discount(old) to a running total. totalDiscount just returns it.',
    'discount(c) is the amount of the last tier with minCount <= c. A binary search over minCount finds it; with 10 tiers a loop is fine too.',
    'Level 2: push each successful change onto a history as (kind, name, ingredients). Keep the ingredients even for a remove, because undo has to put them back.',
    'Use one list and a cursor instead of two stacks. undo applies the inverse of history[cursor - 1] and moves the cursor back. redo applies history[cursor] and moves it forward. A new change cuts the list at the cursor first.',
    'Level 3: the version is the cursor. checkout(v) is undo until the cursor is v, then cut the list at v.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>How is a discount priced?</strong> Per ingredient or per unit, flat or a percentage, and do tiers stack? This version: one flat amount per ingredient from the highest tier reached.</li>
  <li><strong>Can the same recipe be in the cart twice?</strong> Here no: names are keys, and a second add fails. Ask, since a quantity per recipe is the other common reading.</li>
  <li><strong>Does a failed call go into the history?</strong> Here no, and it does not clear redo either.</li>
  <li><strong>Does undo make a new version?</strong> Here no: undo and redo move between versions that exist. Some interviewers treat undo as a new change instead. Ask before you write level 3.</li>
</ul>

<h3>Level 1: counts and a running total</h3>
<pre><code>def _bump(self, ingredient, delta):
    old = self.counts.get(ingredient, 0)
    new = old + delta
    self.total += self._discount(new) - self._discount(old)
    ...

def addRecipe(self, name, ingredients):
    if name in self.recipes:
        return False
    self.recipes[name] = list(ingredients)
    for ingredient in ingredients:
        self._bump(ingredient, 1)
    return True</code></pre>
<p>The discount is a sum of independent per-ingredient terms, so a change to
one count changes one term. Keeping the total up to date costs
O(recipe size x log tiers) per add or remove and O(1) per read. Recounting on
read is O(cart) per call: fine for a demo, and the first thing the
interviewer asks you to improve.</p>
<p>Copy the ingredient list when you store it. If the caller changes their
list later, your cart must not change with it.</p>

<h3>Level 2: one history, one cursor</h3>
<pre><code>def _record(self, kind, name, ingredients):
    del self.history[self.cursor:]     # new change: no more redo
    self.history.append((kind, name, ingredients))
    self.cursor += 1

def undo(self):
    if self.cursor == 0:
        return False
    kind, name, ingredients = self.history[self.cursor - 1]
    if kind == "add":
        self._take(name)
    else:
        self._put(name, ingredients)
    self.cursor -= 1
    return True</code></pre>
<p>Each entry is enough to apply the change and to reverse it: an add is
reversed by a remove, and a remove by an add of the same ingredients. That is
why a remove entry keeps the ingredient list. Two stacks (undo and redo)
work the same way; a list with a cursor is the same thing and makes level 3
one line.</p>

<h3>Level 3: the version is the cursor</h3>
<pre><code>def version(self):
    return self.cursor

def checkout(self, version):
    if version &lt; 0 or version &gt; self.cursor:
        return False
    while self.cursor &gt; version:
        self.undo()
    del self.history[version:]
    return True</code></pre>
<p>The candidate in the report replayed the log from version 0 up to the
target. That works and is just as small in memory, but it costs the whole
log on every checkout. Walking back from the current version with inverse
changes costs only the changes being dropped. If checkouts far back are
common, add a snapshot every k versions and replay from the nearest one:
memory O(versions / k x cart), time O(k x recipe) per checkout.</p>

<h3>Complexity</h3>
<ul>
  <li><code>addRecipe</code>, <code>removeRecipe</code>, <code>undo</code>, <code>redo</code>: O(r log t) for a recipe of r ingredients and t tiers.</li>
  <li><code>count</code>, <code>totalDiscount</code>, <code>version</code>: O(1).</li>
  <li><code>checkout(v)</code>: O(r log t) per change dropped.</li>
  <li>Space: the cart plus one entry per change, never a copy of the cart.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Adding up every tier an ingredient passes instead of taking the highest.</li>
  <li>Leaving an ingredient with count 0 in the map. Harmless for the total, but it grows forever.</li>
  <li>Recording a failed add or remove, so undo reverts something that never happened.</li>
  <li>Forgetting to clear redo on a new change, so redo replays a change from a branch that no longer exists.</li>
  <li>Allowing a checkout to a version that was undone. It is in the future, and the report says checkout only goes back.</li>
  <li>Storing a reference to the caller's ingredient list, which they may change later.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Prices.</strong> Ingredients have unit prices and the discount is a percentage. The same running total works; keep money in cents and round once.</li>
  <li><strong>Nested transactions.</strong> PracHub also lists a variant with begin, commit and abort on this cart. A stack of change logs, one per open transaction, gives abort for free: undo that transaction's log.</li>
  <li><strong>Bundles.</strong> One user action adds three recipes. Record it as one history entry holding a list of changes, so one undo reverts all three.</li>
  <li><strong>Two devices.</strong> A phone and a laptop edit the same cart. Undo now has to mean "my last change", which takes a history per user and conflict rules.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./decagon-recipe-cart.tests.json').then((module) => module.default as TestCase[]),
}
