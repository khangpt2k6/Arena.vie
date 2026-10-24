import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './amazon-bought-together.leetcode.json'
import referenceJavaScript from './amazon-bought-together.reference.js?raw'
import referencePython from './amazon-bought-together.reference.py?raw'
import starterJavaScript from './amazon-bought-together.starter.js?raw'
import starterPython from './amazon-bought-together.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>An order is a string of product ids separated by single spaces, like
<code>"B03 B06 B08"</code>. From a list of orders, find what sells and what
sells together. Each level adds one method to <code>class Solution</code>
in Python, or one function in JavaScript.</p>
<p>Level 2 is the question from an Amazon intern online assessment. Level 1
is the warm-up an intern final round asked, and level 3 is the "customers
who bought this also bought" list built on the same counting.</p>
`

const source = `
<p>An Amazon SDE intern candidate posted
<a href="https://leetcode.com/discuss/post/7593297/amazon-sde-intern-oa-problems-2026-by-de-xjtc/" target="_blank" rel="noreferrer">two OA problems on LeetCode Discuss in February 2026</a>.
The second is level 2: count every pair of products that share an order and
return the most common pair, ties to the smallest. The level 2 sample uses
the orders from that post. The post mentions a limit of 50 but not
what it applies to; this version reads it as products per order. No
location is given.</p>
<p>Level 1 follows an Amazon SDE intern candidate in Haifa who wrote on
<a href="https://www.glassdoor.com/Interview/Amazon-Interview-E6036-RVW105921578.htm" target="_blank" rel="noreferrer">Glassdoor</a>
that one of their two coding questions, in February 2026, was about keeping
track of the items bought most. That review gives no statement, so level 1
is a reconstruction. Level 3 is not from a report.</p>
`

export const amazonBoughtTogether: Problem = {
  slug: 'amazon-bought-together',
  title: 'Frequently Bought Together',
  difficulty: 'Easy',
  budgetMinutes: 30,
  companies: ['amazon'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Hash Table', 'Counting', 'Sorting', 'Strings'],
  oopFocus: [
    'Count with a hash map, then rank by (-count, id)',
    'Sort each order once so every pair comes out in a canonical order',
    'State the tie rule in the sort key instead of in branches',
  ],
  summary:
    'From orders of product ids, find the most purchased product, the pair most often bought together, and the top k products bought with a given one.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 10,
      title: 'Most purchased',
      goal: 'Count, then break ties by id',
      description: 'The product that appears in the most orders.',
      statement: `
<p>Each string in <code>orders</code> is one order: product ids separated
by single spaces. An order never lists the same product twice.</p>
<p>Return the product that appears in the most orders. If several are tied,
return the lexicographically smallest id.</p>
<p>Write <code>mostPurchased(orders)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= orders.length &lt;= 10<sup>4</sup></code></li>
  <li>Each order holds 1 to 50 distinct ids, and all orders together hold at most 2 &times; 10<sup>5</sup> ids.</li>
  <li>An id is 1 to 10 characters, each an uppercase English letter or a digit.</li>
</ul>
`,
    },
    {
      level: 2,
      minutes: 10,
      title: 'Most frequent pair',
      goal: 'Count every pair inside each order',
      description: 'The OA question: the pair of products bought together most often.',
      statement: `
<p>Two products are bought together when they appear in the same order. An
order of <code>m</code> products holds <code>m(m - 1) / 2</code> unordered
pairs, and each pair counts once per order it appears in.</p>
<p>Return the pair bought together in the most orders, as a list
<code>[a, b]</code> with <code>a &lt; b</code>. If several pairs are tied,
return the lexicographically smallest: the smallest <code>a</code>, then the
smallest <code>b</code>. If no order holds two products, return an empty
list.</p>
<p>Write <code>mostFrequentPair(orders)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The level 1 limits still hold, and all orders together hold at most 5 &times; 10<sup>5</sup> pairs.</li>
</ul>
<p><strong>Follow-up:</strong> counting each candidate pair by scanning
every order is O(pairs &times; orders). Hidden cases have 300 orders of 50
products. Count every pair once instead.</p>
`,
    },
    {
      level: 3,
      minutes: 10,
      title: 'Bought with',
      goal: 'Count only the pairs that matter',
      description: 'The top k products bought together with one product.',
      statement: `
<p>For a product page, list what customers bought together with
<code>product</code>. For every other product, count the orders that hold
both. Return up to <code>k</code> products with a count of at least 1, the
highest count first, ties in lexicographic order. Return an empty list if
<code>product</code> was never bought with anything.</p>
<p>Write <code>boughtWith(orders, product, k)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The level 1 limits still hold.</li>
  <li><code>1 &lt;= k &lt;= 10</code></li>
  <li><code>product</code> follows the id format but may appear in no order.</li>
</ul>
`,
    },
  ],
  hints: [
    'Level 1: split every order on spaces and count each id in a hash map. Then pick the id with the largest count, and on a tie the smaller id.',
    'A sort key of (-count, id) states the whole rule. In Python, min(counts, key=lambda p: (-counts[p], p)).',
    'Level 2: sort the ids of an order first. Then every pair you generate with two nested loops is already (smaller, larger), and the same pair always gets the same key.',
    'In JavaScript, join a pair as "a b". A space sorts before every letter and digit, so comparing the joined strings compares a first, then b.',
    'Level 3: only orders that contain the product matter. Count the other ids in those orders, then sort by (-count, id) and keep k.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Can an order list a product twice?</strong> Not here. If it could, ask whether the pair (A, A) counts and whether A counts twice at level 1.</li>
  <li><strong>What is lexicographic for a pair?</strong> Compare the first ids, then the second. With <code>a &lt; b</code> inside each pair, that is well defined.</li>
  <li><strong>What if nothing qualifies?</strong> An empty list at levels 2 and 3. A product that never sold is not an error.</li>
  <li><strong>How big?</strong> 50 products per order means up to 1,225 pairs per order. Fine to enumerate.</li>
</ul>

<h3>Level 1: count, then pick</h3>
<pre><code>def mostPurchased(self, orders):
    counts = Counter()
    for order in orders:
        counts.update(order.split())
    return min(counts, key=lambda p: (-counts[p], p))</code></pre>
<p>One pass to count, one pass to pick. O(total ids) time and O(distinct
ids) space.</p>

<h3>Level 2: every pair, counted once per order</h3>
<pre><code>def mostFrequentPair(self, orders):
    counts = Counter()
    for order in orders:
        counts.update(combinations(sorted(order.split()), 2))
    if not counts:
        return []
    return list(min(counts, key=lambda pair: (-counts[pair], pair)))</code></pre>
<p>Sorting an order before pairing makes every pair come out as
<code>(smaller, larger)</code>, so <code>(B06, B08)</code> and
<code>(B08, B06)</code> are never counted apart. The tuple is the key.
Python compares tuples item by item, which is exactly the tie rule.</p>
<p>O(sum of m<sup>2</sup>) time over orders of size m, about 500,000 pair
updates at the limits. The brute force that lists the candidate pairs first
and then scans every order for each one is that times the number of orders.</p>

<h3>Level 3: only the orders with the product</h3>
<pre><code>def boughtWith(self, orders, product, k):
    counts = Counter()
    for order in orders:
        items = order.split()
        if product in items:
            counts.update(p for p in items if p != product)
    return sorted(counts, key=lambda p: (-counts[p], p))[:k]</code></pre>
<p>This is level 2 restricted to pairs that contain <code>product</code>,
so it costs O(total ids) instead of O(sum of m<sup>2</sup>). Sorting all
partners is O(d log d) for d partners, and <code>heapq.nsmallest(k, ...)</code>
brings it to O(d log k) if d is large.</p>

<h3>Complexity</h3>
<ul>
  <li>Level 1: O(N) time for N ids in total, O(distinct ids) space.</li>
  <li>Level 2: O(sum of m log m + m<sup>2</sup>) time, O(distinct pairs) space.</li>
  <li>Level 3: O(N + d log d) time, O(d) space.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Not sorting inside an order, so <code>("B08", "B06")</code> and <code>("B06", "B08")</code> become two different keys.</li>
  <li>In JavaScript, building the key as <code>a + b</code> without a separator. <code>"B1" + "B10"</code> and <code>"B1B" + "10"</code> are the same string.</li>
  <li>Comparing ids as numbers or by length. <code>"B10"</code> comes before <code>"B2"</code> in lexicographic order.</li>
  <li>The OA candidate's own mistake: a hard coded string length for a pair key, which broke every test. Keep a pair as a tuple, or join it with a separator, and never slice keys by position.</li>
  <li>Level 2: returning <code>[]</code> as <code>None</code>, or a pair as a single string.</li>
  <li>Level 3: counting <code>product</code> as its own partner.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Orders arrive as a stream.</strong> Keep the counters live and the current best pair. Counts only go up, so the best only changes to the pair just incremented.</li>
  <li><strong>Top k pairs.</strong> A heap of size k over the counter, the same pattern as LeetCode 347.</li>
  <li><strong>Normalize by popularity.</strong> Two bestsellers share many orders by chance. Real recommenders divide by how often each product sells on its own (lift or Jaccard), which changes the ranking, not the counting.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./amazon-bought-together.tests.json').then((module) => module.default as TestCase[]),
}
