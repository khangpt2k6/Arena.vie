import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './rippling-tree-diameter.leetcode.json'
import referenceJavaScript from './rippling-tree-diameter.reference.js?raw'
import referencePython from './rippling-tree-diameter.reference.py?raw'
import starterJavaScript from './rippling-tree-diameter.starter.js?raw'
import starterPython from './rippling-tree-diameter.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>A server network is a tree of <code>gNodes</code> servers numbered
<code>1</code> to <code>gNodes</code>, joined by <code>gNodes - 1</code>
cables. Cable <code>i</code> connects servers <code>gFrom[i]</code> and
<code>gTo[i]</code>, in both directions, and sending data across one cable
takes 1 unit of time.</p>
<p>Data between two servers travels along the only path of cables between
them. Return the maximum time it takes to transfer data between any two
servers in the network, which is the number of cables on the longest
path.</p>
<p>Write <code>longestPath(gNodes, gFrom, gTo)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= gNodes &lt;= 10<sup>5</sup></code></li>
  <li><code>gFrom.length == gTo.length == gNodes - 1</code></li>
  <li><code>1 &lt;= gFrom[i], gTo[i] &lt;= gNodes</code> and <code>gFrom[i] != gTo[i]</code></li>
  <li>The cables connect every server and form no cycle.</li>
</ul>
<p><strong>Follow-up:</strong> a breadth first search from every server is
O(n<sup>2</sup>), and a hidden case is a chain of 8,000 servers with shuffled
labels, deeper than Python's recursion limit. Can you do it in O(n) without
recursion?</p>
`

const source = `
<p>A Rippling SDE-1 online assessment on HackerRank: 60 minutes, two
questions, proctored with screen sharing and webcam. A January 2025
candidate posted it twice on LeetCode Discuss
(<a href="https://leetcode.com/discuss/post/6375233/" target="_blank" rel="noreferrer">6375233</a>
and <a href="https://leetcode.com/discuss/post/6563764/" target="_blank" rel="noreferrer">6563764</a>)
with the wording used here: a tree of <code>g_nodes</code> servers, edges in
<code>g_from</code> and <code>g_to</code>, one unit per edge, find the
maximum transfer time between any two servers. An on-campus SDE-1 candidate
in December 2024
(<a href="https://leetcode.com/discuss/post/6389562/" target="_blank" rel="noreferrer">6389562</a>,
offer) listed "Longest Path between any two node in a undirected graph" as
the first OA question.</p>
<p>The example with three servers and sample 0 are the reported ones. The
second reported sample is left out: it declares 7 servers and 6 edges but
lists only five, (4,2), (4,7), (2,5), (1,6) and (2,3), which leaves 1 and 6
cut off from the rest, and its stated answer 4 does not match the longest
path in either piece (3, along 7-4-2-5). Any missing edge joining 1 or 6 to
4 or 2 would give 4, so one line was probably lost in the post, but which one
is unknown. The constraints are not in any report; 10<sup>5</sup> is the
usual HackerRank bound and is this version's choice.</p>
<p>Reported for SDE-1 (new grad) assessments, not for interns.</p>
<p>Meta asks for a tree diameter as well: the
<a href="https://www.1point3acres.com/interview/problems/company/meta" target="_blank" rel="noreferrer">1point3acres Meta question bank</a>
lists it with 2 reports from April 2026, phone screen and onsite. Meta's
usual version is LeetCode 543 on a binary tree; the quantity is the same,
the longest path between two nodes, counted in edges.</p>
`

export const ripplingTreeDiameter: Problem = {
  slug: 'rippling-tree-diameter',
  title: 'Longest Path in a Network',
  difficulty: 'Medium',
  budgetMinutes: 30,
  companies: ['rippling', 'meta'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Tree', 'BFS', 'Graphs'],
  oopFocus: [
    'Turn an edge list into an adjacency list once, both directions',
    'Walk the tree breadth first with a list you append to, not recursion',
    'Know why the farthest server from anywhere is an end of a longest path',
  ],
  summary:
    "Rippling's SDE-1 assessment question: the longest path between two servers in a tree given as edge arrays, which is the tree's diameter, found with two breadth first walks.",
  source,
  description,
  functional: true,
  leetcode,
  levels: [],
  hints: [
    'Build an adjacency list from gFrom and gTo, adding every cable in both directions.',
    'The distance from one server to all others is one breadth first walk, O(n). Doing it from every server is O(n^2), too slow for a long chain.',
    'Walk from server 1 and take the farthest server you reach. Call it u. It is always one end of some longest path.',
    'Walk again from u. The largest distance in that second walk is the answer.',
    'Keep the walk iterative: a list or queue you append to. A recursive DFS on a chain of 8,000 servers overflows Python\'s stack.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Is it a tree?</strong> Yes: <code>gNodes - 1</code> cables, all connected. One report calls it an undirected graph. On a graph with cycles the longest simple path is NP-hard, so if the interviewer really means a general graph, say so and ask.</li>
  <li><strong>Edges or servers?</strong> The answer counts cables. Two servers joined by one cable give 1, and one server alone gives 0.</li>
  <li><strong>Are the cables directed?</strong> No. <code>gFrom</code> and <code>gTo</code> are just the two ends.</li>
  <li><strong>How big?</strong> Up to 10<sup>5</sup> servers, and a chain is a valid tree, so recursion depth can reach n.</li>
</ul>

<h3>Two breadth first walks</h3>
<pre><code>def farthest(start, neighbors):
    distance = [-1] * len(neighbors)
    distance[start] = 0
    order = [start]
    for server in order:          # order grows while we walk it
        for nxt in neighbors[server]:
            if distance[nxt] &lt; 0:
                distance[nxt] = distance[server] + 1
                order.append(nxt)
    return order[-1], distance[order[-1]]

def longestPath(self, gNodes, gFrom, gTo):
    neighbors = [[] for _ in range(gNodes + 1)]
    for a, b in zip(gFrom, gTo):
        neighbors[a].append(b)
        neighbors[b].append(a)
    end, _ = farthest(1, neighbors)
    _, length = farthest(end, neighbors)
    return length</code></pre>
<ul>
  <li>A breadth first walk reaches servers in order of distance, so the last server it appends is a farthest one. No max over the array is needed.</li>
  <li>Iterating over a list that grows is a queue without <code>popleft</code>. <code>deque</code> works the same.</li>
  <li>In JavaScript, use an index into an array instead of <code>shift()</code>, which is O(n) per call and turns the walk quadratic.</li>
</ul>

<h3>Why the second walk gives the answer</h3>
<p>Let <code>u</code> be the server farthest from the start <code>s</code>.
Take a longest path <code>a-b</code> of length <code>D</code>, and let
<code>x</code> be its server nearest to <code>s</code>. Since <code>u</code>
is farthest from <code>s</code>, it is at least as far as <code>a</code> and
as <code>b</code>.</p>
<ul>
  <li>If the path from <code>s</code> to <code>u</code> turns off before
  <code>x</code>, at <code>y</code>, then <code>d(y, u) &gt;= d(y, b)</code>,
  or <code>b</code> would be farther than <code>u</code>. So
  <code>d(u, a) = d(u, y) + d(y, x) + d(x, a) &gt;= d(x, b) + d(x, a) = D</code>.</li>
  <li>If it goes through <code>x</code>, it leaves <code>a-b</code> at some
  <code>z</code>, say on the <code>b</code> side. The same argument gives
  <code>d(z, u) &gt;= d(z, b)</code>, so
  <code>d(u, a) = d(u, z) + d(z, a) &gt;= D</code>.</li>
</ul>
<p>Either way a longest path ends at <code>u</code>, and the farthest server
from <code>u</code> is its other end. This holds for any start and any choice
among equally far servers, so ties never change the answer.</p>

<h3>The tree DP alternative</h3>
<p>Root the tree anywhere. For each server, keep the two longest downward
paths through different children. The longest path that turns at that server
is their sum, and the answer is the largest such sum. Process servers in
reverse breadth first order so every child is done before its parent:</p>
<pre><code>height = [0] * (gNodes + 1)
best = 0
for server in reversed(order):        # children before parents
    top1 = top2 = 0
    for child in children[server]:
        h = height[child] + 1
        if h &gt; top1:
            top1, top2 = h, top1
        elif h &gt; top2:
            top2 = h
    height[server] = top1
    best = max(best, top1 + top2)</code></pre>
<p>One walk instead of two, and it is the version that survives weighted
edges with negative weights, where the two walk argument fails.</p>

<h3>Complexity</h3>
<p>O(n) time and O(n) space for the adjacency list and the distances, for
either method.</p>

<h3>Common traps</h3>
<ul>
  <li>Answering with the depth from server 1. Sample 3 has its longest path away from server 1.</li>
  <li>Counting servers instead of cables, which is off by one.</li>
  <li>Adding each cable in one direction only. Then a walk from server 1 cannot go back up a cable listed as <code>(child, 1)</code>.</li>
  <li>A recursive DFS without raising the recursion limit. A chain of 8,000 servers crashes it in Python, and 10<sup>5</sup> can crash it in other languages too.</li>
  <li>Running a walk from every server. It is correct and it is O(n<sup>2</sup>).</li>
</ul>

<h3>Follow-ups</h3>
<ul>
  <li><strong>Weighted cables.</strong> Carry the weight in the adjacency list and add it instead of 1. Any traversal works, since a tree has one path between two servers. With nonnegative weights the two walk trick still holds.</li>
  <li><strong>Return the path.</strong> Record each server's parent in the second walk and step back from the far end.</li>
  <li><strong>A forest.</strong> If the cables do not connect everything, run the two walks in each piece and take the largest. That is how the broken second sample in the report would have to be read.</li>
  <li><strong>The best server to host a coordinator.</strong> The server that minimizes the longest transfer to anyone is the middle of the longest path, found by walking half its length back from one end.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./rippling-tree-diameter.tests.json').then((module) => module.default as TestCase[]),
}
