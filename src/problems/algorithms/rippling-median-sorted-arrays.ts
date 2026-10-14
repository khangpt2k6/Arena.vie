import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './rippling-median-sorted-arrays.leetcode.json'
import referenceJavaScript from './rippling-median-sorted-arrays.reference.js?raw'
import referencePython from './rippling-median-sorted-arrays.reference.py?raw'
import starterJavaScript from './rippling-median-sorted-arrays.starter.js?raw'
import starterPython from './rippling-median-sorted-arrays.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>LeetCode 4 and the follow-up a Rippling interviewer asked next, in two
levels. Level 1 asks for the median of two sorted arrays, level 2 for the
median of any number of them. Each level adds one method to <code>class Solution</code>
in Python, or one function in JavaScript.</p>
<p>Rippling's live rounds run your code against their own cases, so treat
Submit as that run: trace an empty array and a cut at either end by hand
first.</p>
`

const source = `
<p>LeetCode 4, Median of Two Sorted Arrays, word for word.</p>
<p>A Rippling SDE intern loop in July 2025 (Jointaro) asked "the median of
two sorted arrays and the median of n sorted arrays" in the first technical
round, which is levels 1 and 2 here. SDE-1 loops in 2025 and 2026 asked it
too, and one interviewer pushed for something faster than the first
logarithmic answer.</p>
<p>A Rippling SWE intern candidate reported it again in October 2026: they knew the
approach and wrote all of it, and the code still did not run. That is how this
problem usually goes wrong. The idea fits in two lines and the index edges
(an empty side, a cut at either end, an odd total) are where the time goes.
Rippling's live rounds expect code that runs, so the cases here lean on those
edges.</p>
<p>Rippling also asks it in disguise: payroll exports of salary, name and
designation strings, sorted highest first, for two teams and then n teams.
That version is Median Salary Across Teams on this site. Do this one first.</p>
`

export const ripplingMedianSortedArrays: Problem = {
  slug: 'rippling-median-sorted-arrays',
  title: 'Median of Two Sorted Arrays',
  difficulty: 'Hard',
  budgetMinutes: 45,
  companies: ['rippling'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Arrays', 'Binary search', 'Divide and conquer'],
  oopFocus: [
    'Binary search over a cut position, not over the values',
    'Stand in for an empty side with an infinity instead of special-casing it',
    'Trace the edge cases by hand before pressing Run',
  ],
  summary:
    'Find the median of two sorted arrays in O(log(m+n)) by binary searching where to cut the shorter one, then the median of k sorted arrays.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 25,
      title: 'Two arrays',
      goal: 'Binary search the cut in the shorter array',
      description: 'LeetCode 4, word for word.',
      statement: `
<p>Given two sorted arrays <code>nums1</code> and <code>nums2</code> of size
<code>m</code> and <code>n</code>, return the median of the two sorted arrays
taken together.</p>
<ul>
  <li>When <code>m + n</code> is odd, the median is the middle number of all of them in sorted order.</li>
  <li>When <code>m + n</code> is even, it is the mean of the two middle numbers, which may end in <code>.5</code>.</li>
  <li>Either array may be empty, but not both.</li>
</ul>
<p>The overall run time complexity should be <code>O(log (m+n))</code>.</p>
<p>Write <code>findMedianSortedArrays(nums1, nums2)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>nums1.length == m</code>, <code>nums2.length == n</code></li>
  <li><code>0 &lt;= m &lt;= 1000</code>, <code>0 &lt;= n &lt;= 1000</code>, <code>1 &lt;= m + n &lt;= 2000</code></li>
  <li><code>-10<sup>6</sup> &lt;= nums1[i], nums2[i] &lt;= 10<sup>6</sup></code></li>
  <li>Both arrays are sorted in non-decreasing order and may hold duplicates.</li>
</ul>
<p><strong>Follow-up:</strong> a merge in <code>O(m+n)</code> passes every case
here. Say it first, then binary search the shorter array, and before you run
anything, walk the cut through <code>nums1 = []</code> and through
<code>nums1 = [100]</code>, <code>nums2 = [1, 2, 3]</code>.</p>
`,
    },
    {
      level: 2,
      minutes: 20,
      title: 'k arrays',
      goal: 'Binary search the value when one cut no longer fixes the rest',
      description: 'The follow-up from the same intern round: the median of n sorted arrays.',
      statement: `
<p>Now there are <code>k</code> sorted arrays. Given <code>lists</code>, where
each <code>lists[i]</code> is sorted in non-decreasing order, return the
median of all the numbers in all of them taken together.</p>
<ul>
  <li>The median is defined as in level 1: the middle number for an odd total, the mean of the two middle numbers for an even one.</li>
  <li>Any of the arrays may be empty, but there is at least one number in total.</li>
</ul>
<p>Write <code>findMedianSortedLists(lists)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= lists.length &lt;= 1000</code></li>
  <li><code>0 &lt;= lists[i].length &lt;= 2000</code>, and the total count <code>N</code> is between 1 and <code>5 * 10<sup>4</sup></code></li>
  <li><code>-10<sup>6</sup> &lt;= lists[i][j] &lt;= 10<sup>6</sup></code></li>
</ul>
<p><strong>Follow-up:</strong> concatenating and sorting is
<code>O(N log N)</code> and passes. Can you do it without touching every
number, in about <code>O(k log N log V)</code>, where <code>V</code> is the
range of values?</p>
`,
    },
  ],
  hints: [
    'Start with the merge: walk both arrays with two pointers until you reach the middle. It is O(m+n) and correct, and saying it first earns you the time to do the fast one.',
    'Cut nums1 after i numbers and nums2 after j numbers. If i + j is half of all the numbers (rounded up), the left halves together are the smaller half exactly when nums1[i-1] <= nums2[j] and nums2[j-1] <= nums1[i].',
    'Choosing i fixes j = half - i, so there is one unknown. Binary search i over 0..m, where m is the length of the shorter array.',
    'If nums1[i-1] > nums2[j], you took too many from nums1: move hi to i - 1. If nums2[j-1] > nums1[i], you took too few: move lo to i + 1.',
    'When i is 0 or m, or j is 0 or n, one of the four neighbours does not exist. Use -infinity for a missing left and +infinity for a missing right and the comparisons just work.',
    'With an odd total the median is max(left1, left2). With an even total it is the mean of that and min(right1, right2). Divide as a float.',
    'For k arrays, a cut in one array no longer decides the others. Ask a different question: for a value x, how many numbers are at most x? bisect_right answers it per array in O(log n).',
    'That count only grows with x, so binary search x over the value range for the least x with count >= the middle position. With an even total do it for both middle positions.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Can an array be empty?</strong> Yes, one of them. Not both.</li>
  <li><strong>Duplicates?</strong> Yes. They change nothing as long as every comparison is <code>&lt;=</code> on the right side.</li>
  <li><strong>What type comes back?</strong> A float. <code>[1, 2]</code> and <code>[3, 4]</code> give 2.5, not 2.</li>
</ul>

<h3>Say the O(m+n) version first</h3>
<p>Two pointers, advance the smaller head, stop at index <code>(m+n)//2</code>
and remember the one before it. It is about ten lines, it is correct, and
in a live round it is the answer you fall back on when the fast one will not
behave. Then say you can do better because both arrays are sorted.</p>

<h3>Approach: binary search the cut</h3>
<pre><code>def findMedianSortedArrays(self, nums1, nums2):
    if len(nums1) &gt; len(nums2):
        nums1, nums2 = nums2, nums1
    m, n = len(nums1), len(nums2)
    half = (m + n + 1) // 2
    lo, hi = 0, m
    while lo &lt;= hi:
        i = (lo + hi) // 2
        j = half - i
        left1 = nums1[i - 1] if i &gt; 0 else float('-inf')
        right1 = nums1[i] if i &lt; m else float('inf')
        left2 = nums2[j - 1] if j &gt; 0 else float('-inf')
        right2 = nums2[j] if j &lt; n else float('inf')
        if left1 &gt; right2:
            hi = i - 1
        elif left2 &gt; right1:
            lo = i + 1
        else:
            if (m + n) % 2:
                return float(max(left1, left2))
            return (max(left1, left2) + min(right1, right2)) / 2</code></pre>
<p>Picture a cut through each array. Everything left of both cuts is the
lower half when two things hold: there are <code>half</code> numbers on the
left, and the largest on the left is at most the smallest on the right.
Because each array is sorted on its own, only the two cross comparisons can
fail, <code>left1 &lt;= right2</code> and <code>left2 &lt;= right1</code>.</p>

<h3>Why it fails to run, and the fix for each</h3>
<ul>
  <li><strong>Searching the longer array.</strong> Then <code>j = half - i</code> can go negative or past <code>n</code> and the index throws. Swap so <code>nums1</code> is the shorter one, always.</li>
  <li><strong><code>hi = m - 1</code>.</strong> The cut can sit after the last element, so <code>i</code> ranges over <code>0..m</code> inclusive. With <code>m - 1</code> the case where every number of <code>nums1</code> belongs on the left is never tried.</li>
  <li><strong>Reading <code>nums1[i - 1]</code> when <code>i</code> is 0.</strong> In Python that is <code>nums1[-1]</code>, the last element, and the search quietly goes wrong rather than crashing. Use the infinities.</li>
  <li><strong>Half rounded down.</strong> With <code>(m + n) // 2</code> the odd median sits on the right, and you must return <code>min(right1, right2)</code> instead. Pick one convention and keep it; <code>+1</code> and <code>max</code> of the left is the usual one.</li>
  <li><strong>Integer division.</strong> <code>(a + b) // 2</code> in Python, or forgetting the float in Java and C++, turns 2.5 into 2.</li>
</ul>

<h3>Complexity</h3>
<ul>
  <li>Time <code>O(log min(m, n))</code>, space <code>O(1)</code>.</li>
  <li>The merge is <code>O(m + n)</code> time and <code>O(1)</code> space if you only walk to the middle.</li>
</ul>

<h3>Level 2: k arrays</h3>
<p>With more than two arrays, choosing a cut in one no longer fixes the cut
in the others, so the level 1 trick does not carry over. There are three
answers, in the order to say them:</p>
<ul>
  <li><strong>Concatenate and sort.</strong> <code>O(N log N)</code>. Correct, and a fine first line.</li>
  <li><strong>A heap of the k heads.</strong> Pop the smallest head, push the next number from its array, and stop at the middle. <code>O(N log k)</code> time, <code>O(k)</code> space. This is the merge step of merge sort with k inputs.</li>
  <li><strong>Binary search the value.</strong> The k-th smallest number is the least <code>x</code> that at least <code>k</code> numbers are at most. That count only grows with <code>x</code>, and each array gives its share with one <code>bisect_right</code>.</li>
</ul>
<pre><code>def findMedianSortedLists(self, lists):
    total = sum(len(nums) for nums in lists)

    def kth(k):
        lo, hi = -10**6, 10**6
        while lo &lt; hi:
            mid = (lo + hi) // 2
            if sum(bisect_right(nums, mid) for nums in lists) &gt;= k:
                hi = mid
            else:
                lo = mid + 1
        return lo

    if total % 2:
        return float(kth(total // 2 + 1))
    return (kth(total // 2) + kth(total // 2 + 1)) / 2</code></pre>
<p>That is <code>O(k log N log V)</code> for a value range <code>V</code>, and
it never reads most of the numbers. The answer is always a value that occurs
in the input: the least <code>x</code> whose count reaches <code>k</code> is
the k-th number itself. Floor division matters on negatives: in JavaScript use
<code>Math.floor</code>, not <code>| 0</code>, which truncates toward zero and
can loop forever when <code>lo + hi</code> is negative and odd.</p>

<h3>Follow-ups</h3>
<ul>
  <li><strong>The k-th smallest of two sorted arrays.</strong> The level 1 cut with <code>half</code> replaced by <code>k</code>, or drop <code>k/2</code> elements from one array per step.</li>
  <li><strong>Doubles instead of integers.</strong> The value search no longer ends on an exact number. Search over the indexes of one array at a time, or fall back to the heap.</li>
  <li><strong>A stream of numbers.</strong> Two heaps, a max-heap for the lower half and a min-heap for the upper (LeetCode 295).</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./rippling-median-sorted-arrays.tests.json').then((module) => module.default as TestCase[]),
}
