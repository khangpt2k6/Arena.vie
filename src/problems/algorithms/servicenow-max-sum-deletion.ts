import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './servicenow-max-sum-deletion.leetcode.json'
import referenceJavaScript from './servicenow-max-sum-deletion.reference.js?raw'
import referencePython from './servicenow-max-sum-deletion.reference.py?raw'
import starterJavaScript from './servicenow-max-sum-deletion.starter.js?raw'
import starterPython from './servicenow-max-sum-deletion.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Two questions about the best total of a subarray, a run of elements that
sit next to each other in an integer array.</p>
<p>Implement the following methods in the provided <code>Solution</code> class
(top-level functions in JavaScript). Each level adds one method. Level 1 is
the well-known version of the task, and level 2 is the changed version from
the reported round.</p>
`

const source = `
<p><a href="https://www.fastprep.io/problems/service-now-maximum-subarray-sum-with-one-deletion" target="_blank" rel="noreferrer">FastPrep</a>
lists Maximum Subarray Sum with One Deletion as a ServiceNow phone screen
question (one report, last seen November 2026). It was the first coding round
of a full-time loop for a Senior Software Engineer (IC3) role in Bengaluru.
After a talk about recent projects, the candidate got a changed form of the
well-known largest-sum subarray problem: the chosen subarray may drop one of
its elements to raise its total.</p>
<p>The report gives no examples and no limits. FastPrep's judged version is
the same task as LeetCode 1186: at most one element deleted, what is left
must not be empty, and up to 10<sup>5</sup> values from -10<sup>4</sup> to
10<sup>4</sup>. That is level 2 here, with the same limits. Level 1, the
unchanged task (LeetCode 53, Maximum Subarray), is this site's addition: it
is the version the interviewer changed, and its scan is what level 2 builds
on. FastPrep rates it Medium. The examples here are this site's own.</p>
<p>That is a senior full-time report from India, not an intern one. Closer
to the intern loop, a ServiceNow Associate Software Engineer intern
candidate in India
<a href="https://leetcode.com/discuss/post/7043950/" target="_blank" rel="noreferrer">wrote up their rounds on LeetCode Discuss</a>
in August 2025. One round was a "modified Kadane" question, with no more
detail than that. It supports level 1 as the base task. The one-deletion
change of level 2 is a likely form of that modification, but the post does
not say which change it was.</p>
`

export const servicenowMaxSumDeletion: Problem = {
  slug: 'servicenow-max-sum-deletion',
  title: 'Maximum Subarray Sum with One Deletion',
  difficulty: 'Medium',
  budgetMinutes: 35,
  companies: ['servicenow'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Dynamic programming', 'Arrays', 'Kadane'],
  oopFocus: [
    'Define the state as the best answer that ends exactly at this index',
    'Add a second state for "deletion used" instead of trying every element to delete',
    'Keep the all-negative array in mind: the answer can be negative but never empty',
  ],
  summary:
    'The largest sum of a run of neighbouring elements (LeetCode 53), then the same when one element of the run may be deleted (LeetCode 1186).',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'Largest sum',
      goal: "Kadane's scan",
      description: 'The largest total of any subarray.',
      statement: `
<p>You are given an integer array <code>arr</code>. A
<strong>subarray</strong> is a non-empty run of elements that sit next to
each other in <code>arr</code>.</p>
<p>Implement <code>maxSubArray(arr)</code>. Return the largest sum that any
subarray has.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= arr.length &lt;= 10<sup>5</sup></code></li>
  <li><code>-10<sup>4</sup> &lt;= arr[i] &lt;= 10<sup>4</sup></code></li>
</ul>
<p><strong>Follow-up:</strong> adding up every subarray takes
O(n<sup>2</sup>) time, and a hidden case holds 12,000 values. Can you do it
in one pass, with O(1) extra space?</p>
`,
    },
    {
      level: 2,
      minutes: 20,
      title: 'One deletion',
      goal: 'A second running total',
      description: 'The changed task: one element of the subarray may go.',
      statement: `
<p>Same array, with one new move. Pick a subarray, then you may delete
<strong>at most one</strong> element from it. Return the largest sum of the
elements that are left.</p>
<ul>
  <li>Deleting is optional. You can keep the subarray as it is.</li>
  <li>What is left must not be empty, so you cannot pick a single element and then delete it.</li>
  <li>Only one element can go, even when the subarray holds several negative values.</li>
</ul>
<p>Implement <code>maximumSum(arr)</code>.</p>
<p><strong>Why this is harder:</strong> level 1 drops a run as soon as its
total turns negative. Now a negative value in the middle may be worth
crossing, because deleting it joins the two sides. One running total no
longer tells you enough.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= arr.length &lt;= 10<sup>5</sup></code></li>
  <li><code>-10<sup>4</sup> &lt;= arr[i] &lt;= 10<sup>4</sup></code></li>
</ul>
<p><strong>Follow-up:</strong> trying every subarray and every element to
delete is O(n<sup>3</sup>), and a hidden case holds 12,000 values. Can you
keep it to one pass, O(n) time and O(1) extra space?</p>
`,
    },
  ],
  hints: [
    'Level 1: look at the best subarray that ends exactly at index i. It is either arr[i] alone, or the best subarray ending at i - 1 with arr[i] added. Nothing else can beat both.',
    'So ending = max(arr[i], ending + arr[i]), and the answer is the largest value ending ever takes. Start both at arr[0], not at 0, so an all-negative array returns its largest value.',
    'Level 2: keep a second total next to the first: the best subarray ending at i that has already used its one deletion.',
    'That second total either deletes arr[i] itself, which leaves the no-deletion total for i - 1, or deleted something earlier and keeps arr[i], which is the second total for i - 1 plus arr[i]. Take the larger, and compute it before you move the first total.',
    'Another route: from the left, the best run ending at each i, and from the right, the best run starting at each i. Deleting arr[i] joins left[i - 1] and right[i + 1]. It costs two arrays instead of two variables.',
    'Check the all-negative array: a deletion needs a subarray of two or more, and what is left is still negative, so the answer is the largest single value.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Can the subarray be empty?</strong> No. With only negative values the answer is the largest one, not 0.</li>
  <li><strong>Must you delete?</strong> No. At most one deletion, and none is fine.</li>
  <li><strong>Can the deletion empty the subarray?</strong> No. A one-element subarray cannot lose its element.</li>
  <li><strong>How big?</strong> Up to 10<sup>5</sup> values, so O(n<sup>2</sup>) is out. Every sum stays within 10<sup>9</sup> in absolute value, which fits a 32-bit integer.</li>
</ul>

<h3>Level 1: Kadane's scan</h3>
<pre><code>def maxSubArray(self, arr):
    best = ending = arr[0]
    for x in arr[1:]:
        ending = max(x, ending + x)   # extend, or start over at x
        best = max(best, ending)
    return best</code></pre>
<p><code>ending</code> is the best sum of a subarray that ends at the current
index. That subarray is either the current element alone or the best one
ending a step earlier with the current element added, so when the old total
is negative, starting over wins. Starting from <code>arr[0]</code> instead of
0 is what makes an all-negative array return its largest element.</p>

<h3>Level 2: a second running total</h3>
<pre><code>def maximumSum(self, arr):
    kept = best = arr[0]   # best run ending here, nothing deleted
    dropped = 0            # best run ending here, one element deleted
    for x in arr[1:]:
        dropped = max(dropped + x, kept)   # keep x after an earlier delete, or delete x
        kept = max(kept + x, x)
        best = max(best, kept, dropped)
    return best</code></pre>
<p>A run ending at <code>i</code> that has used its deletion either deleted
<code>arr[i]</code> itself, which leaves the best no-deletion run ending at
<code>i - 1</code>, or deleted something earlier and keeps
<code>arr[i]</code>. So <code>dropped</code> has to be computed from the old
<code>kept</code>, before <code>kept</code> moves.</p>
<p>The 0 that <code>dropped</code> starts with stands for "the first element
deleted". That leaves nothing, which is not allowed, so it is never compared
with <code>best</code> on its own. It only counts once the next element joins
it, and then something is left.</p>
<p>The same answer comes from two arrays: <code>left[i]</code>, the best run
ending at <code>i</code>, and <code>right[i]</code>, the best run starting at
<code>i</code>. Deleting <code>arr[i]</code> gives
<code>left[i - 1] + right[i + 1]</code>. Take the best of those and the level
1 answer. It is easier to explain out loud and costs O(n) space.</p>

<h3>Complexity</h3>
<ul>
  <li>Both levels: O(n) time and O(1) extra space.</li>
  <li>The two-array version of level 2: O(n) time and O(n) space.</li>
  <li>Brute force: O(n<sup>2</sup>) for level 1 with running sums, O(n<sup>3</sup>) for level 2 if every deletion is tried.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Starting <code>best</code> at 0, which returns 0 for an all-negative array.</li>
  <li>Letting a one-element subarray lose its element, which also returns 0 there.</li>
  <li>Deleting the smallest value of the array, or of the level 1 answer, and running level 1 again. In <code>[-100, 3, -4, 3]</code> the right deletion is the -4, for 6.</li>
  <li>Updating <code>kept</code> before <code>dropped</code>, so "delete <code>arr[i]</code>" reads a total that already contains <code>arr[i]</code>.</li>
  <li>Trying to delete more than one negative value inside the run.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Return the subarray and the deleted index</strong>: remember where each running total started and which index it deleted, and copy them whenever <code>best</code> improves.</li>
  <li><strong>Up to k deletions</strong>: keep k + 1 running totals, one per number of deletions used. O(n &times; k) time.</li>
  <li><strong>A circular array</strong> (LeetCode 918): the best wrapping run is the total minus the most negative run.</li>
  <li><strong>Largest product instead of sum</strong> (LeetCode 152): track the smallest product as well, since two negatives make a large positive.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./servicenow-max-sum-deletion.tests.json').then((module) => module.default as TestCase[]),
}
