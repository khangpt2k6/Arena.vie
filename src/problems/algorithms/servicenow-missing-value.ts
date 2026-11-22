import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './servicenow-missing-value.leetcode.json'
import referenceJavaScript from './servicenow-missing-value.reference.js?raw'
import referencePython from './servicenow-missing-value.reference.py?raw'
import starterJavaScript from './servicenow-missing-value.starter.js?raw'
import starterPython from './servicenow-missing-value.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Each level gives you an integer array and asks for one number. The tests
check that number. The interviewer also holds you to the time and memory
bound in the statement, and that bound is the real question.</p>
<p>Implement the following methods in the provided <code>Solution</code> class
(top-level functions in JavaScript). Each level adds one method.</p>
`

const source = `
<p>Both levels come from
<a href="https://prachub.com/companies/servicenow" target="_blank" rel="noreferrer">PracHub's ServiceNow question bank</a>,
but neither one is a ServiceNow report. PracHub files each question under
another company and only lists ServiceNow under "also asked at".</p>
<ul>
  <li>Level 1 is
  <a href="https://prachub.com/coding-questions/find-the-single-value-in-a-sorted-array-of-pairs" target="_blank" rel="noreferrer">Find the Single Value in a Sorted Array of Pairs</a>.
  Its report is from an Amazon Software Engineer technical screen, added on
  June 22, 2026. The full question is paywalled. The free overview gives the
  task (a sorted array where every value appears twice except one) and says
  it tests binary search and constant space. That is the well-known LeetCode
  540, Single Element in a Sorted Array, so this level uses LeetCode 540's
  function name, limits and O(log n) bound.</li>
  <li>Level 2 is
  <a href="https://prachub.com/interview-questions/find-the-first-absent-positive-integer" target="_blank" rel="noreferrer">Find the First Absent Positive Integer</a>,
  from an Amazon Software Engineer report added on October 17, 2026, with the
  round listed only as "Other". It is LeetCode 41, First Missing Positive, with the same
  O(n) time and O(1) extra space bound. PracHub calls the array
  <code>values</code>. This level keeps LeetCode's name,
  <code>nums</code>.</li>
</ul>
<p>Neither page gives a level or a location. Pairing the two as one problem
is this site's choice. The examples and hidden cases are this site's
own.</p>
`

export const servicenowMissingValue: Problem = {
  slug: 'servicenow-missing-value',
  title: 'The Single Value, Then the First Missing Positive',
  difficulty: 'Medium',
  budgetMinutes: 40,
  companies: ['servicenow'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Binary search', 'Arrays', 'Cyclic sort'],
  oopFocus: [
    'Find a property that one look at the middle can test, then binary search on it',
    'Bound the answer first: here it is between 1 and n + 1, so most values do not matter',
    'Use the input array as its own lookup table when extra memory is not allowed',
  ],
  summary:
    'Find the one value without a partner in a sorted array of pairs in O(log n), then the smallest missing positive integer in O(n) time and O(1) extra space.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'The single value',
      goal: 'Binary search on where the pairs stop lining up',
      description: 'Find the value that appears once in a sorted array of pairs.',
      statement: `
<p>You are given an integer array <code>nums</code> sorted in non-decreasing
order. Every value in it appears exactly twice, except for one value that
appears exactly once.</p>
<p>Implement <code>singleNonDuplicate(nums)</code>. Return the value that
appears only once.</p>
<p>Your solution must run in O(log n) time and use O(1) extra space.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= nums.length &lt;= 10<sup>5</sup></code></li>
  <li><code>0 &lt;= nums[i] &lt;= 10<sup>5</sup></code></li>
</ul>
<p><strong>Follow-up:</strong> a scan in steps of two, or the XOR of every
value, finds it in O(n). The tests cannot tell that apart from O(log n),
because reading the input already takes O(n), but the interviewer will.
What does the element in the middle, next to its partner, tell you about
which half holds the single value?</p>
`,
    },
    {
      level: 2,
      minutes: 25,
      title: 'First missing positive',
      goal: 'Linear time with no extra memory',
      description: 'Find the smallest positive integer missing from an unsorted array.',
      statement: `
<p>You are given an unsorted integer array <code>nums</code>. It may hold
duplicates, zeros and negative numbers.</p>
<p>Implement <code>firstMissingPositive(nums)</code>. Return the smallest
positive integer that does not appear in <code>nums</code>.</p>
<p>Your solution must run in O(n) time and use only O(1) extra space. You may
rearrange <code>nums</code> in place.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= nums.length &lt;= 10<sup>5</sup></code></li>
  <li><code>-2<sup>31</sup> &lt;= nums[i] &lt;= 2<sup>31</sup> - 1</code></li>
</ul>
<p><strong>Follow-up:</strong> unlike level 1, the array is not sorted, and
sorting it already breaks the time bound. A set of the values gives O(n)
time but O(n) extra space. Both pass the tests here, since the judge measures
time and not memory, and hidden cases only go up to 20,000 values. Neither
meets the bound. Which values can change the answer at all, and where could
you record that one is present without extra memory?</p>
`,
    },
  ],
  hints: [
    'Level 1: before the single value, every pair starts at an even index: nums[0] == nums[1], nums[2] == nums[3], and so on. After it, every pair starts at an odd index.',
    'Binary search on even indices only. If nums[mid] == nums[mid + 1] for an even mid, the single value is to the right of mid + 1. Otherwise it is at mid or to its left.',
    'Level 2: for an array of length n, the answer is always between 1 and n + 1. Values below 1 or above n can never change it.',
    'Use the array as its own table: value v belongs at index v - 1. Swap each value in 1..n toward its home until the slot holds a value that is out of range, already home, or equal to the one at its home.',
    'Then walk the array. The first index i where nums[i] != i + 1 gives the answer i + 1. If every slot is right, the answer is n + 1.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Level 1: is every other value there exactly twice?</strong> Yes, and exactly one value appears once, so the length is odd.</li>
  <li><strong>Level 2: may I change the array?</strong> Yes. Without that, O(n) time and O(1) extra space are out of reach.</li>
  <li><strong>Level 2: what about 0 and negatives?</strong> They are never the answer and never move it. Only the values 1 to n can.</li>
  <li><strong>Can the tests see O(log n) or O(1) space?</strong> No. Say so, and code to the bound anyway: that is what the interviewer grades.</li>
</ul>

<h3>Level 1: binary search on pair alignment</h3>
<p>Before the single value, the pairs sit at indices (0, 1), (2, 3) and so
on, so every pair starts at an even index. The single value shifts every
later pair by one, so after it every pair starts at an odd index. Check one
even index in the middle. If it matches its right neighbour, the pairs are
still aligned there and the single value is further right.</p>
<pre><code>def singleNonDuplicate(self, nums):
    low, high = 0, len(nums) - 1
    while low &lt; high:
        mid = (low + high) // 2
        mid -= mid % 2
        if nums[mid] == nums[mid + 1]:
            low = mid + 2
        else:
            high = mid
    return nums[low]</code></pre>
<p><code>low</code> and <code>high</code> stay even and <code>mid</code> is
forced even, so <code>mid + 1</code> is always inside the array. When the
loop ends, <code>low</code> is the first even index whose pair is broken,
which is where the single value sits.</p>
<p>A common variant compares <code>nums[mid]</code> with
<code>nums[mid ^ 1]</code>. XOR with 1 gives the partner index for both even
and odd <code>mid</code>.</p>

<h3>Level 2: send every value home</h3>
<p>With n values, at most n of the numbers 1, 2, ..., n + 1 can be present,
so the answer is at most n + 1, and values outside 1..n do not matter. Treat
index v - 1 as the home of value v and swap values home.</p>
<pre><code>def firstMissingPositive(self, nums):
    n = len(nums)
    for i in range(n):
        while 1 &lt;= nums[i] &lt;= n and nums[nums[i] - 1] != nums[i]:
            home = nums[i] - 1
            nums[i], nums[home] = nums[home], nums[i]
    for i in range(n):
        if nums[i] != i + 1:
            return i + 1
    return n + 1</code></pre>
<p>The <code>while</code> inside the <code>for</code> looks quadratic but is
not. Every swap puts one value at its home for good, and there are only n
homes, so the whole run makes at most n swaps. The check
<code>nums[nums[i] - 1] != nums[i]</code> also stops a value from swapping
forever with an equal copy of itself.</p>
<p>The other O(1) space answer marks presence with signs. First replace every
value outside 1..n with n + 1. Then for each value v in range, make
<code>nums[v - 1]</code> negative. The first index that is still positive
gives the answer.</p>

<h3>Complexity</h3>
<ul>
  <li>Level 1: O(log n) time, O(1) space.</li>
  <li>Level 2: O(n) time (at most n swaps, plus two passes) and O(1) extra space.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Level 1: letting <code>mid</code> be odd and comparing it with <code>mid + 1</code>. The partner of an odd index is on its left.</li>
  <li>Level 1: moving <code>low</code> to <code>mid + 1</code> instead of <code>mid + 2</code>, which lands on the second half of a good pair.</li>
  <li>Level 2: writing the swap as <code>nums[i], nums[nums[i] - 1] = nums[nums[i] - 1], nums[i]</code> in Python. The targets are assigned left to right, so <code>nums[i]</code> changes before the second index is worked out. Save the home index first.</li>
  <li>Level 2: dropping the equal value check, so two equal values swap forever.</li>
  <li>Level 2: returning n instead of n + 1 when every value from 1 to n is present.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Level 1 without the sorted order</strong> (LeetCode 136): XOR every value, O(n).</li>
  <li><strong>Every value three times except one</strong> (LeetCode 137): count each bit modulo 3.</li>
  <li><strong>All the missing numbers in 1..n</strong> (LeetCode 448) or <strong>the one duplicate</strong> (LeetCode 287): the same "value v lives at index v - 1" idea.</li>
  <li><strong>The array is read only</strong>: the in-place trick is gone. Ask whether O(n) extra space is allowed then.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./servicenow-missing-value.tests.json').then((module) => module.default as TestCase[]),
}
