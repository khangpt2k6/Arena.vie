import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './google-non-decreasing-run.leetcode.json'
import referenceJavaScript from './google-non-decreasing-run.reference.js?raw'
import referencePython from './google-non-decreasing-run.reference.py?raw'
import starterJavaScript from './google-non-decreasing-run.starter.js?raw'
import starterPython from './google-non-decreasing-run.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>A run is a contiguous stretch of an array that never goes down: each
number is at least the one before it. Each level adds one method to
<code>class Solution</code> in Python, or one function in JavaScript.</p>
<p>Level 1 finds the longest run. Level 2, the reported question, may change
one number first. Level 3 may delete one number instead.</p>
`

const source = `
<p>A Google Summer 2026 SDE intern candidate posted their two video rounds on
1point3acres on 7 October 2025,
<a href="https://www.1point3acres.com/interview/thread/1149091" target="_blank" rel="noreferrer">summer 26 SDE intern VO</a>.
The post itself is locked; the site summarizes it as two challenging
algorithm questions. In the public replies the poster pointed readers to
LeetCode 2050 and to a twist on the longest contiguous non-decreasing
subarray, deletion being one example of such a twist, and said the exact
problem was not on LeetCode. Asked to be specific, the poster confirmed that
the second question let you change one number.</p>
<p>The
<a href="https://www.1point3acres.com/interview/problems/company/google" target="_blank" rel="noreferrer">1point3acres Google question bank</a>
lists a longest non-decreasing subarray with one replacement: 3 reports,
phone screen and onsite, last on 4 October 2026, no level given, text
locked.</p>
<p>The exact statement is not public, so this one is reconstructed from those
replies: level 2 is the confirmed question, level 3 is the deletion variant
the poster mentioned, and level 1 is the warm-up both build on. Examples and
limits are this version's.</p>
`

export const googleNonDecreasingRun: Problem = {
  slug: 'google-non-decreasing-run',
  title: 'Longest Non-Decreasing Run',
  difficulty: 'Medium',
  budgetMinutes: 35,
  companies: ['google'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Arrays', 'Dynamic programming', 'Prefix and suffix arrays'],
  oopFocus: [
    'Precompute the run ending at each index and the run starting at each index',
    'See that one change or deletion can only join the two runs around it',
    'Check the edge positions separately instead of padding the array',
  ],
  summary:
    'The longest contiguous non-decreasing stretch of an array, then the longest after changing one number, then after deleting one, each in one pass.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 10,
      title: 'Longest run',
      goal: 'One pass with a running length',
      description: 'The longest contiguous non-decreasing subarray.',
      statement: `
<p>Return the length of the longest contiguous subarray of
<code>nums</code> in which every number is greater than or equal to the one
before it.</p>
<ul>
  <li>Equal neighbours are allowed: <code>[3, 3]</code> is a run of 2.</li>
  <li>A single number is a run of 1.</li>
</ul>
<p>Write <code>longestRun(nums)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= nums.length &lt;= 10<sup>5</sup></code></li>
  <li><code>-10<sup>9</sup> &lt;= nums[i] &lt;= 10<sup>9</sup></code></li>
</ul>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'Change one number',
      goal: 'Join the runs on either side of one position',
      description: 'The reported question: you may change one number to any value first.',
      statement: `
<p>Before measuring, you may change at most one element of
<code>nums</code> to any integer you like. Return the length of the longest
contiguous non-decreasing subarray you can end up with.</p>
<ul>
  <li>Changing nothing is allowed.</li>
  <li>The new value does not have to be in the array or inside the range of
  the constraints.</li>
</ul>
<p>Write <code>longestRunOneChange(nums)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>Same as level 1.</li>
</ul>
<p><strong>Follow-up:</strong> trying every position and re-measuring is
O(n<sup>2</sup>), and hidden cases have 10,000 numbers with a time limit.
Can you do it in O(n)?</p>
`,
    },
    {
      level: 3,
      minutes: 10,
      title: 'Delete one number',
      goal: 'The same join, without counting the removed number',
      description: 'You may delete one number instead of changing it.',
      statement: `
<p>This time you may delete at most one element of <code>nums</code> (the
rest close up, keeping their order). Return the length of the longest
contiguous non-decreasing subarray you can end up with.</p>
<ul>
  <li>Deleting nothing is allowed, so the answer is never less than level 1's.</li>
  <li>The deleted number does not count toward the length.</li>
</ul>
<p>Write <code>longestRunOneDelete(nums)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>Same as level 1.</li>
</ul>
`,
    },
  ],
  hints: [
    'Level 1: walk once and keep the length of the run that ends at the current index. It grows by one when nums[i - 1] <= nums[i] and resets to 1 otherwise.',
    'Level 2: store that length for every index, ends[i], and do the same from the right, starts[i]: the longest run that starts at i.',
    'Changing nums[i] can only help the run ending at i - 1 and the run starting at i + 1. If nums[i - 1] <= nums[i + 1], set nums[i] to nums[i - 1] and both join: ends[i - 1] + 1 + starts[i + 1].',
    'If nums[i - 1] > nums[i + 1], no value fits between them. The change still extends one side: ends[i - 1] + 1 or 1 + starts[i + 1].',
    'Level 3: deleting nums[i] joins the same two runs under the same condition, but the deleted number is gone: ends[i - 1] + starts[i + 1].',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Non-decreasing or increasing?</strong> Non-decreasing: equal neighbours are fine. Strictly increasing changes every <code>&lt;=</code> to <code>&lt;</code> and, at level 2, needs room for a value strictly between the neighbours.</li>
  <li><strong>Any value for the change?</strong> Here yes, any integer. If the value has to come from the array, or be within some range, the join condition changes.</li>
  <li><strong>Exactly one change, or at most one?</strong> At most. With exactly one it is the same answer, since you can always change a number to itself.</li>
</ul>

<h3>Level 1: a running length</h3>
<pre><code>def longestRun(self, nums):
    best = run = 1
    for i in range(1, len(nums)):
        run = run + 1 if nums[i - 1] &lt;= nums[i] else 1
        best = max(best, run)
    return best</code></pre>
<p>O(n) time, O(1) space.</p>

<h3>Level 2: runs ending and starting at each index</h3>
<p>Let <code>ends[i]</code> be the longest run that ends at <code>i</code> and
<code>starts[i]</code> the longest that starts at <code>i</code>. Both are
level 1, once from each side. Now look at changing <code>nums[i]</code>. The
new value only touches the run on its left, which is at most
<code>ends[i - 1]</code> long, and the run on its right, at most
<code>starts[i + 1]</code>.</p>
<ul>
  <li>If <code>nums[i - 1] &lt;= nums[i + 1]</code>, set <code>nums[i]</code> to <code>nums[i - 1]</code>. Both sides join: <code>ends[i - 1] + 1 + starts[i + 1]</code>.</li>
  <li>Otherwise no value fits, and the best is to extend one side: <code>max(ends[i - 1], starts[i + 1]) + 1</code>.</li>
  <li>At the two ends there is only one side: <code>1 + starts[1]</code> and <code>ends[n - 2] + 1</code>.</li>
</ul>
<pre><code>ends, starts = runs(nums)
best = max(1 + starts[1], ends[n - 2] + 1)
for i in range(1, n - 1):
    if nums[i - 1] &lt;= nums[i + 1]:
        best = max(best, ends[i - 1] + 1 + starts[i + 1])
    else:
        best = max(best, ends[i - 1] + 1, 1 + starts[i + 1])</code></pre>
<p>Changing nothing never beats this: a longest run either has a neighbour
that can be changed to extend it, or it is the whole array, which the end
cases already count. O(n) time and space. The space can drop to O(1) by
keeping the previous run's length while walking, but the two arrays are
easier to get right in 45 minutes.</p>

<h3>Level 3: delete instead of change</h3>
<pre><code>best = max(ends)                          # delete nothing
for i in range(1, n - 1):
    if nums[i - 1] &lt;= nums[i + 1]:
        best = max(best, ends[i - 1] + starts[i + 1])</code></pre>
<p>The same join, minus the number that is gone. When the join fails, a
deletion only shortens things, so there is no "extend one side" case, and
deleting an end of the array never helps.</p>

<h3>Common traps</h3>
<ul>
  <li><code>&lt;</code> instead of <code>&lt;=</code>, which splits runs of equal values.</li>
  <li>Level 2: comparing <code>nums[i - 1]</code> with <code>nums[i]</code> instead of with <code>nums[i + 1]</code>. The number being changed does not matter at all.</li>
  <li>Level 2: forgetting the first and last positions, or indexing <code>ends[-1]</code> in Python by accident.</li>
  <li>Level 2: arrays of length 1 and 2. Any array of length 2 is fixable, so the answer is 2.</li>
  <li>Level 3: adding 1 for the deleted number, or letting the answer drop below level 1's.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Which number to change?</strong> Keep the index that produced the best value.</li>
  <li><strong>The longest non-decreasing subsequence</strong> (not contiguous): LeetCode 300 with <code>bisect_right</code>, O(n log n).</li>
  <li><strong>Strictly increasing.</strong> With one deletion (LeetCode 1909 asks whether one removal makes the whole array strictly increasing) the join needs <code>nums[i - 1] &lt; nums[i + 1]</code>. With one change it needs <code>nums[i + 1] - nums[i - 1] &gt;= 2</code>, so an integer fits strictly between.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./google-non-decreasing-run.tests.json').then((module) => module.default as TestCase[]),
}
