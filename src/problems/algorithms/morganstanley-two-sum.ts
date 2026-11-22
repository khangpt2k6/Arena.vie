import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './morganstanley-two-sum.leetcode.json'
import referenceJavaScript from './morganstanley-two-sum.reference.js?raw'
import referencePython from './morganstanley-two-sum.reference.py?raw'
import starterJavaScript from './morganstanley-two-sum.starter.js?raw'
import starterPython from './morganstanley-two-sum.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>You are given an array of integers <code>nums</code>. Each level asks
for entries of it that add up to a given total. Implement the following
methods in the provided <code>Solution</code> class (top-level functions in
JavaScript). Each level adds one method.</p>
`

const source = `
<p>Two Sum (LeetCode 1) is third on Morgan Stanley's all-time list in the
<a href="https://github.com/liquidslr/leetcode-company-wise-problems" target="_blank" rel="noreferrer">liquidslr scrape of LeetCode's company tags</a>
(updated 21 October 2026), and 3Sum (LeetCode 15) is in the same list's
next band. A Technology Summer Analyst review on Glassdoor from May 2025
names 3Sum plus a medium DP question in the interview. Only a search
summary of that review was readable, so the round and the location are not
confirmed.</p>
<p>The pair is a good model of the Superday coding slot. A PracHub write-up
of the 2026 Technology Analyst Superday threads on r/csMajors describes two
LeetCode style problems in about 45 minutes, then behavioral and basic
technical questions. Glassdoor summaries for New York describe the same
shape with easy problems. The statement and the examples here are this
version's own.</p>
<p>Level 3 is 4Sum (LeetCode 18). PracHub files it as
<a href="https://prachub.com/interview-questions/find-all-distinct-four-value-target-groups" target="_blank" rel="noreferrer">Find All Distinct Four-Value Target Groups</a>,
a Google question reported on 19 October 2026, and lists ServiceNow among the
companies that also asked it. The page gives no round or level for
ServiceNow.</p>
`

export const morganstanleyTwoSum: Problem = {
  slug: 'morganstanley-two-sum',
  title: 'Two Sum, 3Sum, Then 4Sum',
  difficulty: 'Medium',
  budgetMinutes: 45,
  companies: ['morganstanley', 'servicenow'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Hash map', 'Two pointers', 'Sorting', 'Arrays'],
  oopFocus: [
    'Trade a nested loop for one hash map lookup per entry',
    'Sort first so two pointers can move toward the answer',
    'Skip repeated values so each group of values is listed once',
  ],
  summary:
    'Find the two entries that add up to a target in one pass with a hash map (LeetCode 1), then every distinct triplet that sums to zero with sorting and two pointers (LeetCode 15), then every distinct group of four that hits a target (LeetCode 18).',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 10,
      title: 'Two Sum',
      goal: 'Remember what you have seen, by value',
      description: 'LeetCode 1: the two entries that add up to a target.',
      statement: `
<p>Implement <code>twoSum(nums, target)</code>. Exactly two entries of
<code>nums</code> add up to <code>target</code>. Return their indices as
<code>[i, j]</code> with <code>i &lt; j</code>.</p>
<ul>
  <li>The two entries are at different indices, but they may hold the same value.</li>
  <li>Every input has exactly one such pair of indices.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>nums</code> has 2 to 2 * 10<sup>4</sup> entries.</li>
  <li>Every entry and <code>target</code> are between -10<sup>9</sup> and 10<sup>9</sup>.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case has 20,000 entries with the
pair at the two ends, and a 2 second limit. Checking every pair is about
200 million additions. Can you do it in one pass?</p>
`,
    },
    {
      level: 2,
      minutes: 20,
      title: '3Sum',
      goal: 'Sort, fix one number, close in with two pointers',
      description: 'LeetCode 15: every distinct triplet that sums to zero.',
      statement: `
<p>Implement <code>threeSum(nums)</code>. Return every distinct triplet of
values <code>[a, b, c]</code> such that <code>a + b + c == 0</code>, where
<code>a</code>, <code>b</code> and <code>c</code> come from three different
indices of <code>nums</code>.</p>
<ul>
  <li>Two triplets are the same if they hold the same three values. List each one once.</li>
  <li>The triplets may come back in any order, and so may the values inside each one.</li>
  <li>If no triplet sums to 0, return an empty list.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>nums</code> has 3 to 1000 entries.</li>
  <li>Every entry is between -10<sup>5</sup> and 10<sup>5</sup>.</li>
</ul>
<p><strong>Follow-up:</strong> hidden cases have 1,000 entries and a 3
second limit, so trying every triple of indices is too slow. Can you do it
in O(n<sup>2</sup>) without a set of seen triplets?</p>
`,
    },
    {
      level: 3,
      minutes: 15,
      title: '4Sum',
      goal: 'Fix two numbers, then the same two pointers',
      description: 'LeetCode 18: every distinct group of four that hits a target.',
      statement: `
<p>Implement <code>fourSum(nums, target)</code>. Return every distinct group
of four values <code>[a, b, c, d]</code> with
<code>a + b + c + d == target</code>, where the four values come from four
different indices of <code>nums</code>.</p>
<ul>
  <li>Two groups are the same if they hold the same four values. List each one once.</li>
  <li>A value can appear in a group more than once, as long as <code>nums</code> holds it at that many indices.</li>
  <li>The groups may come back in any order, and so may the values inside each one.</li>
  <li>If no group works, return an empty list. That includes any <code>nums</code> with fewer than four entries.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>nums</code> has 1 to 200 entries.</li>
  <li>Every entry and <code>target</code> are between -10<sup>9</sup> and 10<sup>9</sup>.</li>
</ul>
<p><strong>Follow-up:</strong> four entries can add up to 4 * 10<sup>9</sup>.
Python and JavaScript hold that exactly, but which sums would overflow a
32-bit integer in Java or C++? Hidden cases have 200 entries. Can you do it in
O(n<sup>3</sup>)?</p>
`,
    },
  ],
  hints: [
    'Level 1: for an entry x, the partner it needs is target - x. Have you already walked past it?',
    'Keep a map from value to index of the entries you have passed. Look up the partner before you add the current entry, so an entry never pairs with itself.',
    'Level 2: sort the array. Fix the first number at index i, then the other two must add up to -nums[i] somewhere to the right of i.',
    'On a sorted range, start one pointer at each end. A sum that is too small moves the left pointer right; too big moves the right pointer left.',
    'Duplicates: skip i when nums[i] equals nums[i - 1], and after a hit move the left pointer past every copy of the value it just used.',
    'Level 3: sort, then fix the first two numbers with two loops. The last two must add up to target - nums[i] - nums[j] somewhere right of j, and the level 2 sweep finds every such pair.',
    'Skip repeats at both fixed positions. For the second one, compare only with copies after i: skip j when j > i + 1 and nums[j] == nums[j - 1], or a group like [2, 2, 2, 2] is lost.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Can the same entry be used twice?</strong> No, but two entries with the same value can. <code>[6, 1, 6]</code> with target 12 is <code>[0, 2]</code>.</li>
  <li><strong>Is there always an answer?</strong> In level 1, exactly one. Ask what to return otherwise in the real round; this reference returns an empty list.</li>
  <li><strong>In 3Sum, what makes two triplets the same?</strong> Their values, not their indices. Ask whether the output order matters; here it does not.</li>
  <li><strong>In 4Sum, can a group repeat a value?</strong> Yes, when the value sits at enough indices. <code>[2, 2, 1, 2, 2]</code> with target 8 gives <code>[[2, 2, 2, 2]]</code>.</li>
</ul>

<h3>Level 1: one pass with a map</h3>
<p>The nested loop checks every pair, O(n<sup>2</sup>). Instead, walk the
array once and remember each value's index. At entry <code>i</code>, the
partner it needs is <code>target - nums[i]</code>. If the map already holds
it, the pair is found, and the earlier index comes first.</p>
<pre><code>def twoSum(self, nums, target):
    seen = {}
    for i, x in enumerate(nums):
        if target - x in seen:
            return [seen[target - x], i]
        seen[x] = i</code></pre>
<p>Looking up before storing is what keeps an entry from pairing with
itself: with target 12 and a single 6, the 6 is not in the map yet when it
asks for its partner. O(n) time, O(n) space.</p>

<h3>Level 2: sort, then two pointers</h3>
<p>Sorting costs O(n log n), which is nothing next to the O(n<sup>2</sup>)
search, and it buys two things: two pointers can find every pair with a
given sum in one sweep, and equal values sit next to each other, so
duplicates are easy to skip.</p>
<pre><code>def threeSum(self, nums):
    nums.sort()
    found = []
    for i in range(len(nums) - 2):
        if nums[i] &gt; 0:
            break
        if i &gt; 0 and nums[i] == nums[i - 1]:
            continue
        lo, hi = i + 1, len(nums) - 1
        while lo &lt; hi:
            s = nums[i] + nums[lo] + nums[hi]
            if s &lt; 0:
                lo += 1
            elif s &gt; 0:
                hi -= 1
            else:
                found.append([nums[i], nums[lo], nums[hi]])
                lo += 1
                hi -= 1
                while lo &lt; hi and nums[lo] == nums[lo - 1]:
                    lo += 1
    return found</code></pre>
<p>Why the pointer moves are safe: with the sum too small, the left value
paired with any remaining right value is also too small, since every right
value left is at most the current one. So the left value can be dropped.
The mirror argument drops the right value when the sum is too big.</p>
<p>The early break works because once <code>nums[i] &gt; 0</code>, every
value to its right is positive too, and three positives never sum to 0.</p>

<h3>Level 3: one more fixed number</h3>
<p>4Sum is 3Sum with one more loop outside the two pointers. Sort, fix
<code>i</code> and <code>j</code>, and sweep the rest for pairs that add up
to <code>target - nums[i] - nums[j]</code>.</p>
<pre><code>def fourSum(self, nums, target):
    nums.sort()
    found = []
    n = len(nums)
    for i in range(n - 3):
        if i &gt; 0 and nums[i] == nums[i - 1]:
            continue
        for j in range(i + 1, n - 2):
            if j &gt; i + 1 and nums[j] == nums[j - 1]:
                continue
            lo, hi = j + 1, n - 1
            while lo &lt; hi:
                s = nums[i] + nums[j] + nums[lo] + nums[hi]
                if s &lt; target:
                    lo += 1
                elif s &gt; target:
                    hi -= 1
                else:
                    found.append([nums[i], nums[j], nums[lo], nums[hi]])
                    lo += 1
                    hi -= 1
                    while lo &lt; hi and nums[lo] == nums[lo - 1]:
                        lo += 1
    return found</code></pre>
<p>The skips work at each fixed position as in level 2: a value is tried at a
position only the first time it shows up there. For <code>j</code> that means
the first time after <code>i</code>, hence <code>j &gt; i + 1</code>. The
level 2 break on <code>nums[i] &gt; 0</code> is gone, because the target is
no longer 0. O(n<sup>3</sup>) time, about 1.3 million pointer moves at
n = 200, and O(1) extra space besides the sort and the output.</p>
<p>The PracHub write-up asks about pruning with the smallest and largest
reachable sums. After sorting, the smallest group that starts at
<code>i</code> is <code>nums[i]</code> plus the next three: if that is above
the target, stop. The largest is <code>nums[i]</code> plus the last three: if
that is below the target, go to the next <code>i</code>. The same two checks
work for <code>j</code>. They do not change the worst case, but they skip
most of the work on lopsided inputs.</p>
<p>Overflow: four entries can reach 4 * 10<sup>9</sup>, and
<code>target - nums[i] - nums[j]</code> can reach 3 * 10<sup>9</sup>. Python
integers never overflow and JavaScript numbers are exact up to
2<sup>53</sup>, but in Java or C++ these sums need a 64-bit type.</p>

<h3>Common traps</h3>
<ul>
  <li>Level 1: storing every value in the map first and then looking up. With target 12 and one 6 that returns <code>[i, i]</code>.</li>
  <li>Level 2: removing duplicates with a set of tuples after the fact. It works, but it hides that the sorted order already gives you the skip for free, and interviewers ask for that.</li>
  <li>Skipping duplicates of <code>nums[i]</code> by comparing with <code>nums[i + 1]</code>. That skips <code>[-1, -1, 2]</code>, because the first -1 never gets its turn.</li>
  <li>In JavaScript, <code>sort()</code> without a comparator sorts numbers as strings, so -10 lands before -2.</li>
  <li>Level 3: skipping repeats of the second number with <code>j &gt; 0</code> instead of <code>j &gt; i + 1</code>. That throws away groups like <code>[2, 2, 2, 2]</code>.</li>
  <li>Level 3: keeping the level 2 break on <code>nums[i] &gt; 0</code>. With a positive target, positive numbers still form groups.</li>
</ul>

<h3>Follow-ups the interviewer may reach for</h3>
<ul>
  <li><strong>The array is already sorted.</strong> Level 1 needs no map: two pointers from the ends, O(1) space (LeetCode 167).</li>
  <li><strong>3Sum closest to a target.</strong> Same loop; track the sum with the smallest distance instead of collecting hits (LeetCode 16).</li>
  <li><strong>kSum.</strong> Recurse: fix one number and solve (k - 1)Sum on the rest, down to the two pointer sweep. O(n<sup>k - 1</sup>) for k of at least 2.</li>
  <li><strong>Count the pairs instead of finding one.</strong> Keep counts per value in the map and add the partner's count at each step.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () => import('./morganstanley-two-sum.tests.json').then((module) => module.default as TestCase[]),
}
