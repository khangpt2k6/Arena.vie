import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './adobe-unique-cost.leetcode.json'
import referenceJavaScript from './adobe-unique-cost.reference.js?raw'
import referencePython from './adobe-unique-cost.reference.py?raw'
import starterJavaScript from './adobe-unique-cost.starter.js?raw'
import starterPython from './adobe-unique-cost.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>An array has repeated values. The only move is to add 1 to one element,
and you keep moving until no two elements are equal. Level 1 counts the
moves. Level 2 gives every element its own price per move, and asks for the
cheapest way to make the array unique. Each level adds one method to
<code>class Solution</code> in Python, or one function in JavaScript.</p>
`

const source = `
<p>An Adobe Software Engineer intern candidate in North America posted their
take home assessment on
<a href="https://www.interviewdb.io/warren/adobe-software-engineer-intern-coding-take-home-assessment-d6885c22" target="_blank" rel="noreferrer">InterviewDB</a>,
dated 17 September 2026. The preview on the public
<a href="https://www.interviewdb.io/warren/company/adobe" target="_blank" rel="noreferrer">Adobe page</a>
gives the statement: two arrays <code>nums</code> and <code>costs</code> of
the same length, one operation that increments <code>nums[i]</code> by 1 for
<code>costs[i]</code>, and the minimum total cost to make every element
unique. That is level 2 here. The post needs a login past the preview, so the
constraints and the function name are this version's.</p>
<p>Level 1 is not from the report. It is LeetCode 945, Minimum Increment to
Make Array Unique, the same question with every cost equal to 1. It is the
warm-up most people have seen, and solving it first makes it clear what the
costs change: with equal prices it does not matter which copy moves, and with
different prices it is the whole question.</p>
`

export const adobeUniqueCost: Problem = {
  slug: 'adobe-unique-cost',
  title: 'Make Array Unique at Minimum Cost',
  difficulty: 'Hard',
  budgetMinutes: 45,
  companies: ['adobe'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Greedy', 'Sorting', 'Heap'],
  oopFocus: [
    'Sweep values upward and carry the elements that still need a slot',
    'Decide who moves with an exchange argument, not by trying both',
    'Keep a running sum next to the heap so a step costs O(log n), not O(n)',
  ],
  summary:
    'Make every element of an array distinct using only +1 moves: first count the moves (LeetCode 945), then do it at minimum cost when each element has its own price per move.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'Count the moves',
      goal: 'Sort, then push each value up to the first free slot',
      description: 'LeetCode 945: every move costs 1.',
      statement: `
<p>Some values in <code>nums</code> repeat. A move raises one element by
exactly 1, and you may make as many moves as you like, on any elements. How
few moves does it take until no two elements hold the same value?</p>
<ul>
  <li>Nothing can be lowered. Every move goes up by one.</li>
  <li>If all values already differ, the answer is 0.</li>
</ul>
<p>Write <code>minIncrementForUnique(nums)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= nums.length &lt;= 10<sup>5</sup></code></li>
  <li><code>0 &lt;= nums[i] &lt;= 10<sup>9</sup></code></li>
  <li>The answer can be larger than 2<sup>31</sup> - 1.</li>
</ul>
<p><strong>Follow-up:</strong> adding 1 at a time until nothing collides
can take O(n<sup>2</sup>) moves. A hidden case has 20,000 copies of one
value with a time limit. Can you count the moves without making them?</p>
`,
    },
    {
      level: 2,
      minutes: 30,
      title: 'Every element has a price',
      goal: 'The most expensive waiting element keeps the slot',
      description: 'The take home question from the report.',
      statement: `
<p>Same moves, but now they are not free. Element <code>i</code> sits at
<code>nums[i]</code>, and each time you raise it by one you pay
<code>costs[i]</code>. The two arrays have the same length <code>n</code>.
Find the cheapest total bill that leaves every element on a different
value.</p>
<ul>
  <li>Raising element <code>i</code> by <code>d</code> in total costs <code>d * costs[i]</code>.</li>
  <li>Which elements move matters now. With <code>nums = [1, 1]</code> and <code>costs = [5, 2]</code>, moving the second one costs 2, moving the first costs 5.</li>
  <li>With every cost equal to 1 this is level 1.</li>
</ul>
<p>Write <code>minCostToMakeUnique(nums, costs)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= n &lt;= 10<sup>5</sup></code>, and <code>costs.length == n</code></li>
  <li><code>0 &lt;= nums[i] &lt;= 10<sup>9</sup></code></li>
  <li><code>1 &lt;= costs[i] &lt;= 10<sup>4</sup></code></li>
  <li>The answer fits in a 64 bit signed integer, and is below 2<sup>53</sup>.</li>
</ul>
<p><strong>Follow-up:</strong> stepping through every value from the
smallest to the largest is fine for small values and far too slow when they
reach 10<sup>9</sup>. Hidden cases have 15,000 equal values, or values 10<sup>9</sup> apart, with a time limit. Can
you do it in O(n log n)?</p>
`,
    },
  ],
  hints: [
    'Level 1: sort. Walk the values keeping the smallest value nothing has taken yet. A value below it has to rise to it, which costs the difference.',
    'Level 2: the final values still form a sweep from small to large, but at each value you may have several elements competing for it. Exactly one of them can stay.',
    'Exchange argument: two elements are waiting for the same slot. Whoever gets it stops paying, the other keeps paying its cost for every further step. So the one with the larger cost should take the slot.',
    'Keep the waiting elements in a max heap of costs. At each slot pop the most expensive one, and everyone left in the heap pays one step: add the sum of the heap. Track that sum in a variable instead of adding up the heap each time.',
    'When the heap is empty, jump the slot straight to the next value in sorted order. Never walk the empty values one by one.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Can a value go down?</strong> No. Only +1 moves. That is what makes a left to right sweep work.</li>
  <li><strong>Is there an upper limit on the final values?</strong> No. They can go past the largest input value.</li>
  <li><strong>Can a cost be 0?</strong> Not here. A zero cost element could absorb every collision for free, which changes nothing in the algorithm, but ask.</li>
  <li><strong>How large is the answer?</strong> n equal values push the last one n - 1 steps, so moves are about n<sup>2</sup>/2, and with costs it is up to about 5 * 10<sup>13</sup>. Use 64 bit integers in Java or C++.</li>
</ul>

<h3>Level 1: the first free slot</h3>
<pre><code>def minIncrementForUnique(self, nums):
    moves, next_free = 0, None
    for v in sorted(nums):
        if next_free is not None and v &lt; next_free:
            moves += next_free - v
            v = next_free
        next_free = v + 1
    return moves</code></pre>
<p>After sorting, each value goes to the smallest slot at or above it that
the earlier values left free. With equal costs it does not matter which
copy of a value ends up where, only how far the values travel in total, and
this assignment keeps every distance as small as it can be. O(n log n) for
the sort. A counting sort over the values gets O(n + max) when values are
small, which is LeetCode's intended trick for values up to 10<sup>5</sup>.</p>

<h3>Level 2: who keeps the slot</h3>
<p>Picture the sweep again. At some slot, several elements are standing at
or below it with nowhere else to go: the ones whose value is exactly the
slot, plus those pushed up from earlier slots. One of them can stay; the
others all move up one and come back to the question at the next slot.</p>
<p>Say two of them have costs a &gt; b. Whichever stays stops paying. The
other pays its cost again for every further step. If b stays, a keeps
paying; if a stays, b keeps paying. Since a &gt; b, letting a stay is never
worse, and swapping their final positions in any solution where b stayed
cannot raise the cost. So the most expensive waiting element always keeps
the slot.</p>
<pre><code>def minCostToMakeUnique(self, nums, costs):
    items = sorted(zip(nums, costs))
    heap, waiting_cost, total = [], 0, 0
    i, n, slot = 0, len(items), 0
    while i &lt; n or heap:
        if not heap:
            slot = items[i][0]                # jump over empty values
        while i &lt; n and items[i][0] == slot:
            heappush(heap, -items[i][1])
            waiting_cost += items[i][1]
            i += 1
        waiting_cost -= -heappop(heap)        # the most expensive one stays
        total += waiting_cost                 # the rest move up one
        slot += 1
    return total</code></pre>
<p>Each element is pushed once and popped once, and every pass through the
loop pops exactly one element, so there are n passes. With the sort that is
O(n log n) time and O(n) space, whatever the size of the values.</p>

<h3>Common traps</h3>
<ul>
  <li>Level 2 with the level 1 rule: moving the later copy, or the copy with the smaller index, instead of the cheaper one.</li>
  <li>Moving the cheapest element to the next slot only, then forgetting that it may collide again and must be weighed against the elements already there.</li>
  <li>Adding up the heap at every slot instead of keeping the running sum: O(n<sup>2</sup>) when all values are equal.</li>
  <li>Stepping <code>slot</code> through empty values one by one. With values up to 10<sup>9</sup> that never finishes.</li>
  <li>In JavaScript, <code>sort()</code> without a comparator sorts as strings, and there is no built in heap, so you need a small one.</li>
</ul>

<h3>Follow-ups the interviewer may reach for</h3>
<ul>
  <li><strong>Return the final array.</strong> Record the slot each element takes when it is popped, keyed by its index.</li>
  <li><strong>Values arrive one at a time.</strong> Level 1 becomes the union find "next free slot" trick: each taken slot points to the next one, with path compression.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./adobe-unique-cost.tests.json').then((module) => module.default as TestCase[]),
}
