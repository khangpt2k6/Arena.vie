import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './servicenow-water-bars.leetcode.json'
import referenceJavaScript from './servicenow-water-bars.reference.js?raw'
import referencePython from './servicenow-water-bars.reference.py?raw'
import starterJavaScript from './servicenow-water-bars.starter.js?raw'
import starterPython from './servicenow-water-bars.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>An array <code>height</code> of <code>n</code> non-negative integers
describes a row of vertical bars on flat ground. The bar at index
<code>i</code> stands at position <code>i</code> and is
<code>height[i]</code> units tall, so neighbouring bars are one unit
apart.</p>
<p>Implement the following methods in the provided <code>Solution</code>
class (top-level functions in JavaScript). Each level adds one method.</p>
`

const source = `
<p>Both levels come from PracHub's ServiceNow question bank. Both pages are
other companies' reports, and PracHub only lists ServiceNow under "also asked
at".</p>
<ul>
  <li>Level 1 is LeetCode 11, Container With Most Water. PracHub's
  <a href="https://prachub.com/interview-questions/choose-vertical-sides-for-the-greatest-water-capacity" target="_blank" rel="noreferrer">page for it</a>
  is a Google report from 20 October 2026.</li>
  <li>Level 2 is LeetCode 42, Trapping Rain Water. PracHub's
  <a href="https://prachub.com/interview-questions/measure-rainwater-held-between-bars" target="_blank" rel="noreferrer">page for it</a>
  is an Amazon report from 16 October 2026.</li>
</ul>
<p>Both pages give the round as "Other" and the role as Software Engineer,
with no level. The limits are the pages'. Putting the two in one problem, and
the samples, are this site's choices. The hidden cases here stop at 12,000
bars for level 1 so the test file stays small.</p>
`

export const servicenowWaterBars: Problem = {
  slug: 'servicenow-water-bars',
  title: 'Most Water, Then Trapped Rain',
  difficulty: 'Medium',
  budgetMinutes: 35,
  companies: ['servicenow'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Two pointers', 'Arrays', 'Greedy', 'Prefix sums'],
  oopFocus: [
    'Start from the widest choice and argue which side can never do better',
    'Break a whole-row question into one index at a time: the water above it is set by the tallest bar on each side',
    'Swap two arrays of running maxima for two pointers once only the lower side matters',
  ],
  summary:
    'LeetCode 11 then 42 on one row of bars: the two bars that hold the most water between them, then the total rain the whole row traps.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'Most water',
      goal: 'Two pointers, move the shorter wall',
      description: 'LeetCode 11: the two bars that hold the most water.',
      statement: `
<p>Pick two different bars and use them as the two walls of a container, with
the ground as its floor. Treat each bar as a thin wall with no width. The
walls stay upright, and the bars between them do not get in the way.</p>
<p>Implement <code>maxArea(height)</code>. Return the most water any such
container can hold.</p>
<ul>
  <li>Walls at indices <code>i &lt; j</code> are <code>j - i</code> apart.</li>
  <li>The water cannot rise above the shorter wall, so the container holds <code>(j - i) * min(height[i], height[j])</code>.</li>
  <li>Return the amount, not the indices.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>2 &lt;= n &lt;= 10<sup>5</sup></code></li>
  <li><code>0 &lt;= height[i] &lt;= 10<sup>4</sup></code></li>
</ul>
<p><strong>Follow-up:</strong> trying every pair is O(n<sup>2</sup>). Can you
do it in one pass with two pointers, and say why moving the shorter wall is
safe?</p>
`,
    },
    {
      level: 2,
      minutes: 20,
      title: 'Trapped rain',
      goal: 'Each index fills to the lower of its two tallest walls',
      description: 'LeetCode 42: the total rain the row holds.',
      statement: `
<p>Now each bar is a solid block one unit wide, and neighbouring blocks
touch. Rain falls on the whole row. Water that can flow off either end of the
row is lost, and the rest stays in the dips between bars.</p>
<p>Implement <code>trap(height)</code>. Return how much water the row holds
after the rain, counted in unit squares of the side view.</p>
<ul>
  <li>A row of one or two bars has no dip, so it holds <code>0</code>.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= n &lt;= 2 * 10<sup>4</sup></code></li>
  <li><code>0 &lt;= height[i] &lt;= 10<sup>5</sup></code></li>
</ul>
<p><strong>Follow-up:</strong> can you do it in O(n) time with O(1) extra
space?</p>
`,
    },
  ],
  hints: [
    'Level 1: a pair holds its width times its shorter wall. Trying every pair is O(n^2), too slow for 10^5 bars, but it is the right thing to say first.',
    'Start with the widest pair, the two ends. Every other pair is narrower, so it can only win with a taller shorter wall.',
    'Move the pointer at the shorter wall inward. Every pair that keeps that wall is narrower and still capped by it, so none of them can beat what you just measured. Stop when the pointers meet.',
    'Level 2: look at one index at a time. The water above it rises to the lower of the tallest bar on its left and the tallest bar on its right (each side counting the index itself), minus its own height.',
    'Two arrays of running maxima, one filled from each end, give every index its level in O(n) time and O(n) space.',
    'For O(1) space, use two pointers again. If the left bar is lower than the right bar, the right side already has a bar at least as tall as anything seen on the left, so the left index fills to the tallest bar seen from the left. Count it and move left. Otherwise do the same from the right.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Level 1: do the bars between the walls matter?</strong> No. The container is the two walls and the floor.</li>
  <li><strong>Do bars have width?</strong> Thin walls in level 1, blocks one unit wide in level 2.</li>
  <li><strong>Can a height be 0?</strong> Yes. A wall of height 0 holds nothing, and a bar of height 0 in level 2 is a dip.</li>
  <li><strong>Does the answer fit in 32 bits?</strong> Yes, just: at most 10<sup>9</sup> in level 1 and 2 &times; 10<sup>9</sup> in level 2, under 2<sup>31</sup> - 1.</li>
</ul>

<h3>Level 1: two pointers, move the shorter wall</h3>
<pre><code>def maxArea(self, height):
    left, right = 0, len(height) - 1
    best = 0
    while left &lt; right:
        best = max(best, (right - left) * min(height[left], height[right]))
        if height[left] &lt; height[right]:
            left += 1
        else:
            right -= 1
    return best</code></pre>
<p>Say the left wall is the shorter one. Every pair that keeps it and swaps
the right wall for one further in is narrower, and its water is still capped
by the left wall. So none of those pairs can beat the pair just measured,
and the left wall can be dropped for good. Each step drops one wall, so the
loop runs n - 1 times. When the two walls are equal, moving either one is
safe by the same argument.</p>

<h3>Level 2: each index fills to the lower of its two tallest walls</h3>
<p>The water above index <code>i</code> rises to
<code>min(tallest on the left, tallest on the right)</code>, both counting
<code>i</code> itself, and holds that level minus <code>height[i]</code>.
Two arrays of running maxima, one from each end, compute every level in
O(n). The two pointer version below needs no arrays:</p>
<pre><code>def trap(self, height):
    left, right = 0, len(height) - 1
    left_top = right_top = water = 0
    while left &lt; right:
        if height[left] &lt; height[right]:
            left_top = max(left_top, height[left])
            water += left_top - height[left]
            left += 1
        else:
            right_top = max(right_top, height[right])
            water += right_top - height[right]
            right -= 1
    return water</code></pre>
<p>The taller of the two pointer bars is always at least as tall as every
bar already passed, on either side. So when the left bar is the lower one,
the right bar is at least as tall as <code>left_top</code>, and the level at
<code>left</code> is <code>left_top</code>. The same holds from the
right. A monotonic stack is a third O(n) answer: it fills the water in
horizontal layers as each taller bar closes a dip.</p>

<h3>Complexity</h3>
<ul>
  <li>Level 1: O(n) time, O(1) extra space. Every pair: O(n<sup>2</sup>).</li>
  <li>Level 2: O(n) time and O(1) extra space with two pointers, O(n) space with the arrays of maxima or the stack. Scanning both sides from every index: O(n<sup>2</sup>).</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Level 1: moving the taller wall, which can skip the best pair.</li>
  <li>Level 1: using the taller wall's height, or adding the bars in between.</li>
  <li>Level 2: filling to the nearest taller bar instead of the tallest one on each side.</li>
  <li>Level 2: letting the first or last bar hold water. Nothing walls it in on the outside.</li>
  <li>Level 2: counting water at the taller end in the two pointer version. The other side may be too low to hold that level.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Return the two indices</strong> for level 1, with a tie rule such as the smallest left index.</li>
  <li><strong>Largest Rectangle in Histogram</strong> (LeetCode 84): the monotonic stack from level 2, used to find each bar's widest span.</li>
  <li><strong>Trapping Rain Water II</strong> (LeetCode 407): a height map grid. Grow inward from the border with a min heap, the 2D form of moving the lower side.</li>
  <li><strong>Bars change over time</strong>: an update to one bar can change the water far away, so say what you would recompute.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./servicenow-water-bars.tests.json').then((module) => module.default as TestCase[]),
}
