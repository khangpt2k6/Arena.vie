import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './twosigma-sewer-split.leetcode.json'
import referenceJavaScript from './twosigma-sewer-split.reference.js?raw'
import referencePython from './twosigma-sewer-split.reference.py?raw'
import starterJavaScript from './twosigma-sewer-split.starter.js?raw'
import starterPython from './twosigma-sewer-split.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>A sewer system is a tree of <code>n</code> nodes numbered <code>0</code>
to <code>n - 1</code>. Water flows from every node to its parent and leaves
the system at the root, node <code>0</code>.</p>
<ul>
  <li><code>parent[i]</code> is the node that node <code>i</code> drains into. The root has <code>parent[0] = -1</code>.</li>
  <li><code>inflow[i]</code> is the amount of water that enters the system at node <code>i</code>.</li>
</ul>
<p>You must cut exactly one pipe, the one between some node and its parent.
That splits the system into two parts. The load of a part is the sum of
<code>inflow</code> over its nodes.</p>
<p>Implement <code>drainagePartition(parent, inflow)</code> as a method of
the provided <code>Solution</code> class (a top-level function in
JavaScript). Return the smallest possible absolute difference between the
loads of the two parts.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>2 &lt;= n &lt;= 10<sup>5</sup></code>, where <code>n == parent.length == inflow.length</code></li>
  <li><code>parent[0] == -1</code>, and <code>0 &lt;= parent[i] &lt; i</code> for every other node</li>
  <li><code>1 &lt;= inflow[i] &lt;= 10<sup>4</sup></code></li>
  <li>No node is more than 500 pipes away from the root.</li>
</ul>
<p><strong>Follow-up:</strong> the largest hidden case has 12,000 nodes and a
2 second limit. Adding up one side again for every possible cut is too slow
there. Can you get the load below every node in one pass? Look at what
<code>parent[i] &lt; i</code> gives you.</p>
`

const source = `
<p><a href="https://www.fastprep.io/problems/twosigma-sewer-drainage-partition" target="_blank" rel="noreferrer">FastPrep</a>
lists Sewer Drainage Partition as a Two Sigma online assessment question
with 4 reports, the last in September 2026, labelled full time. A
<a href="https://prachub.com/interview-experiences/two-sigma-new-grad-software-engineer-interview-experience-two-oa-questions-advanced-the-next-day" target="_blank" rel="noreferrer">PracHub write-up</a>
of a new grad software engineer assessment from June 2026 describes the same
task as the second of two questions: a parent array, a flow per node, cut
one edge so the two sides differ as little as possible.
<a href="https://quantvault.org/two-sigma-online-assessment.html" target="_blank" rel="noreferrer">QuantVault</a>
files it as "Sewer (Split Tree)" in the HackerRank pool of about seven
questions that Two Sigma showed software engineers two at a time from 2021
to 2026.</p>
<p>No report found names an intern, so treat this as a question from the
same HackerRank assessment format that interns sit, not as a confirmed
intern question.</p>
<p>The function name and the limits follow FastPrep's page. One name is
changed: the report calls the second array <code>input</code>, and this
version calls it <code>inflow</code> so it does not hide Python's built-in
<code>input</code>. The reported limit is 10<sup>5</sup> nodes. The hidden
cases here stop at 12,000 to keep the test file small. The wording and the
examples are this site's own.</p>
`

export const twosigmaSewerSplit: Problem = {
  slug: 'twosigma-sewer-split',
  title: 'Sewer Drainage Split',
  difficulty: 'Medium',
  budgetMinutes: 30,
  companies: ['twosigma'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Trees', 'Subtree sums', 'Arrays'],
  oopFocus: [
    'Turn "cut one edge" into "pick one subtree"',
    'Total every subtree in one pass instead of once per cut',
    'Use the order of a parent array to skip recursion',
  ],
  summary:
    'A tree given as a parent array carries water to its root. Cut one pipe so the two parts carry loads as close as possible: one pass of subtree sums, then one comparison per node.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [],
  hints: [
    'Cutting the pipe above node v always leaves the same two parts: v with everything that drains through it, and all the other nodes.',
    'If the part below v carries s and the whole system carries total, the other part carries total - s. The difference is |total - 2s|.',
    'So you need the load below every node. Adding it up from scratch per node is O(n) each. Can a node hand its finished load to its parent instead?',
    'Every parent has a smaller index than its children. Walk i from n - 1 down to 1 and do load[parent[i]] += load[i]. When you reach a node, all of its children have already reported.',
    'The root is not a candidate: there is no pipe above it. Take the minimum of |total - 2 * load[v]| over v from 1 to n - 1.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>What does a cut produce?</strong> Two connected parts. One is a node together with everything upstream of it. The other is the rest, which still holds the root.</li>
  <li><strong>Can the root be cut off?</strong> No. There are n - 1 pipes, one above each node except the root, so there are n - 1 candidate cuts.</li>
  <li><strong>How is the tree given?</strong> As a parent array with <code>parent[i] &lt; i</code>. That ordering is worth noticing early, because it removes the need for recursion.</li>
  <li><strong>How big do the sums get?</strong> At most 10<sup>5</sup> nodes times 10<sup>4</sup>, so 10<sup>9</sup>. That fits a signed 32-bit integer, but only just. Use a 64-bit type in Java or C++.</li>
</ul>

<h3>One cut is one subtree</h3>
<p>Call <code>load[v]</code> the sum of <code>inflow</code> over node
<code>v</code> and everything that drains through it. Cutting the pipe above
<code>v</code> leaves parts with loads <code>load[v]</code> and
<code>total - load[v]</code>, where <code>total = load[0]</code>. So the
answer is the smallest <code>|total - 2 * load[v]|</code> over the
non-root nodes.</p>

<h3>All the loads in one pass</h3>
<pre><code>def drainagePartition(self, parent, inflow):
    load = list(inflow)
    for node in range(len(parent) - 1, 0, -1):
        load[parent[node]] += load[node]
    total = load[0]
    return min(abs(total - 2 * load[v]) for v in range(1, len(parent)))</code></pre>
<p>The backwards loop works because a child always has a larger index than
its parent. By the time the loop reaches a node, every child has already
added its finished load to it, so the node's own load is final when it is
passed up.</p>
<p>Without that ordering you would build child lists and run a depth-first
search that returns each subtree's sum. The reported limit of 500 pipes of
depth is there so a recursive search does not overflow the stack. In Python
the default recursion limit is 1,000 frames, so it fits, but say the number
out loud in the interview.</p>

<h3>Complexity</h3>
<ul>
  <li>Time: O(n). One pass to total the loads and one to compare the cuts.</li>
  <li>Space: O(n) for the loads.</li>
  <li>Summing one side again for every cut: O(n<sup>2</sup>), about 10<sup>10</sup> steps at the reported limit.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Including the root as a cut. It gives a difference of <code>total</code>, which is never the minimum, but with two nodes an off-by-one here still changes the answer.</li>
  <li>Comparing <code>load[v]</code> with <code>total / 2</code> in integer division. Compare <code>total - 2 * load[v]</code> instead and nothing is rounded.</li>
  <li>Reading the pipes as undirected and trying both sides of each edge. The side without the root is always a subtree, so one number per node is enough.</li>
  <li>Recursing on a long chain in Python without knowing the depth limit.</li>
</ul>

<h3>Follow-ups the interviewer may reach for</h3>
<ul>
  <li><strong>Which pipe?</strong> Keep the node that gave the minimum and return the pair (node, parent[node]).</li>
  <li><strong>The parent array is in no particular order.</strong> Build child lists and use an explicit stack, or sort the nodes by depth and walk them deepest first.</li>
  <li><strong>Cut two pipes into three parts.</strong> The two cut nodes are either nested or separate, and the three loads differ between the two cases. An Euler tour tells you which case a pair is in. LeetCode 2322 is this with XOR.</li>
  <li><strong>The inflow at one node changes.</strong> Only the loads on the path to the root change, which is at most 500 nodes here.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () => import('./twosigma-sewer-split.tests.json').then((module) => module.default as TestCase[]),
}
