import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './ziprecruiter-lamps-control-points.leetcode.json'
import referenceJavaScript from './ziprecruiter-lamps-control-points.reference.js?raw'
import referencePython from './ziprecruiter-lamps-control-points.reference.py?raw'
import starterJavaScript from './ziprecruiter-lamps-control-points.starter.js?raw'
import starterPython from './ziprecruiter-lamps-control-points.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>The last question of a CodeSignal style general coding assessment is
often this kind: a direct answer that is obviously correct and too slow, and
a sort that makes it fast. This one is LeetCode 2251, Number of Flowers in
Full Bloom, with lamps on a street. Write it as one method of
<code>class Solution</code> in Python, or one function in JavaScript.</p>
`

const source = `
<p>The 1point3acres problem list for ZipRecruiter has
<a href="https://www.1point3acres.com/interview/problems/ziprecruiter-lamp-and-control-points" target="_blank" rel="noreferrer">Lamps and Control Points</a>
with a single sample: lamp ranges and a list of points, answered with how
many lamps cover each point. The listing's written summary describes a
different problem (guests in an ID check queue), so the statement here is
reconstructed from that sample, which only works out if a lamp lights both
of its ends. The listing gives no date, level or limits. The samples and
limits here are this problem's own.</p>
<p>ZipRecruiter used a four question CodeSignal assessment through 2024: a
<a href="https://www.glassdoor.com/Interview/ZipRecruiter-Interview-E531004-RVW81599994.htm" target="_blank" rel="noreferrer">Glassdoor review from November 2023</a>
describes one easy, two medium and one harder question, and one from
<a href="https://www.glassdoor.com/Interview/ZipRecruiter-Interview-E531004-RVW91486808.htm" target="_blank" rel="noreferrer">September 2024</a>
had four questions in 90 minutes. Reports from late 2025 on describe the
multi-level industry format instead, so treat this as practice for the last,
timed question of the older test.</p>
`

export const ziprecruiterLampsControlPoints: Problem = {
  slug: 'ziprecruiter-lamps-control-points',
  title: 'Lamps and Control Points',
  difficulty: 'Medium',
  budgetMinutes: 30,
  companies: ['ziprecruiter'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Binary search', 'Sorting', 'Intervals', 'Prefix sums'],
  oopFocus: [
    'Turn "how many intervals cover p" into two counts over sorted ends',
    'Sort once, answer each query with a binary search',
    'Keep the answers in the order the points were given',
  ],
  summary:
    'For each control point on a street, count the lamps whose range lights it, fast enough for tens of thousands of lamps and points.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 30,
      title: 'Count the lamps at every point',
      goal: 'Two sorted lists and two binary searches per point',
      description: 'How many lamps light each control point?',
      statement: `
<p>Lamps stand along a straight street. <code>lamps[i] = [l, r]</code> means
lamp <code>i</code> lights every coordinate from <code>l</code> to
<code>r</code>, both ends included. <code>points[j]</code> is the coordinate
of a control point.</p>
<p>Return an array <code>answer</code> of the same length as
<code>points</code>, where <code>answer[j]</code> is the number of lamps that
light <code>points[j]</code>.</p>
<ul>
  <li>A lamp may light a single coordinate: <code>[4, 4]</code> lights only 4.</li>
  <li>Lamps may overlap and may be identical; each one counts.</li>
  <li>Points may repeat and come in any order. Answer them in the order given.</li>
</ul>
<p>Write <code>litLamps(lamps, points)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= lamps.length &lt;= 5 &times; 10<sup>4</sup></code></li>
  <li><code>1 &lt;= points.length &lt;= 5 &times; 10<sup>4</sup></code></li>
  <li><code>-10<sup>9</sup> &lt;= l &lt;= r &lt;= 10<sup>9</sup></code> and <code>-10<sup>9</sup> &lt;= points[j] &lt;= 10<sup>9</sup></code></li>
</ul>
<p><strong>Follow-up:</strong> checking every lamp for every point is
O(n &times; m). Hidden cases have 5,000 lamps and 5,000 points with a time
limit. Can you do it in O((n + m) log n)?</p>
`,
    },
  ],
  hints: [
    'Checking every lamp against every point is correct. Write it first if you are stuck, then make it fast.',
    'A lamp lights p exactly when it starts at or before p and does not end before p.',
    'Every lamp that ends before p also started before p. So the lamps lighting p are (lamps with l <= p) minus (lamps with r < p).',
    'Sort all the starts into one list and all the ends into another. Each of those two counts is then one binary search.',
    'In Python, bisect_right(starts, p) counts starts <= p and bisect_left(ends, p) counts ends < p. Getting left and right swapped is the usual bug.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Are the ends included?</strong> Yes. The first sample needs it: point 6 is lit by <code>[2, 6]</code> and <code>[6, 8]</code> as well as <code>[4, 10]</code>, which is how it gets 3.</li>
  <li><strong>Can coordinates be negative or huge?</strong> Here yes, up to 10<sup>9</sup>. That rules out an array indexed by coordinate.</li>
  <li><strong>Are the points sorted?</strong> No, and the answer keeps their order.</li>
</ul>

<h3>Brute force first</h3>
<pre><code>return [sum(l &lt;= p &lt;= r for l, r in lamps) for p in points]</code></pre>
<p>O(n &times; m): 25 million checks on the large cases. Correct, and the
right thing to say first in the room.</p>

<h3>Two sorted lists</h3>
<pre><code>starts = sorted(l for l, _ in lamps)
ends = sorted(r for _, r in lamps)
return [bisect_right(starts, p) - bisect_left(ends, p) for p in points]</code></pre>
<p>Every lamp with <code>r &lt; p</code> has <code>l &lt;= r &lt; p</code>, so
it is inside the first count. Subtracting the lamps that already ended leaves
exactly the ones that started and have not ended: the ones that light
<code>p</code>. The sorts cost O(n log n) and each point two O(log n)
searches.</p>
<p>The <code>right</code> and <code>left</code> encode the inclusive ends: a
start equal to <code>p</code> counts as started, an end equal to
<code>p</code> does not count as ended.</p>

<h3>Another way: sort the points too</h3>
<p>Sort the points with their original indexes, turn each lamp into a +1 event
at <code>l</code> and a -1 event at <code>r + 1</code>, and sweep both sorted
lists together, keeping a running count. Write each answer at its point's
original index. Same O((n + m) log(n + m)), more code, and it is the sweep
line you need when the question asks for the brightest point instead.</p>

<h3>Complexity</h3>
<p>O(n log n + m log n) time and O(n + m) space.</p>

<h3>Common traps</h3>
<ul>
  <li><code>bisect_left</code> on the starts or <code>bisect_right</code> on the ends, which drops lamps that start or end exactly at the point.</li>
  <li>Sorting the points and returning the answers in sorted order.</li>
  <li>A difference array indexed by coordinate. It works for the sample and needs 2 &times; 10<sup>9</sup> cells for the real limits.</li>
  <li>The default JavaScript <code>sort()</code>, which sorts <code>-5</code> after <code>-10</code> and <code>10</code> before <code>9</code>.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>The coordinate lit by the most lamps.</strong> The sweep line above, keeping the maximum of the running count (LeetCode 253 asks the same about meeting rooms).</li>
  <li><strong>Lamps are added and removed between queries.</strong> A Fenwick tree over the compressed coordinates: +1 at <code>l</code>, -1 just after <code>r</code>, and a prefix sum per query, each O(log n).</li>
  <li><strong>Points that no lamp lights.</strong> Read them off the same answer array: the zeros.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./ziprecruiter-lamps-control-points.tests.json').then((module) => module.default as TestCase[]),
}
