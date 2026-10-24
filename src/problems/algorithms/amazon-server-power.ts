import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './amazon-server-power.leetcode.json'
import referenceJavaScript from './amazon-server-power.reference.js?raw'
import referencePython from './amazon-server-power.reference.py?raw'
import starterJavaScript from './amazon-server-power.starter.js?raw'
import starterPython from './amazon-server-power.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>A fleet of servers sits in a row behind a load balancer, and each one has
a computational power. One operation picks a contiguous segment of servers
and adds the same amount to every server in it. Each level adds one method to
<code>class Solution</code> in Python, or one function in JavaScript.</p>
<p>Level 1 is the Amazon online assessment question as candidates reported
it. Level 2 turns it around: build a target from nothing, one unit at a
time, which is LeetCode 1526.</p>
`

const source = `
<p>Three LeetCode Discuss posts from 2026 describe this as the coding
question of the Amazon SDE intern online assessment, next to the AI assisted
repository debugging question of the new format. An
<a href="https://leetcode.com/discuss/post/8523471/amazon-sde-intern-oa-experience-by-kevin-4hnn/" target="_blank" rel="noreferrer">on campus OA on 2 September 2026</a>
calls it Make Power Non-decreasing and gives the AWS servers story and the
example <code>[3, 4, 1, 6, 2]</code> with answer 7. A
<a href="https://leetcode.com/discuss/post/8516494/amazon-sde-internship-2027-oa-experience-54ub/" target="_blank" rel="noreferrer">2027 internship OA report</a>
from September 2026 has the same example and says a heap worked but a single
running value was enough. An
<a href="https://leetcode.com/discuss/post/8428025/amazon-oa-question-on-campus-by-_dev_par-s5ir/" target="_blank" rel="noreferrer">on campus OA from July 2026</a>
adds the case <code>[3, 2, 1]</code> with answer 2, and says the two loop
brute force passed only some of the tests. None of the three gives the
constraints, so the ones here are this version's choice.</p>
<p>The reports are from intern candidates whose location is either India or
not stated. Amazon runs the same HackerRank OA pool for US interns, so treat
it as a likely OA question rather than a US final round question. Level 2 is
not from a report. It is LeetCode 1526, the same segment operation asked the
other way round, and a fair follow-up when you finish early.</p>
`

export const amazonServerPower: Problem = {
  slug: 'amazon-server-power',
  title: 'Non-decreasing Server Power',
  difficulty: 'Easy',
  budgetMinutes: 25,
  companies: ['amazon'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Greedy', 'Arrays', 'Difference Array'],
  oopFocus: [
    'Look at the gaps between neighbours instead of the values',
    'Add to a whole suffix so fixing one gap never opens another',
    'One pass and one running value, no heap and no simulation',
  ],
  summary:
    'Make server power non-decreasing with the least total added to contiguous segments, then build a target with the fewest +1 segment rounds.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 10,
      title: 'Non-decreasing',
      goal: 'Pay for every drop once',
      description: 'The OA question: the least total power added to sort the row.',
      statement: `
<p><code>power[i]</code> is the computational power of server
<code>i</code>. You may apply this operation as many times as you like:</p>
<ul>
  <li>choose a contiguous segment <code>[l, r]</code> and a positive integer <code>x</code>,</li>
  <li>add <code>x</code> to the power of every server from <code>l</code> to <code>r</code>.</li>
</ul>
<p>The goal is a row in non-decreasing order:
<code>power[0] &lt;= power[1] &lt;= ... &lt;= power[n - 1]</code>. Return the
smallest possible sum of the <code>x</code> values over all operations you
apply. A row that is already in order costs 0.</p>
<p>Write <code>minPowerAdded(power)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= power.length &lt;= 10<sup>5</sup></code></li>
  <li><code>1 &lt;= power[i] &lt;= 10<sup>9</sup></code></li>
  <li>The answer fits in a 64 bit integer, and below 2<sup>53</sup>, so a JavaScript number holds it exactly.</li>
</ul>
<p><strong>Follow-up:</strong> fixing each drop by adding to everything after
it is O(n<sup>2</sup>). Hidden cases have 30,000 servers with a time limit.
Can you do it in one pass?</p>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'Build a target',
      goal: 'Count the rises',
      description: 'LeetCode 1526: from all zeros to a target with +1 segment rounds.',
      statement: `
<p>New servers arrive with power 0. An upgrade round picks a contiguous
segment of servers and adds exactly 1 to each of them. Return the fewest
rounds that turn the all zero row into exactly <code>target</code>.</p>
<ul>
  <li>Every round adds 1, never more and never less.</li>
  <li>A server with target 0 is never upgraded, so no round may cover it.</li>
</ul>
<p>Write <code>minUpgradeRounds(target)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= target.length &lt;= 10<sup>5</sup></code></li>
  <li><code>0 &lt;= target[i] &lt;= 10<sup>9</sup></code></li>
</ul>
<p><strong>Follow-up:</strong> simulating the rounds costs as much as the
answer, which can be 10<sup>13</sup>. Count them without running them.</p>
`,
    },
  ],
  hints: [
    'Level 1: write d[i] = power[i] - power[i - 1]. The row is non-decreasing exactly when every d[i] is at least 0.',
    'An operation on [l, r] with x adds x to d[l] and takes x from d[r + 1]. Choosing r = n - 1 removes the second effect, so a suffix operation never hurts.',
    'Each negative d[i] needs at least -d[i] added at l = i, and no single operation helps two gaps. So the answer is the sum of the drops.',
    'Level 2: a round that covers server i - 1 can go on to cover server i or stop there. Only when target[i] is higher than target[i - 1] do new rounds have to start at i.',
    'Count target[0] rounds that start at index 0, then add max(0, target[i] - target[i - 1]) for every later i.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Can x be any size?</strong> Yes at level 1, any positive integer per operation. That is why only the total matters, not the number of operations.</li>
  <li><strong>Can I lower a server?</strong> No. Only additions, which is what makes a drop cost money.</li>
  <li><strong>Does equal count as in order?</strong> Yes, non-decreasing. <code>[2, 2]</code> costs nothing.</li>
  <li><strong>How big can the answer get?</strong> Up to about 10<sup>14</sup>. Use a 64 bit integer in Java or C++. In Python and JavaScript it is fine as is.</li>
</ul>

<h3>Level 1: the sum of the drops</h3>
<pre><code>def minPowerAdded(self, power):
    total = 0
    for i in range(1, len(power)):
        if power[i] &lt; power[i - 1]:
            total += power[i - 1] - power[i]
    return total</code></pre>
<p>Look at the gaps <code>d[i] = power[i] - power[i - 1]</code>. Adding
<code>x</code> to <code>[l, r]</code> raises <code>d[l]</code> by
<code>x</code> and lowers <code>d[r + 1]</code> by <code>x</code>. Every
other gap stays the same, because both neighbours moved together.</p>
<ul>
  <li><strong>Lower bound.</strong> Each operation raises at most one gap, by its own <code>x</code>. A gap of <code>-3</code> needs 3 added to it, so the total is at least the sum of all drops.</li>
  <li><strong>It is reachable.</strong> Take every operation to the end of the row (<code>r = n - 1</code>). Then nothing is lowered, and adding the drop at each <code>i</code> closes exactly that gap.</li>
</ul>
<p>On the example, <code>[3, 4, 1, 6, 2]</code> has drops of 3 (4 to 1) and
4 (6 to 2), so the answer is 7. Adding 3 to index 2 onward turns 6 into 9
and 2 into 5. The gap from 6 to 2 was 4 and is still 4 from 9 to 5, which is
why the second drop is measured on the original row.</p>
<p>O(n) time, O(1) space. One candidate used a heap and said afterwards
that a single running value would have done. That value is the previous
server, not the largest one so far: see the traps below.</p>

<h3>Level 2: count the rises</h3>
<pre><code>def minUpgradeRounds(self, target):
    rounds, previous = 0, 0
    for value in target:
        if value &gt; previous:
            rounds += value - previous
        previous = value
    return rounds</code></pre>
<p>Walk left to right. The rounds covering server <code>i - 1</code> number
<code>target[i - 1]</code>. If server <code>i</code> needs fewer, some of
them stop at <code>i - 1</code>, for free. If it needs more, the difference
has to be new rounds starting at <code>i</code>, because a round is
contiguous and none of the earlier ones can skip a server and come back.
Treating the left edge as a server with target 0 handles index 0.</p>
<p>It is the mirror image of level 1. Level 1 pays for every fall, level 2
for every rise. Both are the difference array read once.</p>

<h3>Complexity</h3>
<ul>
  <li>Level 1: O(n) time, O(1) extra space.</li>
  <li>Level 2: O(n) time, O(1) extra space.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Simulating: adding each drop to the rest of the row is right but O(n<sup>2</sup>), and that is the version the July 2026 candidate saw time out.</li>
  <li>Comparing with the running maximum instead of the previous server: <code>[5, 1, 5]</code> then costs 4 for the 1 and nothing more, which happens to be right, but <code>[5, 1, 3]</code> would charge 4 and 2 instead of 4. The suffix operation lifts the 3 along with the 1.</li>
  <li>Level 1 with <code>&lt;=</code> instead of <code>&lt;</code>: equal neighbours cost nothing, so it does not change the sum, but it shows you have not pinned down "non-decreasing".</li>
  <li>Level 2: forgetting the first server, which needs <code>target[0]</code> rounds of its own.</li>
  <li>32 bit overflow in a typed language. Some hidden answers are in the billions, past 2<sup>31</sup>.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Return the operations, not just the total.</strong> One suffix operation per drop: <code>(i, n - 1, power[i - 1] - power[i])</code>.</li>
  <li><strong>Fewest operations instead of least power.</strong> Still one per drop, since x is free. The count of drops.</li>
  <li><strong>Make it strictly increasing.</strong> Subtract <code>i</code> from <code>power[i]</code> first, and the strict version becomes the non-decreasing one.</li>
  <li><strong>Each operation may only add 1.</strong> The level 1 answer does not change: it is now a count of operations instead of a sum of x values.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./amazon-server-power.tests.json').then((module) => module.default as TestCase[]),
}
