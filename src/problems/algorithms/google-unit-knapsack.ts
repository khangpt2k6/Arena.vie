import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './google-unit-knapsack.leetcode.json'
import referenceJavaScript from './google-unit-knapsack.reference.js?raw'
import referencePython from './google-unit-knapsack.reference.py?raw'
import starterJavaScript from './google-unit-knapsack.starter.js?raw'
import starterPython from './google-unit-knapsack.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>You are given item types for a knapsack in which every copy of every item
weighs exactly 1.</p>
<p>Implement the following methods in the provided <code>Solution</code>
class (top-level functions in JavaScript). Each level adds one method. Level
1 answers for one bag size. Level 2 answers for many bag sizes at once.</p>
`

const source = `
<p>A Google Summer 2027 SWE intern candidate, technical screen, October 2026,
published on
<a href="https://prachub.com/interview-experiences/google-intern-software-engineer-interview-experience-a-huge-yaml-merge-problem-and-a-knapsack-that-wants-quickselect" target="_blank" rel="noreferrer">PracHub</a>
on 17 October 2026. In round 2 every item type had a value and a number of
copies, every copy weighed 1, and the task was the best total value under a
weight limit W. The candidate's notes rank the approaches: a table over the
capacity is O(n x W), sorting greedily is O(n log n), and quickselect gets
it to O(n). Round 1 was a long YAML tree merge, which is not on Arena.</p>
<p>The same pair of questions is summarized in a 1point3acres thread,
<a href="https://www.1point3acres.com/interview/thread/1193243" target="_blank" rel="noreferrer">Google 2027 Summer SWE Intern</a>
(15 October 2026, body locked), and the
<a href="https://www.1point3acres.com/interview/problems/company/google" target="_blank" rel="noreferrer">1point3acres Google question bank</a>
lists a unit weight bounded knapsack as a technical screen question, one
report, 16 October 2026. They may all be the same candidate.</p>
<p>The constraints are this version's choice, sized so that the O(n x W)
table cannot finish. Level 2, many bag sizes, is not from the report.</p>
`

export const googleUnitKnapsack: Problem = {
  slug: 'google-unit-knapsack',
  title: 'Pack Unit-Weight Items',
  difficulty: 'Medium',
  budgetMinutes: 30,
  companies: ['google'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Greedy', 'Sorting', 'Quickselect', 'Prefix sums', 'Binary search'],
  oopFocus: [
    'Notice when equal weights turn a knapsack into a greedy top k',
    'Size the DP table before writing it: O(n x W) with W = 10^9 never finishes',
    'Sort once and answer many queries with prefix sums and a binary search',
  ],
  summary:
    'Bounded knapsack where every copy weighs 1: the best value for one bag in O(n log n) or O(n), then for many bag sizes after one sort.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'One bag',
      goal: 'See that the DP is a trap',
      description: 'Unit weights, limited copies, one bag capacity.',
      statement: `
<p>There are <code>n</code> item types. Every copy of type <code>i</code>
weighs exactly 1 and is worth <code>values[i]</code>. There are
<code>counts[i]</code> copies of type <code>i</code>. A bag holds a total
weight of at most <code>capacity</code>.</p>
<p>Implement <code>maxPackedValue(values, counts, capacity)</code>. Choose
how many copies of each type to pack, at most <code>counts[i]</code> of type
<code>i</code> and at most <code>capacity</code> copies in total. Return the
largest total value.</p>
<ul>
  <li>The bag does not have to be full. An empty bag is worth 0.</li>
  <li>The answer can exceed 2<sup>31</sup>. It stays below 2<sup>53</sup>, so a
  JavaScript number holds it exactly.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>From 1 to 5 &times; 10<sup>4</sup> item types; <code>values</code> and <code>counts</code> have one entry per type.</li>
  <li>Each value is a whole number from 0 to 10<sup>5</sup>, and each type has from 1 to 10<sup>9</sup> copies.</li>
  <li>The capacity is a whole number from 0 to 10<sup>9</sup>.</li>
</ul>
<p><strong>Follow-up:</strong> the textbook bounded knapsack is O(n x W) and
does not finish when W is 10<sup>9</sup>. Can you do it in O(n log n)? Can
you do it in O(n)?</p>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'Many bags',
      goal: 'Sort once, answer each bag in O(log n)',
      description: 'Same items, a list of bag sizes, one answer per bag.',
      statement: `
<p>The items are the same as level 1. You are also given a list of bag sizes,
<code>capacities</code>.</p>
<p>Implement <code>maxValues(values, counts, capacities)</code>. For each
size, return the largest total value a bag of that size can hold, in the
same order as <code>capacities</code>.</p>
<ul>
  <li>Each bag is packed independently from the full set of copies. Bags do
  not share copies.</li>
  <li>Sizes can repeat and come in any order. The list can be empty.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>As in level 1, plus up to 5 &times; 10<sup>4</sup> bag sizes, possibly none, each a whole number from 0 to 10<sup>9</sup>.</li>
</ul>
<p><strong>Follow-up:</strong> running level 1 once per bag is O(n) per bag,
and a hidden case has 5,000 types and 8,000 bags. Can each bag cost
O(log n) after one O(n log n) step?</p>
`,
    },
  ],
  hints: [
    'Every copy weighs the same, so any copy can be swapped for any other without changing the weight. Which copies should a bag of W hold?',
    'The W most valuable copies. Sort the types by value, highest first, and take min(count, room left) of each until the bag is full.',
    'Never loop over the copies one by one: a single type can have 10^9 of them. Take a whole type at once with a multiplication.',
    'For O(n): you only need the value t of the last type that goes in. Quickselect on the values, weighted by counts, finds it, then everything above t goes in whole and t fills the rest.',
    'Level 2: after sorting, keep prefix sums of counts and of value times count. A bag of size c takes whole types while the prefix count is at most c, which a binary search finds, then part of the next type.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Does every item weigh 1?</strong> Yes, every copy. That one fact decides the whole question, so make sure of it.</li>
  <li><strong>Must the bag be full?</strong> No. With values of at least 0 it never hurts to fill it, so this does not change the answer.</li>
  <li><strong>How big can the counts and W be?</strong> Up to 10<sup>9</sup>. That rules out a table over the capacity and any loop over single copies.</li>
  <li><strong>Overflow?</strong> 10<sup>9</sup> copies worth 10<sup>5</sup> is 10<sup>14</sup>, past 32 bits. Use 64-bit integers in Java or C++.</li>
</ul>

<h3>Why the DP is a trap</h3>
<p>Bounded knapsack is usually a table: best value for each capacity from 0
to W, item by item. That is O(n x W), which is 10<sup>14</sup> steps here.
Equal weights remove the reason for the table. If the bag holds a copy worth
3 and leaves out a copy worth 7, swapping them keeps the weight and raises
the value. So the best bag holds the W most valuable copies, full stop. It
is a top k question in a knapsack costume.</p>

<h3>Level 1: sort and take from the top</h3>
<pre><code>def maxPackedValue(self, values, counts, capacity):
    total, room = 0, capacity
    for value, count in sorted(zip(values, counts), reverse=True):
        if room == 0:
            break
        take = min(count, room)
        total += take * value
        room -= take
    return total</code></pre>
<p>O(n log n) for the sort, O(n) space for the pairs.</p>

<h3>The O(n) answer: weighted quickselect</h3>
<p>The sort orders every type, but only one thing matters: the value
<code>t</code> of the type that the bag stops in. Everything worth more than
<code>t</code> goes in whole, and <code>t</code> fills what is left. Finding
<code>t</code> is a weighted selection.</p>
<pre><code>def pack(items, room):                  # items: (value, count) pairs
    total = 0
    while items and room &gt; 0:
        pivot = random.choice(items)[0]
        high = [(v, c) for v, c in items if v &gt; pivot]
        same = sum(c for v, c in items if v == pivot)
        high_count = sum(c for v, c in high)
        if high_count &gt;= room:          # the bag stops above the pivot
            items = high
            continue
        total += sum(v * c for v, c in high)   # all of these go in
        room -= high_count
        take = min(same, room)
        total += take * pivot
        room -= take
        items = [(v, c) for v, c in items if v &lt; pivot]
    return total</code></pre>
<p>Each round keeps one side of the pivot, so the expected work is
n + n/2 + n/4 + ... = O(n), the same argument as quickselect. In an
interview, give the sort first, then say this and why it is linear. Writing
it fully is rarely expected.</p>

<h3>Level 2: many bags, sort once</h3>
<p>Quickselect is O(n) per bag, so q bags cost O(n q). Sorting once costs
O(n log n), and then every bag is a lookup.</p>
<pre><code>items = sorted(zip(values, counts), reverse=True)
used, worth = [0], [0]                  # prefix count and prefix value
for value, count in items:
    used.append(used[-1] + count)
    worth.append(worth[-1] + value * count)
for c in capacities:
    k = bisect_right(used, c) - 1       # whole types that fit
    best = worth[k]
    if k &lt; len(items):
        best += (c - used[k]) * items[k][0]
    answers.append(best)</code></pre>
<p>O(n log n + q log n) time. This is the trade-off worth saying out loud:
one query wants quickselect, many queries want a sort.</p>

<h3>Common traps</h3>
<ul>
  <li>Writing the O(n x W) table because the word knapsack came up.</li>
  <li>Expanding copies one at a time: 10<sup>9</sup> copies of one type is already too many.</li>
  <li>Sorting by count, or by value per count. Weight is 1, so value alone decides.</li>
  <li>The default JavaScript <code>sort()</code>, which compares numbers as strings.</li>
  <li>32-bit overflow on <code>take * value</code> in typed languages.</li>
  <li>Level 2: off by one in the binary search, taking a type that does not fit whole and then adding part of it again.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Weights of 1 and 2.</strong> Sort each group. For k copies of weight 2, the best bag is the top k of them plus the top W - 2k copies of weight 1, and prefix sums price each k quickly. The total is concave in k, so a binary search over k finds the best one. With arbitrary weights it is a real knapsack again.</li>
  <li><strong>A stream of item types</strong> with W fixed: a min heap of the W best copies, stored as (value, count) pairs.</li>
  <li><strong>Return the choice</strong>, not the value: the threshold <code>t</code> and how many copies of <code>t</code> were taken describe it.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () => import('./google-unit-knapsack.tests.json').then((module) => module.default as TestCase[]),
}
