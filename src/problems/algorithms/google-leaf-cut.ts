import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './google-leaf-cut.leetcode.json'
import referenceJavaScript from './google-leaf-cut.reference.js?raw'
import referencePython from './google-leaf-cut.reference.py?raw'
import starterJavaScript from './google-leaf-cut.starter.js?raw'
import starterPython from './google-leaf-cut.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>A tree has a weight on every edge. Removing an edge costs its weight.
Remove a set of edges so that no leaf can still reach the root, and pay as
little as possible. Each level adds one method to <code>class Solution</code>
in Python, or one function in JavaScript.</p>
<p>Level 1 is the question as reported, on a binary tree. Level 2 is the
reported follow-up, any number of children, on a tree deep enough that a
recursive walk falls over. Level 3 asks to cut off a chosen set of nodes
instead of the leaves.</p>
`

const source = `
<p>Two LeetCode Discuss posts from August 2026 describe the same Google SWE
intern round 1 question:
<a href="https://leetcode.com/discuss/post/8439839/google-swe-intern-interview-experience-r-vi40/" target="_blank" rel="noreferrer">8439839</a>
(4 August 2026) and
<a href="https://leetcode.com/discuss/post/8446420/google-swe-internstipend-15lakhm-intervi-1f3c/" target="_blank" rel="noreferrer">8446420</a>
(7 August 2026, stipend in rupees, so India). In short: a binary tree with
a positive weight on every edge, and the task is to delete edges, paying
their weights, until no leaf is still joined to the root, as cheaply as
possible. The follow-up asked for the same thing on a tree with any number
of children. The first post says the round ran about an hour, one problem
plus that follow-up, and ended with a few questions about how the candidate
uses AI tools. The candidate answered with a postorder pass and got to the
general tree version after a couple of hints.</p>
<p>The
<a href="https://www.1point3acres.com/interview/problems/company/google" target="_blank" rel="noreferrer">1point3acres Google question bank</a>
also lists a binary tree root-to-leaf minimum cut question, a phone screen,
one report, dated 9 September 2026, with the text locked.</p>
<p>The reports give no input format. In the real round expect a tree node
class with the weight on each child link. This judge has no tree type, so
the tree comes as edge triples, and that is this version's choice. The deep
chain at level 2 and all of level 3 (marked nodes instead of leaves) are not
from a report.</p>
`

export const googleLeafCut: Problem = {
  slug: 'google-leaf-cut',
  title: 'Cut the Leaves Off the Root',
  difficulty: 'Medium',
  budgetMinutes: 40,
  companies: ['google'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Trees', 'Dynamic programming', 'Depth-first search'],
  oopFocus: [
    'Ask what a subtree costs on its own, then let the parent choose between that and the edge above it',
    'Treat a leaf as impossible to fix from below, so the only fix is the edge above it',
    'Replace recursion with an explicit stack and a reverse preorder when the tree can be thousands deep',
  ],
  summary:
    'Cut every leaf of a weighted tree off the root at the lowest total edge weight: on a binary tree, on any tree with no recursion, then for a chosen set of nodes.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'Binary tree',
      goal: 'Cut above a subtree or inside it, whichever is cheaper',
      description: 'The reported question: a weighted binary tree, every leaf cut off the root.',
      statement: `
<p>A binary tree has <code>n</code> nodes numbered <code>0</code> to
<code>n - 1</code>, and node <code>0</code> is the root. Each entry of
<code>edges</code> is <code>[parent, child, weight]</code>: <code>child</code>
hangs under <code>parent</code>, and removing that edge costs
<code>weight</code>.</p>
<p>A leaf is a node other than the root with no children. Remove edges so
that no leaf is connected to the root any more, and return the smallest total
cost that does it.</p>
<ul>
  <li>Every node has at most two children.</li>
  <li>Edges may be listed in any order.</li>
  <li>Removing an edge cuts off everything below it, so one edge high up can
  replace several lower down.</li>
</ul>
<p>Write <code>minCut(n, edges)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>2 &lt;= n &lt;= 1000</code> and <code>edges.length == n - 1</code></li>
  <li>The edges form one tree rooted at <code>0</code>, with at most two children per node.</li>
  <li><code>1 &lt;= weight &lt;= 10<sup>4</sup></code></li>
</ul>
<p><strong>Follow-up:</strong> trying every subset of edges is
O(2<sup>n</sup>). Can you do it in one pass over the tree?</p>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'Any tree, any depth',
      goal: 'Any number of children, and no recursion',
      description: 'The reported follow-up: an N-ary tree, given as undirected edges.',
      statement: `
<p>The same question on a general tree. There are <code>n</code> nodes
numbered <code>0</code> to <code>n - 1</code> and the root is
<code>root</code>, which need not be <code>0</code>. Each entry of
<code>edges</code> is <code>[u, v, weight]</code>, an undirected edge: which
end is the parent depends on where the root is.</p>
<ul>
  <li>A node may have any number of children.</li>
  <li>A leaf is a node other than the root with exactly one neighbour. The
  root is never a leaf, even when it has only one neighbour.</li>
  <li>A tree of one node has no leaves, so the answer is 0.</li>
</ul>
<p>Return the smallest total weight of edges to remove so that no leaf is
connected to the root.</p>
<p>Write <code>minCutTree(n, edges, root)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= n &lt;= 10<sup>5</sup></code> and <code>edges.length == n - 1</code></li>
  <li>The edges form one tree. <code>0 &lt;= root &lt; n</code></li>
  <li><code>1 &lt;= weight &lt;= 10<sup>4</sup></code></li>
</ul>
<p><strong>Follow-up:</strong> a hidden case is a chain of 4,000 nodes.
Python here stops recursing at about 3,000 frames, and deep recursion is not
safe in JavaScript either. Can you do it in O(n) with no recursion?</p>
`,
    },
    {
      level: 3,
      minutes: 10,
      title: 'Marked nodes',
      goal: 'Cut off a chosen set of nodes instead of the leaves',
      description: 'Only the marked nodes have to be cut off, and they need not be leaves.',
      statement: `
<p>Same tree format as level 2. This time the nodes that must lose their
connection to the root are the ones listed in <code>marked</code>, not the
leaves. A marked node can be anywhere below the root, leaf or not. Nodes that
are not marked may stay connected or not, it does not matter.</p>
<p>Return the smallest total weight of edges to remove so that no marked
node is connected to the root. If nothing is marked, the answer is 0.</p>
<p>Write <code>minCutMarked(n, edges, root, marked)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>Same as level 2.</li>
  <li><code>marked</code> holds distinct nodes, never <code>root</code>, possibly none.</li>
</ul>
`,
    },
  ],
  hints: [
    'Think about one subtree at a time. Hanging below its parent by an edge of weight w, a subtree can be dealt with in two ways: remove that edge, or cut off every leaf inside it. Pay the smaller.',
    'Let inside(v) be the cost of cutting every leaf below v off v. Then inside(v) is the sum over children c of min(weight(v, c), inside(c)).',
    'A leaf has nothing below it, so it cannot be cut off from inside. Give it inside = infinity, which forces the edge above it.',
    'Level 2: orient the tree from the root with an explicit stack and record the order nodes come off it. Every child appears after its parent, so walking that order backwards finishes each subtree before its parent needs the total.',
    'Level 3 changes one line: a marked node gets inside = infinity, whatever is below it, and an unmarked leaf gets 0.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Is the root a leaf?</strong> No. A one-node tree needs no cut.</li>
  <li><strong>Can a weight be zero or negative?</strong> The report says positive. With zero weights nothing changes; with negative weights you would want to remove extra edges, and the problem is a different one.</li>
  <li><strong>How is the tree given?</strong> In the real round, probably a node class with a weight on each child link. Ask, and ask whether a node can have a weight on itself instead of on the edge.</li>
  <li><strong>How deep can it be?</strong> That decides whether recursion is safe.</li>
</ul>

<h3>Level 1: one postorder pass</h3>
<p>Look at a child <code>c</code> of <code>v</code>, joined by an edge of
weight <code>w</code>. Every leaf under <code>c</code> reaches the root
through that edge, so there are only two ways to deal with them: remove the
edge for <code>w</code>, or cut all of them off inside <code>c</code>'s
subtree. Different children do not interact, so the costs add up.</p>
<pre><code>def minCut(self, n, edges):
    children = [[] for _ in range(n)]
    for parent, child, weight in edges:
        children[parent].append((child, weight))

    def inside(node):
        if not children[node]:          # a leaf: only the edge above helps
            return float('inf')
        return sum(min(w, inside(c)) for c, w in children[node])

    return inside(0)</code></pre>
<p>Each node is visited once: O(n) time, O(n) space for the lists and
O(depth) for the recursion.</p>
<p>A greedy that cuts the cheapest edge on each root-to-leaf path is wrong.
In sample 1 it cuts 1-3 for 1 on the path to leaf 3, then 0-1 for 3 on the
path to leaf 4, and pays 4 where 0-1 alone, for 3, covers both.</p>

<h3>Level 2: any number of children, no recursion</h3>
<p>The recurrence never assumed two children, so the N-ary follow-up costs
nothing if level 1 loops over a list of children. What does change is the
input: undirected edges and a root somewhere in the middle, so you have to
orient the tree first. And a chain of 4,000 nodes breaks a recursive walk.</p>
<pre><code>adjacent = [[] for _ in range(n)]
for u, v, w in edges:
    adjacent[u].append((v, w)); adjacent[v].append((u, w))
parent, up, seen = [-1] * n, [0] * n, [False] * n
seen[root], order, stack = True, [], [root]
while stack:
    node = stack.pop(); order.append(node)
    for nxt, w in adjacent[node]:
        if not seen[nxt]:
            seen[nxt] = True; parent[nxt] = node; up[nxt] = w
            stack.append(nxt)

kids = [0] * n
for node in order[1:]:
    kids[parent[node]] += 1
inside = [0] * n
for node in reversed(order[1:]):         # children before parents
    below = float('inf') if kids[node] == 0 else inside[node]
    inside[parent[node]] += min(up[node], below)
return inside[root]</code></pre>
<p>A node is pushed after its parent is popped, so it lands after its parent
in <code>order</code>. Reversed, every child comes before its parent: a
postorder without recursion. O(n) time and space.</p>

<h3>Level 3: marked nodes</h3>
<p>The only thing that made a leaf special was that it had to be cut off and
could not be fixed from below. A marked node has the same property, whatever
hangs under it, so it gets infinity. An unmarked leaf needs nothing and gets
0, which the sum over no children already gives.</p>
<pre><code>below = float('inf') if marked[node] else inside[node]</code></pre>
<p>This is the classic "minimum cut between the root and a set of nodes in a
tree" and runs in the same O(n).</p>

<h3>Complexity</h3>
<ul>
  <li>All levels: O(n) time and O(n) space.</li>
  <li>Level 1 recursion uses O(depth) stack, which is why level 2 drops it.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Treating a leaf as cost 0. Then <code>min(w, 0)</code> is always 0 and every answer is 0.</li>
  <li>Greedy cheapest edge per path, which double pays when one higher edge covers several leaves.</li>
  <li>Level 2: counting the root as a leaf because it has one neighbour.</li>
  <li>Level 2: recursion on a 4,000 node chain. In Python <code>sys.setrecursionlimit</code> only moves the crash; the interpreter stack can still overflow.</li>
  <li>Level 3: stopping at marked leaves only, or still forcing a cut for unmarked leaves.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Which edges?</strong> Keep a flag per node saying whether it chose its own edge, then walk down from the root: stop at an edge you cut, otherwise recurse into the children.</li>
  <li><strong>Weights on nodes instead of edges</strong> (delete a node for its cost): the same recurrence with the node's own weight in place of the edge above it.</li>
  <li><strong>At most k cuts</strong>: now a knapsack on the tree, O(n k<sup>2</sup>) by merging children's tables.</li>
  <li><strong>A general graph</strong>: this becomes min cut from the root to a super sink joined to every leaf, solved with max flow. Saying that out loud shows why the tree case is easy: one path per leaf.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () => import('./google-leaf-cut.tests.json').then((module) => module.default as TestCase[]),
}
