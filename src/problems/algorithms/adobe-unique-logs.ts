import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './adobe-unique-logs.leetcode.json'
import referenceJavaScript from './adobe-unique-logs.reference.js?raw'
import referencePython from './adobe-unique-logs.reference.py?raw'
import starterJavaScript from './adobe-unique-logs.starter.js?raw'
import starterPython from './adobe-unique-logs.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>A system writes activity codes to a log. Reading the log from the start,
each step costs the number of different codes seen so far. You may put the
logs in any order you like, and the job is to make the total as small as
possible. Each level adds one method to <code>class Solution</code> in
Python, or one function in JavaScript.</p>
<p>Level 1 is the question from the report. Level 2 asks for the order
itself, which is a good way to check that the greedy is really right.</p>
`

const source = `
<p>An Adobe Software Engineering Intern candidate posted on
<a href="https://www.interviewdb.io/warren/adobe-software-engineering-intern-coding-onsite-b8e7b633" target="_blank" rel="noreferrer">InterviewDB</a>
about a coding round on 11 November 2025. They got a single question with
25 minutes for it, and no follow-ups beyond making it faster. The post is a
phone photo of a HackerRank style screen titled "Minimize Unique Logs Over
Time". It is readable on the public
<a href="https://www.interviewdb.io/warren/company/adobe" target="_blank" rel="noreferrer">Adobe page</a>
of InterviewDB; the post itself needs a login.</p>
<p>Level 1 follows the task in that photo: the cost is the sum over every
prefix of the number of distinct codes in it, the logs may be reordered, and
the answer is the minimum cost. The wording and the examples here are this
version's own. The photo cuts off before the constraints and the function
name, so the limits and the name <code>minimumCost</code> are this version's
too. Level 2 is not from the report.
It asks for the order that reaches the minimum, which is what an interviewer
reaches for when they want you to prove the greedy rather than state it.</p>
`

export const adobeUniqueLogs: Problem = {
  slug: 'adobe-unique-logs',
  title: 'Minimize Unique Logs',
  difficulty: 'Easy',
  budgetMinutes: 25,
  companies: ['adobe'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Greedy', 'Hash map', 'Sorting'],
  oopFocus: [
    'Turn a cost over orders into a cost over first appearances',
    'Count with a hash map, then sort the counts, not the logs',
    'Back the greedy with an exchange argument before coding it',
  ],
  summary:
    'Reorder a log of activity codes so the running count of distinct codes adds up to as little as possible, then return that order.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'Minimum cost',
      goal: 'Most frequent code first, one block per code',
      description: 'The question from the report.',
      statement: `
<p><code>logs</code> holds activity codes, and the same code usually shows
up more than once. Read the logs in some order. After each one, note how
many different codes you have met so far. The cost of that order is the sum
of all those notes.</p>
<p>You choose the order. Return the smallest cost any order can reach.</p>
<ul>
  <li>The order <code>[4, 9, 9, 4]</code> has prefixes with 1, 2, 2 and 2 distinct codes, so it costs 7.</li>
  <li>Every log has to be used exactly once. Only the order changes.</li>
</ul>
<p>Write <code>minimumCost(logs)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= logs.length &lt;= 10<sup>5</sup></code></li>
  <li><code>1 &lt;= logs[i] &lt;= 10<sup>9</sup></code></li>
  <li>The answer can be larger than 2<sup>31</sup> - 1.</li>
</ul>
<p><strong>Follow-up:</strong> trying orders is hopeless, and even
computing the cost of one order by recounting each prefix is
O(n<sup>2</sup>). A hidden case has 20,000 logs with a time limit. Can you do
it in O(n log n), or O(n) plus a sort of the counts?</p>
`,
    },
    {
      level: 2,
      minutes: 10,
      title: 'The order',
      goal: 'Build the cheapest order, ties broken by code',
      description: 'Return an order that reaches the minimum.',
      statement: `
<p>Same input. Return an order of <code>logs</code> whose cost is the
minimum from level 1.</p>
<p>Several orders can tie for the minimum. Return the one that is smallest
lexicographically: compare two orders at the first position where they
differ, and the one with the smaller code there comes first.</p>
<ul>
  <li><code>[3, 1, 3, 1]</code> has two cheapest orders, <code>[1, 1, 3, 3]</code> and <code>[3, 3, 1, 1]</code>. Return <code>[1, 1, 3, 3]</code>.</li>
  <li>The result holds every log exactly once.</li>
</ul>
<p>Write <code>arrangeLogs(logs)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= logs.length &lt;= 10<sup>5</sup></code></li>
  <li><code>1 &lt;= logs[i] &lt;= 10<sup>9</sup></code></li>
</ul>
<p><strong>Follow-up:</strong> say why no cheapest order can split a code
into two separate runs. That one sentence is the proof that the answer is a
list of blocks.</p>
`,
    },
  ],
  hints: [
    'Look at one code on its own. From the step where it first appears to the last step, it adds 1 to every count. So the total cost is the sum, over codes, of how many steps are left once that code first shows up.',
    'That means you want every code to appear as late as possible. Once a code has appeared, placing more copies of it is free, so use them all up before letting a new code in.',
    'If the codes go in as blocks, the k-th block is charged k per log in it. To make that small, give the biggest blocks the smallest multipliers: sort the counts from largest to smallest.',
    'Level 2: blocks in order of count, largest first. Codes with the same count cost the same in either order, so put the smaller code first.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Is the cost per step or per prefix?</strong> The same thing: one prefix per step, n of them, and each costs its number of distinct codes.</li>
  <li><strong>Must every log be used?</strong> Yes. The order changes, nothing is dropped.</li>
  <li><strong>How big can the answer get?</strong> With n different codes it is 1 + 2 + ... + n, about 5 * 10<sup>9</sup> for n = 10<sup>5</sup>. Use a 64 bit integer in Java or C++.</li>
</ul>

<h3>Turn the cost around</h3>
<p>The cost adds up the distinct count over the steps. Swap the sums: each
code adds 1 to the count of every step from its first appearance to the
end. If code c first appears at step f<sub>c</sub> (counting from 1) in a
log of n steps, the total is the sum over codes of
<code>n - f<sub>c</sub> + 1</code>. So the cheapest order is the one that
lets every code in as late as possible.</p>

<h3>Why blocks, and why largest first</h3>
<p>Suppose the cheapest order had a code that appears, then some other code
appears, then the first code again. Moving that later copy forward to sit
next to its earlier copy shifts the others back by one, which can only
delay first appearances. So each code is one block.</p>
<p>With blocks, the k-th block is charged k for each of its logs. Swapping
a bigger block in front of a smaller one never hurts: if block sizes
a &lt; b sit at positions k and k + 1, the cost is ka + (k + 1)b, and
swapping gives kb + (k + 1)a, which is smaller by b - a. So sort the counts
from largest to smallest and add up <code>k * count</code>.</p>
<pre><code>def minimumCost(self, logs):
    counts = sorted(Counter(logs).values(), reverse=True)
    return sum(k * c for k, c in enumerate(counts, start=1))</code></pre>
<p>Counting is O(n). Sorting the counts is O(d log d) for d distinct codes.
O(n) extra space at most.</p>

<h3>Level 2: write the blocks out</h3>
<pre><code>def arrangeLogs(self, logs):
    counts = Counter(logs)
    order = sorted(counts, key=lambda c: (-counts[c], c))
    return [c for c in order for _ in range(counts[c])]</code></pre>
<p>Blocks of equal size can be swapped at no cost, which is where the ties
come from. The smaller code first gives the lexicographically smallest of
them, because the first position where two cheapest orders differ is the
start of a block, and the smaller code wins there.</p>

<h3>Common traps</h3>
<ul>
  <li>Sorting by code, or keeping the input order, instead of sorting by count.</li>
  <li>Sorting the counts in increasing order. That gives the maximum.</li>
  <li>Building the order and then computing its cost with <code>len(set(prefix))</code> for every prefix: right answer, O(n<sup>2</sup>) time.</li>
  <li>In JavaScript, <code>sort()</code> with no comparator sorts as strings. Pass a comparator.</li>
  <li>Level 2: breaking ties by first appearance in the input instead of by code.</li>
</ul>

<h3>Follow-ups the interviewer may reach for</h3>
<ul>
  <li><strong>Maximum cost instead.</strong> Each code's first copy as early as possible: all distinct codes first, then the repeats. The total is d(d + 1)/2 + d(n - d).</li>
  <li><strong>Logs keep arriving.</strong> Keep the counts in a hash map. The answer needs the counts in sorted order, so keep a count of counts, or a sorted structure, and update it when a code's count grows by one.</li>
  <li><strong>Codes with weights.</strong> If code c costs w<sub>c</sub> per step once it has appeared, the exchange argument compares count<sub>a</sub> * w<sub>b</sub> with count<sub>b</sub> * w<sub>a</sub>, so sort by count / weight. That is the classic scheduling rule (Smith's rule).</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./adobe-unique-logs.tests.json').then((module) => module.default as TestCase[]),
}
