import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './meta-kth-largest.leetcode.json'
import referenceJavaScript from './meta-kth-largest.reference.js?raw'
import referencePython from './meta-kth-largest.reference.py?raw'
import starterJavaScript from './meta-kth-largest.starter.js?raw'
import starterPython from './meta-kth-largest.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>The k-th largest value, three ways. The levels are LeetCode 215, 973 and
703. Levels 1 and 2 are methods on <code>class Solution</code> in Python,
or functions in JavaScript; level 3 is a small class of its own.</p>
<p>All three are the same idea: keep the best k seen so far in a heap whose
root is the one that falls out next. Meta interviewers ask for the heap,
then ask what quickselect would change, so be ready to say both.</p>
`

const source = `
<p>A Meta SWE intern candidate listed their two 45 minute interviews on
<a href="https://leetcode.com/discuss/post/6154210/meta-swe-internship-by-anonymous_user-r0sl/" target="_blank" rel="noreferrer">LeetCode Discuss</a>
on 16 December 2024. The first was Kth Largest Element in an Array
(LeetCode 215) and Lowest Common Ancestor. They solved the first with a
heap and mentioned quickselect, which the interviewer did not ask them to
write.
A London SWE intern candidate who interviewed in February 2025
<a href="https://leetcode.com/discuss/post/6649571/meta-interview-swe-intern-by-anonymous_u-vx9m/" target="_blank" rel="noreferrer">got</a>
K Closest Points to Origin (LeetCode 973) and was asked about the min heap
they used: its complexity and how a heap works. K Closest Points also came
up in a Meta screening round
<a href="https://leetcode.com/discuss/post/7173899/meta-screening-round-by-anonymous_user-hj3c/" target="_blank" rel="noreferrer">posted</a>
on 10 September 2025 (an experienced hire), with a discussion of min heap
against max heap.</p>
<p>The
<a href="https://www.1point3acres.com/interview/problems/company/meta" target="_blank" rel="noreferrer">1point3acres Meta question bank</a>
lists k-th largest with quickselect as a follow-up, 4 reports from
20 November 2025 to 6 May 2026, in phone screens and onsites.</p>
<p>Level 3 is not from a report. It is LeetCode 703, the streaming version,
picked because "what if the numbers keep arriving?" is the obvious next
question once you have the size k heap.</p>
<p>For ServiceNow, a Santa Clara intern candidate who got an offer in
November 2024 listed a min heap and sorting question on
<a href="https://www.glassdoor.com/Interview/ServiceNow-Interview-E403326-RVW92754608.htm" target="_blank" rel="noreferrer">Glassdoor</a>,
in a set of three 30 minute rounds. The problem is not named; LeetCode 215 is
on the
<a href="https://raw.githubusercontent.com/snehasishroy/leetcode-companywise-interview-questions/master/servicenow/all.csv" target="_blank" rel="noreferrer">ServiceNow LeetCode list</a>.</p>
`

export const metaKthLargest: Problem = {
  slug: 'meta-kth-largest',
  title: 'Kth Largest, K Closest, Then a Stream',
  difficulty: 'Medium',
  budgetMinutes: 35,
  companies: ['meta', 'servicenow'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Heap', 'Quickselect', 'Sorting', 'Streaming'],
  oopFocus: [
    'Keep only the k items that can still matter, so each new value costs O(log k)',
    'Choose min heap or max heap by asking which item should fall out next',
    'Compare squared distances: same order as the real ones, and exact',
  ],
  summary:
    'LeetCode 215, 973 and 703: the k-th largest in O(n log k) or O(n) average with quickselect, the k points closest to the origin, then the k-th largest of a growing stream.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 10,
      title: 'Kth largest',
      goal: 'A size k heap, or quickselect',
      description: 'LeetCode 215: the k-th largest value of an array.',
      statement: `
<p>Sort <code>nums</code> from largest to smallest and count down to
position k: that value is the answer. Write
<code>findKthLargest(nums, k)</code> to return it, ideally without
actually sorting.</p>
<ul>
  <li>Repeated values each take their own position: in <code>[3, 3, 2]</code> the second largest is 3, not 2.</li>
  <li>With <code>k = 1</code> the answer is the maximum, and with <code>k</code> equal to the length it is the minimum.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>nums</code> has 1 to 10<sup>5</sup> values, each from -10<sup>4</sup> to 10<sup>4</sup>.</li>
  <li><code>k</code> is at least 1 and at most the length of <code>nums</code>.</li>
</ul>
<p><strong>Follow-up:</strong> a full sort is O(n log n) and a heap that
holds k values is O(n log k). Quickselect averages O(n), but a version
that always takes the first element as pivot, or splits only into "less"
and "not less", turns quadratic. Hidden cases have 12,000 copies of one
value and 10,000 values already sorted, with a 1 second limit.</p>
`,
    },
    {
      level: 2,
      minutes: 10,
      title: 'K closest points',
      goal: 'The same heap, keyed on distance',
      description: 'LeetCode 973: the k points nearest the origin.',
      statement: `
<p>Each entry of <code>points</code> is a point <code>[x, y]</code> on the
plane. Write <code>kClosest(points, k)</code>, which returns the
<code>k</code> points nearest to the origin, measuring distance the usual
way, <code>sqrt(x<sup>2</sup> + y<sup>2</sup>)</code>.</p>
<ul>
  <li>The order of the returned points does not matter.</li>
  <li>The cases are built so there is exactly one right set: the k-th nearest point is strictly nearer than the next one. A point listed twice in <code>points</code> can appear twice in the answer.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>points</code> has 1 to 10<sup>4</sup> points, with coordinates from -10<sup>4</sup> to 10<sup>4</sup>.</li>
  <li><code>k</code> is at least 1 and at most the number of points.</li>
</ul>
<p><strong>Follow-up:</strong> min heap or max heap, and how big? Sorting
every point is O(n log n); keeping only k of them is O(n log k).</p>
`,
    },
    {
      level: 3,
      minutes: 15,
      title: 'A stream',
      goal: 'Keep the answer current as values arrive',
      description: 'LeetCode 703: the k-th largest after every new value.',
      statement: `
<p>Now the values come in one at a time. Build a class
<code>KthLargest</code>:</p>
<ul>
  <li><code>KthLargest(k, nums)</code> remembers <code>k</code> and starts out holding every value in <code>nums</code>.</li>
  <li><code>add(val)</code> takes in one more value and returns the k-th largest of everything held so far, the starting values included.</li>
</ul>
<p>By the time any <code>add</code> returns, at least k values are held.
So <code>nums</code> can start one short of k, or empty when k is 1.</p>
<p>A case is two lines, the operations and then their arguments. The judge
constructs the object from the first pair and calls the others in order;
the expected output lists each call's return value, <code>null</code> for
the constructor.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>nums</code> starts with 0 to 10<sup>4</sup> values, and <code>k</code> is from 1 to one more than that.</li>
  <li>Every value, starting or added, is from -10<sup>4</sup> to 10<sup>4</sup>.</li>
  <li>A case makes at most 10<sup>4</sup> calls to <code>add</code>.</li>
</ul>
<p><strong>Follow-up:</strong> re-sorting on every <code>add</code> costs
O(n log n) per call, and <code>add</code> can be O(log k). A hidden case
starts with 3,000 values and adds 3,000 more, with a 1 second limit.</p>
`,
    },
  ],
  hints: [
    'Level 1: a min heap that never holds more than k values. Push each value; when the heap grows past k, pop the smallest. The root at the end is the answer.',
    'Why a min heap for the largest values: the root is the weakest of the k you are keeping, which is exactly the one to drop when a bigger value shows up.',
    'Quickselect: partition around a random pivot into less, equal and greater, then keep only the part that holds index n - k. The equal band is what stops an array of identical values from going quadratic.',
    'Level 2: flip it. You keep the k closest, so the one to drop is the farthest: a max heap of size k on x*x + y*y. In Python, push the negated distance.',
    'Level 3: the level 1 heap, kept alive between calls. Trim it to k in the constructor; then add pushes when the heap is short, or replaces the root when the new value beats it.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Distinct or not?</strong> The k-th largest counts duplicates. Ask; a few interviewers mean the k-th distinct.</li>
  <li><strong>Is k always valid?</strong> Here yes. In the real round, say what you would do if it were not.</li>
  <li><strong>May I change the input?</strong> Quickselect rearranges it. Copy it, or ask.</li>
  <li><strong>Ties at level 2?</strong> This version guarantees a unique answer. Ask what to do with points at the same distance; the usual answer is "any of them".</li>
</ul>

<h3>Level 1: a heap of size k</h3>
<pre><code>def findKthLargest(self, nums, k):
    heap = nums[:k]
    heapify(heap)
    for x in nums[k:]:
        if x &gt; heap[0]:
            heapreplace(heap, x)
    return heap[0]</code></pre>
<p>The heap holds the k largest values seen so far, and its root is the
smallest of them. A new value only matters if it beats the root, and then
it replaces it. O(n log k) time, O(k) space. <code>heapq.nlargest(k,
nums)[-1]</code> is the same thing in one line, and saying so is fine; the
interviewer will still want to hear how it works.</p>

<h3>Level 1, the other answer: quickselect</h3>
<pre><code>def findKthLargest(self, nums, k):
    a = list(nums)
    target = len(a) - k                  # index in ascending order
    lo, hi = 0, len(a) - 1
    while lo &lt; hi:
        pivot = a[random.randint(lo, hi)]   # needs import random
        lt, i, gt = lo, lo, hi           # a[lo:lt] &lt; pivot, a[gt+1:hi+1] &gt; pivot
        while i &lt;= gt:
            if a[i] &lt; pivot:
                a[lt], a[i] = a[i], a[lt]; lt += 1; i += 1
            elif a[i] &gt; pivot:
                a[i], a[gt] = a[gt], a[i]; gt -= 1
            else:
                i += 1
        if target &lt; lt:
            hi = lt - 1
        elif target &gt; gt:
            lo = gt + 1
        else:
            return pivot
    return a[lo]</code></pre>
<p>Each round keeps one side, so the expected work is n + n/2 + n/4 + ...,
O(n) on average and O(1) extra space. Two details carry it. A random pivot
keeps sorted input from being the worst case. The three way split settles
every copy of the pivot at once; a two way split on 12,000 equal values
peels off one element per round, which is O(n<sup>2</sup>). The worst case
is still O(n<sup>2</sup>) in theory; median of medians fixes that and is
not something anyone expects you to write.</p>

<h3>Level 2: the farthest one falls out</h3>
<pre><code>def kClosest(self, points, k):
    heap = []                            # (-distance, x, y): a max heap
    for x, y in points:
        d = x * x + y * y
        if len(heap) &lt; k:
            heappush(heap, (-d, x, y))
        elif d &lt; -heap[0][0]:
            heapreplace(heap, (-d, x, y))
    return [[x, y] for _, x, y in heap]</code></pre>
<p>Keeping the k closest means dropping the farthest, so the root must be
the farthest: a max heap, which in Python is a min heap of negated keys.
Squared distances order points the same way as real ones and stay
integers, so there is no rounding to worry about. O(n log k).</p>
<p>The "min heap vs max heap" question from the reports is this: a min heap
of all n points also works (push all, pop k), at O(n + k log n) with
<code>heapify</code>, but O(n) memory. The size k max heap uses O(k) memory
and also works when the points arrive as a stream.</p>

<h3>Level 3: keep the heap between calls</h3>
<pre><code>class KthLargest:
    def __init__(self, k, nums):
        self.k = k
        self.heap = list(nums)
        heapify(self.heap)
        while len(self.heap) &gt; k:
            heappop(self.heap)

    def add(self, val):
        if len(self.heap) &lt; self.k:
            heappush(self.heap, val)
        elif val &gt; self.heap[0]:
            heapreplace(self.heap, val)
        return self.heap[0]</code></pre>
<p>Values are only ever added, so anything that falls below the k-th
largest can never come back, and dropping it is safe. The constructor is
O(n + (n - k) log n); each <code>add</code> is O(log k). In JavaScript
there is no built-in heap, so you write a small one (about 30 lines, see
the reference) or say up front that you will and agree an interface with
the interviewer.</p>

<h3>Complexity</h3>
<ul>
  <li>Level 1: O(n log k) time and O(k) space with the heap; O(n) average time and O(1) extra space with quickselect.</li>
  <li>Level 2: O(n log k) time, O(k) space.</li>
  <li>Level 3: O(log k) per <code>add</code>, O(k) space.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>A max heap of everything for level 1, then popping k times: correct, but O(n + k log n) time and O(n) space, and not what "keep the best k" means.</li>
  <li>Quickselect with the first element as pivot, or a two way split, on sorted or all-equal input.</li>
  <li>Answering the k-th smallest: index <code>k - 1</code> of an ascending sort instead of <code>n - k</code>.</li>
  <li>Level 2: <code>math.sqrt</code> on every point. Not wrong here, but slower and it invites rounding questions.</li>
  <li>Level 2: a min heap of size k on distance, which keeps the k farthest points rather than the k closest.</li>
  <li>Level 3: forgetting that <code>nums</code> can be shorter than k, so the first <code>add</code> must push rather than compare with a root that is not there.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Top k frequent elements</strong> (LeetCode 347): count, then the same size k heap on counts, or bucket sort for O(n).</li>
  <li><strong>The median of a stream</strong> (LeetCode 295): two heaps, a max heap for the lower half and a min heap for the upper.</li>
  <li><strong>The k largest of a huge file</strong>: the size k heap streams through it in O(k) memory; quickselect needs it all in memory.</li>
  <li><strong>Remove values from the stream</strong>: a heap cannot delete from the middle cheaply. Use a sorted container, or lazy deletion with a count of pending removals.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./meta-kth-largest.tests.json').then((module) => module.default as TestCase[]),
}
