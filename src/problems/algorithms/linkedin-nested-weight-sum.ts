import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './linkedin-nested-weight-sum.leetcode.json'
import referenceJavaScript from './linkedin-nested-weight-sum.reference.js?raw'
import referencePython from './linkedin-nested-weight-sum.reference.py?raw'
import starterJavaScript from './linkedin-nested-weight-sum.starter.js?raw'
import starterPython from './linkedin-nested-weight-sum.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>You are given a nested list. Each item is an integer or another nested
list, to any depth.</p>
<p>The <strong>depth</strong> of an integer is the number of lists that
enclose it. In <code>[5, [7, [9]]]</code>, 5 has depth 1, 7 has depth 2 and
9 has depth 3.</p>
<p>Implement the following methods in the provided <code>Solution</code>
class (top-level functions in JavaScript). Each level adds one method. Level
1 weights each integer by its depth (LeetCode 339). Level 2 reverses the
weights so the deepest integers count least (LeetCode 364).</p>
<p>LeetCode passes a list of <code>NestedInteger</code> objects with
<code>isInteger()</code>, <code>getInteger()</code> and
<code>getList()</code>. This judge passes the same structure as plain lists:
each item is either an integer or a list. The starter shows how the three
calls translate.</p>
`

const source = `
<p>LeetCode 364 tops LinkedIn's tagged list for the last 30 days and the last
3 months in the
<a href="https://github.com/liquidslr/leetcode-company-wise-problems/tree/main/LinkedIn" target="_blank" rel="noreferrer">liquidslr company-wise lists</a>,
and candidates keep reporting it in the technical phone screen. An
<a href="https://leetcode.com/discuss/post/8584139/linkedin-ic2-swe-apps-team-usa-interview-vese/" target="_blank" rel="noreferrer">IC2 SWE Apps candidate in the US</a>
(October 2026) had LeetCode 364 and Valid Number in one screen, on CoderPad,
where the code could not be run. An
<a href="https://leetcode.com/discuss/post/7645779/linkedin-interview-experience-software-e-4ueh/" target="_blank" rel="noreferrer">IC2 candidate</a>
(March 2026) got Nested List Weight Sum in the phone screen, and three
infrastructure candidates got LeetCode 364 in theirs:
<a href="https://leetcode.com/discuss/post/7611072/linkedin-sde-interview-experience-bangal-zkfs/" target="_blank" rel="noreferrer">February 2026</a>,
<a href="https://leetcode.com/discuss/post/7359617/linkedin-interview-experience-ic-2-infra-k903/" target="_blank" rel="noreferrer">November 2025</a>
(four follow-ups, the last one keeping a sum per level in a hash map) and
<a href="https://leetcode.com/discuss/post/7346832/linkedin-swe-infra-track-interviews-reje-nh70/" target="_blank" rel="noreferrer">November 2025</a>.
An
<a href="https://leetcode.com/discuss/post/7560756/linkedin-phone-screening-successful-by-v-td60/" target="_blank" rel="noreferrer">infrastructure phone screen</a>
(February 2026) walked through the same reversed weights level by level.</p>
<p>All of these are IC2 or experienced full time screens; no intern report
names the question. Both levels are the LeetCode problems as they stand. The
rule that an empty list deeper than every integer does not count toward the
maximum depth is LeetCode 364's definition, made explicit here because it is
the easiest edge case to get wrong.</p>
<p>Nested List Weight Sum is also 13th on LeetCode's all-time Meta list (as
mirrored in the
<a href="https://github.com/liquidslr/leetcode-company-wise-problems/tree/main/Meta" target="_blank" rel="noreferrer">liquidslr lists</a>,
updated 21 October 2026).</p>
`

export const linkedinNestedWeightSum: Problem = {
  slug: 'linkedin-nested-weight-sum',
  title: 'Nested List Weight Sum',
  difficulty: 'Medium',
  budgetMinutes: 30,
  companies: ['linkedin', 'meta'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Depth-first search', 'Breadth-first search', 'Recursion'],
  oopFocus: [
    'Walk a recursive structure with either recursion or a queue of levels, and know which you picked',
    'Turn a weight that depends on the whole input into per-level sums you combine at the end',
    'Define the maximum depth by integers, not by lists, and test the empty list case',
  ],
  summary:
    'Sum the integers of a nested list weighted by depth (LeetCode 339), then weighted from the bottom so the deepest integers count once (LeetCode 364).',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 10,
      title: 'Weighted by depth',
      goal: 'Visit every integer once and know its depth',
      description: 'LeetCode 339: each integer times its depth.',
      statement: `
<p>Implement <code>depthSum(nestedList)</code>. Multiply each integer in
<code>nestedList</code> by its depth and return the total.</p>
<ul>
  <li>Integers directly in <code>nestedList</code> have depth 1. Each enclosing list adds 1.</li>
  <li>Lists may be empty. An empty list adds nothing.</li>
  <li>Integers may be negative.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>nestedList</code> holds at most 10<sup>5</sup> items in total, integers and lists together, and may be empty.</li>
  <li>No integer is deeper than 50.</li>
  <li>Every integer is between -100 and 100.</li>
</ul>
`,
    },
    {
      level: 2,
      minutes: 20,
      title: 'Weighted from the bottom',
      goal: 'Combine per-level sums once the deepest level is known',
      description: 'LeetCode 364: the deepest integers weigh 1.',
      statement: `
<p>Let <code>maxDepth</code> be the depth of the deepest integer. An integer
at depth <code>d</code> now has weight <code>maxDepth - d + 1</code>: 1 at
the deepest level, and <code>maxDepth</code> at the outermost level.</p>
<p>Implement <code>depthSumInverse(nestedList)</code>. Return the sum of each
integer times its weight.</p>
<ul>
  <li><code>maxDepth</code> counts integers only. In <code>[[[[]]], 3]</code> the empty lists go three levels deeper than the 3, but the 3 is the deepest integer, so <code>maxDepth</code> is 1 and the answer is 3.</li>
  <li>Zero is an integer: in <code>[1, [0]]</code>, <code>maxDepth</code> is 2.</li>
  <li>If there are no integers, return 0.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The level 1 constraints hold.</li>
</ul>
<p><strong>Follow-up:</strong> can you do it without first walking the list
to find <code>maxDepth</code>?</p>
`,
    },
  ],
  hints: [
    'Level 1: a recursive helper that takes a list and its depth works. So does a queue that holds one level at a time.',
    'Level by level: everything in the current level that is an integer adds value * depth; everything that is a list contributes its items to the next level.',
    'Level 2: you cannot weigh an integer until you know maxDepth. Record the sum at each depth as you go, and the deepest depth where you saw an integer.',
    'With sums[d] for each depth, the answer is the sum of sums[d] * (maxDepth - d + 1).',
    'Track maxDepth when you see an integer, not when you see a list. A level made only of empty lists must not move it.',
    'One pass trick: keep a running sum of every integer seen so far, and add the running sum to the total after each level. An integer at depth d gets added once per level from d down to the last, which is its inverse weight. Stop at the last level that held an integer.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>What is the input?</strong> On LeetCode and in the interview it is a <code>NestedInteger</code> interface. Say the three methods out loud and use them; do not reach into fields.</li>
  <li><strong>Can lists be empty?</strong> Yes. That matters at level 2.</li>
  <li><strong>How deep can it go?</strong> Here 50. Without a bound, recursion can overflow the stack, which is one of the follow-ups interviewers ask about. A queue of levels avoids it.</li>
  <li><strong>Negative values?</strong> Yes, so do not use a zero sum to mean "no integers at this level".</li>
</ul>

<h3>Level 1: depth times value</h3>
<pre><code>def depthSum(self, nestedList):
    total, depth, level = 0, 1, nestedList
    while level:
        nxt = []
        for item in level:
            if isinstance(item, list):
                nxt.extend(item)
            else:
                total += item * depth
        level, depth = nxt, depth + 1
    return total</code></pre>
<p>Every item is touched once: O(n) time, O(width) space for one level. The
recursive version is three lines shorter and uses O(depth) stack instead.
Either is fine; be ready to say which and why.</p>

<h3>Level 2: per-level sums, then weights</h3>
<pre><code>def depthSumInverse(self, nestedList):
    sums, deepest, depth, level = [], 0, 1, nestedList
    while level:
        total, nxt = 0, []
        for item in level:
            if isinstance(item, list):
                nxt.extend(item)
            else:
                total += item
                deepest = depth          # an integer, so this depth counts
        sums.append(total)
        level, depth = nxt, depth + 1
    return sum(sums[d - 1] * (deepest - d + 1) for d in range(1, deepest + 1))</code></pre>
<p>The weight of an integer depends on <code>maxDepth</code>, which you only
know at the end. So collect the sum per depth first and weigh at the end.
That is the per-level hash map follow-up from the November 2025 report; a
list indexed by depth is the same thing.</p>
<p>Another way to see it: <code>maxDepth - d + 1</code> summed over every
integer is <code>(maxDepth + 1) * flatSum - depthSum</code>. One walk that
computes the plain sum, the level 1 sum and the deepest integer depth gives
the answer from that formula.</p>

<h3>The one pass running sum, and its trap</h3>
<pre><code>running = total = 0
for each level, top to bottom:
    running += sum of the integers at this level
    total += running</code></pre>
<p>An integer at depth d is inside <code>running</code> for every level from d
down to the bottom, so it is added <code>maxDepth - d + 1</code> times. This
only holds if "the bottom" is the deepest integer. A breadth first loop keeps
going while there are lists left, so <code>[[[[]]], 3]</code> runs three
levels and returns 9 instead of 3. Stop adding once no integers remain below,
or subtract the extra levels at the end.</p>

<h3>Complexity</h3>
<ul>
  <li>Both levels: O(n) time for n items in total, integers and lists.</li>
  <li>Space: O(width of the widest level) with a queue, or O(depth) stack with recursion, plus O(depth) for the level sums.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Counting depth from 0, so level 1 returns the sum of every integer times one less than it should.</li>
  <li>Taking <code>maxDepth</code> from the lists, which empty lists push too deep.</li>
  <li>Using "the level sum is not zero" to decide a level has integers. <code>[1, [0]]</code> has an integer at depth 2.</li>
  <li>In JavaScript, <code>typeof item === 'object'</code> to spot a list. It works here, but <code>Array.isArray</code> says what you mean.</li>
</ul>

<h3>Follow-ups the interviewer may reach for</h3>
<ul>
  <li><strong>No recursion allowed, or very deep input.</strong> The queue of levels, as above.</li>
  <li><strong>Return the weighted sum for each level, not the total.</strong> The <code>sums</code> list already holds it.</li>
  <li><strong>Flatten the list lazily (LeetCode 341).</strong> An iterator over the integers that keeps a stack of list iterators. Another LinkedIn tagged problem on the same interface.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./linkedin-nested-weight-sum.tests.json').then((module) => module.default as TestCase[]),
}
