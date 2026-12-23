import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './servicenow-balanced-subsequence.leetcode.json'
import referenceJavaScript from './servicenow-balanced-subsequence.reference.js?raw'
import referencePython from './servicenow-balanced-subsequence.reference.py?raw'
import starterJavaScript from './servicenow-balanced-subsequence.starter.js?raw'
import starterPython from './servicenow-balanced-subsequence.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>You are given an integer array <code>nums</code>, indexed from 0. A
<strong>subsequence</strong> keeps some of its elements, at least one, in
their original order. A subsequence is <strong>balanced</strong> when every
two neighbouring picks pass a rule that compares how much the value grows
with how far apart the two indices are. A subsequence with a single element
is always balanced. Each level states the rule.</p>
<p>Implement the following methods in the provided <code>Solution</code> class
(top-level functions in JavaScript). Each level adds one method. Level 1 uses
the rule from the reported question, and level 2 uses the rule of the
LeetCode problem with the same title.</p>
`

const source = `
<p><a href="https://www.fastprep.io/problems/service-now-maximum-sum-of-balanced-subsequence" target="_blank" rel="noreferrer">FastPrep</a>
lists Maximum Sum of Balanced Subsequence as a ServiceNow online assessment
question (one report, last seen March 2024). FastPrep says the report it is
based on gives no numeric limits and no detailed explanations for its
samples, so the limits in level 1 (up to 10<sup>5</sup> values from
-10<sup>4</sup> to 10<sup>4</sup>) are FastPrep's.</p>
<p>The title is the title of LeetCode 2926, where two neighbouring picks need
the value to grow by <em>at least</em> the gap between their indices.
FastPrep's statement asks for growth of <em>exactly</em> the index gap
instead. The two rules lead to different solutions, and the LeetCode one is
the harder of the two. It is not known which rule the assessment used, so
this site covers both: level 1 is FastPrep's statement with its function name
and limits, and level 2 is LeetCode 2926 with LeetCode's limits (values up to
10<sup>9</sup> in absolute value).</p>
<p>FastPrep rates it Medium and LeetCode rates it Hard. This site rates it
Advanced because of level 2, whose contest rating is about 2450. The wording
and the examples here are this site's own.</p>
`

export const servicenowBalancedSubsequence: Problem = {
  slug: 'servicenow-balanced-subsequence',
  title: 'Maximum Sum of Balanced Subsequence',
  difficulty: 'Advanced',
  budgetMinutes: 55,
  companies: ['servicenow'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Dynamic programming', 'Hashmap', 'Fenwick tree', 'Sorting'],
  oopFocus: [
    'Rewrite a rule about pairs of indices as a rule about one key per index',
    'Drop the picks that can only lower the total before running the DP',
    'Answer "best earlier total with a key up to mine" with a Fenwick tree over ranked keys',
  ],
  summary:
    'Pick a subsequence whose values grow by exactly the index gap at every step (FastPrep), then by at least the index gap (LeetCode 2926), and return the largest sum.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 20,
      title: 'Grows exactly with the index',
      goal: 'Turn the pair rule into one key per index',
      description: "FastPrep's rule: the value grows by exactly the index gap.",
      statement: `
<p>Pick indices <code>i<sub>0</sub> &lt; i<sub>1</sub> &lt; ... &lt;
i<sub>k-1</sub></code>. The subsequence is balanced when, for every two
neighbouring picks, the value grows by exactly as much as the index does:</p>
<pre>nums[i_j] - nums[i_(j-1)] == i_j - i_(j-1)    for every j from 1 to k - 1</pre>
<p>Implement <code>maxSumOfBalancedSubsequence(nums)</code>. Return the
largest sum that a balanced subsequence can have.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= nums.length &lt;= 10<sup>5</sup></code></li>
  <li><code>-10<sup>4</sup> &lt;= nums[i] &lt;= 10<sup>4</sup></code></li>
</ul>
<p><strong>Follow-up:</strong> a DP that checks every earlier index for
every index is O(n<sup>2</sup>), and a hidden case holds 12,000 values. Can
you do it in O(n)?</p>
`,
    },
    {
      level: 2,
      minutes: 35,
      title: 'Grows at least with the index',
      goal: 'A DP over sorted keys with a Fenwick tree',
      description: 'LeetCode 2926: the value grows by at least the index gap.',
      statement: `
<p>Same array, with a looser rule. Now the value has to grow by <strong>at
least</strong> as much as the index does:</p>
<pre>nums[i_j] - nums[i_(j-1)] &gt;= i_j - i_(j-1)    for every j from 1 to k - 1</pre>
<p>A subsequence with a single element is still balanced. Implement
<code>maxBalancedSubsequenceSum(nums)</code>. Return the largest sum that a
balanced subsequence can have.</p>
<p><strong>Why this is harder:</strong> with exactly, every pick had the
same <code>nums[i] - i</code>, so the picks split into separate groups and
one pass added them up. Now <code>nums[i] - i</code> only has to stay the
same or grow along the picks, so a pick can follow any earlier pick with a
smaller or equal key, and the groups no longer split the problem.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= nums.length &lt;= 10<sup>5</sup></code></li>
  <li><code>-10<sup>9</sup> &lt;= nums[i] &lt;= 10<sup>9</sup></code></li>
  <li>The answer can reach 10<sup>14</sup>. Java and C++ need a 64-bit integer for it, and Python and JavaScript numbers hold it exactly.</li>
</ul>
<p><strong>Follow-up:</strong> the O(n<sup>2</sup>) DP over pairs is too slow
for the hidden cases, which hold up to 10,000 values. Can you do it in
O(n log n)?</p>
`,
    },
  ],
  hints: [
    'Level 1: move the indices to one side. nums[b] - nums[a] == b - a is the same as nums[b] - b == nums[a] - a. What does that say about all the picks of one balanced subsequence?',
    'Every pick shares one value of key = nums[i] - i, and any set of indices with the same key is balanced. So group the indices by key and keep the best group.',
    'Removing a pick never breaks the rule for the rest, so leave out values that are zero or negative. If no value in the whole array is positive, the answer is the largest value on its own.',
    'Level 2: the rule becomes nums[b] - b >= nums[a] - a. Along the picks the key may stay the same or grow, so this is a longest non-decreasing subsequence problem, weighted by the values.',
    'dp[i] = nums[i] + the largest dp[j] with j < i and key[j] <= key[i], or + 0 when there is none. Checking every j is O(n^2).',
    'Sort the distinct keys and rank them from 1. A Fenwick tree over the ranks answers "largest dp with rank at most r" and takes "raise rank r to this total", both in O(log n). Walk the indices left to right, so only earlier picks are in the tree.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Subsequence, not subarray?</strong> Yes. The picks keep their order but do not have to sit next to each other.</li>
  <li><strong>Is one element enough?</strong> Yes. A single pick is always balanced, so with only negative values the answer is the largest one, not 0.</li>
  <li><strong>Exactly or at least?</strong> Level 1 needs the value to grow by exactly the index gap, level 2 by at least the gap. Ask which one is meant, since the title belongs to the second.</li>
  <li><strong>How large can the sum get?</strong> Level 2 allows 10<sup>5</sup> values of 10<sup>9</sup>, a sum of 10<sup>14</sup>. Use a 64-bit integer in Java or C++.</li>
</ul>

<h3>The key: nums[i] - i</h3>
<p>For two picks <code>a &lt; b</code>, <code>nums[b] - nums[a] == b - a</code>
is the same as <code>nums[b] - b == nums[a] - a</code>, and the level 2 rule
with <code>&gt;=</code> is the same as
<code>nums[b] - b &gt;= nums[a] - a</code>. So give each index the key
<code>nums[i] - i</code>. Level 1 asks the picks to have equal keys. Level 2
asks their keys never to go down.</p>
<p>Both levels share one shortcut. Removing a pick never breaks the rule for
the picks that are left: equal keys stay equal, and keys that never go down
still never go down. So when some value is positive, the best answer uses
only positive values. When none is, the answer is the largest value on its
own.</p>

<h3>Level 1: group by key</h3>
<pre><code>def maxSumOfBalancedSubsequence(self, nums):
    top = max(nums)
    if top &lt;= 0:
        return top
    total = {}
    for i, x in enumerate(nums):
        if x &gt; 0:
            total[x - i] = total.get(x - i, 0) + x
    return max(total.values())</code></pre>
<p>All indices with the same key can be picked together, in index order, so a
group's best sum is the sum of its positive values. O(n) time and space.</p>

<h3>Level 2: a DP over keys with a Fenwick tree</h3>
<p>Let <code>dp[i]</code> be the best sum of a balanced subsequence that ends
at index <code>i</code>. It is <code>nums[i]</code> plus the best
<code>dp[j]</code> over earlier indices with <code>key[j] &lt;= key[i]</code>,
or plus nothing. Done directly that is O(n<sup>2</sup>), like the quadratic
longest increasing subsequence.</p>
<p>Sort the distinct keys, rank them from 1, and keep a Fenwick tree (a
binary indexed tree) that stores maxima instead of sums. Walking the indices
left to right, ask the tree for the largest <code>dp</code> with rank up to
the rank of <code>key[i]</code>, add <code>nums[i]</code>, and raise the tree
at that rank.</p>
<pre><code>def maxBalancedSubsequenceSum(self, nums):
    top = max(nums)
    if top &lt;= 0:
        return top
    keys = sorted({x - i for i, x in enumerate(nums) if x &gt; 0})
    rank = {key: r + 1 for r, key in enumerate(keys)}
    tree = [0] * (len(keys) + 1)
    best = 0
    for i, x in enumerate(nums):
        if x &lt;= 0:
            continue
        r = j = rank[x - i]
        total = x
        while j &gt; 0:                  # best dp with rank &lt;= r
            total = max(total, x + tree[j])
            j -= j &amp; -j
        while r &lt; len(tree):          # raise every range that covers r
            tree[r] = max(tree[r], total)
            r += r &amp; -r
        best = max(best, total)
    return best</code></pre>
<p>The tree starts at 0, which stands for "no earlier pick". Level 2 allows
equal keys, so the query covers ranks up to and including <code>r</code>. A
segment tree works the same way, and so does a sorted map that keeps only
keys whose best total beats every smaller key's.</p>

<h3>Complexity</h3>
<ul>
  <li>Level 1: O(n) time and space.</li>
  <li>Level 2: O(n log n) time for the sort and the tree, O(n) space.</li>
  <li>The pairwise DP: O(n<sup>2</sup>) for either level.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Solving the other rule: with exactly, <code>[1, 4, 6]</code> scores 6. With at least, it scores 11.</li>
  <li>Returning 0 for an all-negative array. The subsequence cannot be empty.</li>
  <li>Summing a whole group in level 1, negative values included.</li>
  <li>Querying strictly smaller keys in level 2. Equal keys pass the rule.</li>
  <li>Ranking <code>nums[i]</code> instead of <code>nums[i] - i</code>.</li>
  <li>A 32-bit total in Java or C++: level 2 sums reach 10<sup>14</sup>.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Return the picks</strong>: store, for each index, the earlier index its best total came from, and walk back from the best end.</li>
  <li><strong>Longest balanced subsequence instead of largest sum</strong>: the same tree holding lengths, which is the longest non-decreasing subsequence of the keys.</li>
  <li><strong>The rule turned around</strong> (the value may grow by at most the index gap): the keys must never go up, so query the ranks from the other end.</li>
  <li><strong>Values arriving one at a time</strong>: the left to right walk already works online if the keys are known ahead of time. If not, use a balanced tree or a sorted list in place of the Fenwick tree.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./servicenow-balanced-subsequence.tests.json').then((module) => module.default as TestCase[]),
}
