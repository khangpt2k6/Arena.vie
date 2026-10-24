import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './mongodb-array-intersection.leetcode.json'
import referenceJavaScript from './mongodb-array-intersection.reference.js?raw'
import referencePython from './mongodb-array-intersection.reference.py?raw'
import starterJavaScript from './mongodb-array-intersection.starter.js?raw'
import starterPython from './mongodb-array-intersection.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Find the values two integer arrays have in common, three ways. Level 1
is LeetCode 349 (each shared value once), level 2 is LeetCode 350 (repeats
count), and level 3 hands you <em>k</em> lists that are already sorted and
asks for the values every one of them holds. Each level adds one method to
<code>class Solution</code> in Python, or one function in JavaScript.</p>
<p>Level 3 is how a database answers a query with two conditions on two
indexed fields: each index scan returns record ids in sorted order, and the
query needs the ids that every scan returned.</p>
`

const source = `
<p>A MongoDB phone screen posted on
<a href="https://leetcode.com/discuss/post/1442900/mongodb-phonescreen-by-miscoder-bv6c/" target="_blank" rel="noreferrer">LeetCode Discuss</a>
in September 2021 asked for the common values of two integer lists, then for
a faster version. The post points to LeetCode 349 and gives no level.
InterviewDB's
<a href="https://www.interviewdb.io/question/mongodb" target="_blank" rel="noreferrer">MongoDB list</a>
has the same question as a phone screen coding question, with the LeetCode
349 task, 3 reports and no date or level. LeetCode 349 is also at the top of
MongoDB's LeetCode company list (the
<a href="https://github.com/snehasishroy/leetcode-companywise-interview-questions/tree/master/mongodb" target="_blank" rel="noreferrer">GitHub snapshot</a>
updated in August 2026).</p>
<p>No intern report names this question. US intern candidates describe a
Karat screen with two LeetCode easy to medium questions and a 45 minute
LeetCode round in the final, and this is the easiest question on the MongoDB
lists, so it is good warm-up for those. Level 2 is LeetCode 350, the usual
follow-up. Level 3 is not from a report: it is the "sorted input" follow-up
taken to k lists.</p>
`

export const mongodbArrayIntersection: Problem = {
  slug: 'mongodb-array-intersection',
  title: 'Intersect Two Arrays, Then k Sorted Lists',
  difficulty: 'Easy',
  budgetMinutes: 25,
  companies: ['mongodb'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Hash set', 'Counting', 'Two pointers', 'Sorting'],
  oopFocus: [
    'Hash the smaller array, then stream the larger one past it',
    'Count instead of remove so each match costs O(1)',
    'Move k sorted cursors toward the largest current value instead of hashing',
  ],
  summary:
    'The distinct values two arrays share, then the same with repeats counted, then the values that every one of k sorted lists contains.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 5,
      title: 'Distinct values',
      goal: 'One hash set, each value reported once',
      description: 'LeetCode 349: every value in both arrays, once each.',
      statement: `
<p>You have two lists of whole numbers, <code>nums1</code> and
<code>nums2</code>. List the numbers that both of them contain. A number
goes in your list once, even if it repeats in the inputs, and the list can
be in any order.</p>
<p>Write <code>intersection(nums1, nums2)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= nums1.length, nums2.length &lt;= 7,000</code></li>
  <li><code>0 &lt;= nums1[i], nums2[i] &lt;= 10<sup>5</sup></code></li>
</ul>
<p><strong>Follow-up:</strong> checking each value of one array against the
whole other array is O(m &middot; n). A hidden case has 7,000 values on each
side with a tight time limit. Can you do it in O(m + n)?</p>
`,
    },
    {
      level: 2,
      minutes: 5,
      title: 'Repeats count',
      goal: 'Count one side, spend the counts on the other',
      description: 'LeetCode 350: a value appears as many times as it does in both arrays.',
      statement: `
<p>Same inputs, but now repeats matter. Pair up equal numbers across the
two lists, each copy used at most once: a number that <code>nums1</code>
holds <code>a</code> times and <code>nums2</code> holds <code>b</code> times
goes in the answer <code>min(a, b)</code> times. Any order is fine.</p>
<p>Write <code>intersect(nums1, nums2)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= nums1.length, nums2.length &lt;= 7,000</code></li>
  <li><code>0 &lt;= nums1[i], nums2[i] &lt;= 10<sup>5</sup></code></li>
</ul>
<p><strong>Follow-up:</strong> what if both arrays are already sorted? What if
<code>nums2</code> lives on disk and only a chunk of it fits in memory at a
time?</p>
`,
    },
    {
      level: 3,
      minutes: 15,
      title: 'k sorted lists',
      goal: 'k cursors that only move forward',
      description: 'The values that every one of k sorted lists contains.',
      statement: `
<p><code>lists</code> holds <em>k</em> lists of integers. Each list is sorted
in ascending order and may repeat a value. Return every value that appears
in all <em>k</em> lists, once each, in ascending order.</p>
<ul>
  <li>If any list is empty, nothing is in all of them, so return an empty list.</li>
  <li>With one list, the answer is that list's distinct values.</li>
  <li>Values may be negative.</li>
</ul>
<p>Write <code>intersectSorted(lists)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= k &lt;= 300</code>, and the lists hold at most 15,000 values in total.</li>
  <li>Each list is sorted ascending, and every value fits in a 32 bit signed integer.</li>
</ul>
<p><strong>Follow-up:</strong> a hash set per list works, but the input is
sorted, so you can do it with no extra memory beyond the output and one
cursor per list. A hidden case has three lists of 5,000 values each with a
tight time limit, which rules out scanning a whole list for every value.</p>
`,
    },
  ],
  hints: [
    'Level 1: put one array in a set. Walk the other and keep each value the set holds.',
    'To report a value once, remove it from the set when you report it, or collect the matches in a second set.',
    'Build the set from the smaller array. It does not change the time, and it keeps the extra memory at O(min(m, n)).',
    'Level 2: a set forgets how many times a value appears. Count the values of one array in a hash map, then walk the other and take a value only while its count is above zero, lowering the count each time.',
    'Level 3: keep one index per list. Look at the value under every cursor. The largest of them is the smallest value that could still be in every list, so move each other cursor forward until it reaches that value or passes it.',
    'If every cursor lands on the same value, record it, then move every cursor past all its copies. If any cursor runs off the end of its list, you are done.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Does a repeated value count once or every time?</strong> Once at level 1, as often as both arrays hold it at level 2. Ask, because "the common values of two lists" can mean either.</li>
  <li><strong>Does the order of the answer matter?</strong> Not at levels 1 and 2. At level 3 it comes out sorted for free.</li>
  <li><strong>Are the inputs sorted?</strong> Not at levels 1 and 2. That is what decides between hashing and two pointers.</li>
  <li><strong>How big are they, and does one dwarf the other?</strong> That is where the 2021 report's request for a faster version leads.</li>
</ul>

<h3>Level 1: hash the smaller array</h3>
<pre><code>def intersection(self, nums1, nums2):
    if len(nums1) &gt; len(nums2):
        nums1, nums2 = nums2, nums1
    small = set(nums1)
    found = []
    for value in nums2:
        if value in small:
            found.append(value)
            small.discard(value)
    return found</code></pre>
<p>O(m + n) time and O(min(m, n)) extra space. <code>set(nums1) &amp;
set(nums2)</code> is the one line answer in Python. Say that you know it,
then be ready to write the loop, because the interviewer usually wants to
see the hashing.</p>

<h3>Level 2: count, then spend the counts</h3>
<pre><code>def intersect(self, nums1, nums2):
    if len(nums1) &gt; len(nums2):
        nums1, nums2 = nums2, nums1
    left = Counter(nums1)
    found = []
    for value in nums2:
        if left[value] &gt; 0:
            found.append(value)
            left[value] -= 1
    return found</code></pre>
<p>Same O(m + n). Removing matched items from a list with
<code>list.remove</code> also gives the right answer and costs O(m &middot;
n).</p>

<h3>Level 3: k cursors</h3>
<p>The lists are sorted, so a value that is not under some cursor yet can
only be further right. Take the largest value under any cursor. Nothing
smaller can be in every list, because the list that holds that largest value
has nothing smaller left. So move every other cursor forward to it. If they
all land on it, it is in every list: record it and step every cursor past
its copies. If any cursor falls off the end, stop.</p>
<pre><code>cursors = [0] * k
while True:
    target = max(lists[i][cursors[i]] for i in range(k))
    # advance each cursor while its value &lt; target, stop if one runs out
    # if all equal target: record it, then skip every copy of it</code></pre>
<p>Each cursor only moves forward, so the walking costs O(N) for N values in
total. Each round also takes a max over k cursors, and there is at most one
round per value of the shortest list, so the total is O(N + k &middot;
min length). A heap of the cursors would make the max cheaper, but with k in
the hundreds it does not matter. Extra space is O(k) for the cursors.</p>
<p>For two lists this is the classic two pointer merge, which is the answer to
level 2's "what if both are sorted" follow-up.</p>

<h3>Follow-ups for a faster version</h3>
<ul>
  <li><strong>One array is tiny and the other is huge and sorted.</strong> Binary search each small value in the big one: O(m log n), better than O(m + n) when m is much smaller than n. Galloping search (double the step until you pass the value, then binary search) does even better when the matches are spread out.</li>
  <li><strong>The big array is on disk.</strong> Load the small one into a hash map and stream the big one through in chunks. If both are too big, sort both externally and merge them with two pointers.</li>
  <li><strong>Many machines.</strong> Hash partition both arrays by value so equal values meet on the same machine, then intersect each partition on its own.</li>
</ul>

<h3>Where this shows up in MongoDB</h3>
<p>A query like <code>{ status: "A", qty: { $gt: 10 } }</code> with an index
on each field can intersect the two index scans instead of choosing one. The
query planner has an <code>AND_SORTED</code> stage that does level 3 on
record ids coming out of index scans in order, and an <code>AND_HASH</code>
stage that does level 1 when they do not come out sorted. A compound index
on both fields usually beats intersecting two indexes, which is worth saying
if the conversation turns to databases.</p>

<h3>Common traps</h3>
<ul>
  <li><code>x in list</code> inside a loop, which is O(m &middot; n). It passes the examples and times out on the hidden cases.</li>
  <li>Level 1: reporting a value as many times as it appears in the larger array.</li>
  <li>Level 3: forgetting to step past duplicates after a match, which reports the same value twice or loops forever.</li>
  <li>Level 3: indexing an empty list when looking for the first maximum.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./mongodb-array-intersection.tests.json').then((module) => module.default as TestCase[]),
}
