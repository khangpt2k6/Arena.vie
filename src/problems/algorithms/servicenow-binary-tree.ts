import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './servicenow-binary-tree.leetcode.json'
import referenceJavaScript from './servicenow-binary-tree.reference.js?raw'
import referencePython from './servicenow-binary-tree.reference.py?raw'
import starterJavaScript from './servicenow-binary-tree.starter.js?raw'
import starterPython from './servicenow-binary-tree.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>You are given a binary tree, and each level asks a different question
about it.</p>
<p>Each method receives the tree in LeetCode's level order form, with
<code>null</code> for a missing child: <code>[5,3,8,null,4]</code>. The
starter has a <code>TreeNode</code> class and a <code>build_tree</code>
(<code>buildTree</code> in JavaScript) helper that turns the list into
nodes.</p>
<p>Implement the following methods in the provided <code>Solution</code>
class (top-level functions in JavaScript). Each level adds one method.</p>
`

const source = `
<p>Level 1 comes from PracHub's
<a href="https://prachub.com/interview-guide/servicenow-software-engineer-interview-questions-guide-2026" target="_blank" rel="noreferrer">ServiceNow Software Engineer interview guide</a>
(updated 2 October 2026). The guide lists Path Sum III, LeetCode 437, among
the prompts candidates report, and files it under the Online Assessment:
given a binary tree and a target sum, count the paths that add up to the
target. It gives no level, location or date beyond that update. The limits
here are LeetCode's.</p>
<p>Level 2 is LeetCode 2385, Amount of Time for Binary Tree to Be Infected.
PracHub's
<a href="https://prachub.com/interview-questions/measure-infection-time-from-one-valued-binary-tree-node" target="_blank" rel="noreferrer">page for it</a>
is an Amazon report from 18 May 2026, and PracHub only lists ServiceNow under
"also asked at". The round is listed as "Other", with no level. The limits
are the page's. The hidden cases here stop at 10,000 nodes and 1,000 rows so
the test file stays small.</p>
<p>Putting the two in one problem, and the samples, are this site's
choices.</p>
`

export const servicenowBinaryTree: Problem = {
  slug: 'servicenow-binary-tree',
  title: 'Path Sum III, Then Infection Time',
  difficulty: 'Medium',
  budgetMinutes: 40,
  companies: ['servicenow'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Trees', 'Prefix sums', 'Hash map', 'Depth-first search', 'Breadth-first search'],
  oopFocus: [
    'Carry one running value down the tree and take it back out on the way up',
    'Turn "a path that sums to the target" into "two running sums that differ by the target" and count them in a hash map',
    'Give every node its parent as a neighbour, and the tree becomes a graph to search breadth first',
  ],
  summary:
    'LeetCode 437 then 2385 on a tree given as a level order list: count the downward paths that add up to a target, then the minutes until an infection that starts at one node reaches every node.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 20,
      title: 'Path Sum III',
      goal: 'Running sums from the root, counted in a hash map',
      description: 'LeetCode 437: count the downward paths that add up to a target.',
      statement: `
<p>Implement <code>pathSum(root, targetSum)</code>. Return the number of
paths whose node values add up to <code>targetSum</code>.</p>
<ul>
  <li>A path is a run of one or more nodes that goes <strong>downward</strong>: from a node to one of its children, then to one of that child's children, and so on.</li>
  <li>A path can start at any node, not only the root, and stop at any node, not only a leaf.</li>
  <li>An empty tree has no paths, so return <code>0</code>.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The tree has 0 to 1,000 nodes.</li>
  <li><code>-10<sup>9</sup> &lt;= Node.val &lt;= 10<sup>9</sup></code></li>
  <li><code>-1000 &lt;= targetSum &lt;= 1000</code></li>
</ul>
<p><strong>Follow-up:</strong> trying every start node and walking down from
it costs O(n &times; h) for a tree of height h, which is O(n<sup>2</sup>) on
a chain. Can you count the paths in O(n) time?</p>
`,
    },
    {
      level: 2,
      minutes: 20,
      title: 'Infection time',
      goal: 'Add parent links, then spread breadth first',
      description: 'LeetCode 2385: the minutes until an infection reaches every node.',
      statement: `
<p>Every node now holds a different value. At minute 0, the node whose value
is <code>start</code> becomes infected. Each minute after that, every
infected node infects its neighbours that are not infected yet: its children
and its parent.</p>
<p>Implement <code>amountOfTime(root, start)</code>. Return the number of
minutes until every node is infected.</p>
<ul>
  <li>The infection moves up toward the root as well as down.</li>
  <li>All the neighbours of an infected node catch it in the same minute.</li>
  <li>A tree with one node is fully infected at minute 0.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The tree has 1 to 10<sup>5</sup> nodes.</li>
  <li>Every value is a different integer from 1 to 10<sup>5</sup>.</li>
  <li>A node with value <code>start</code> exists.</li>
</ul>
<p><strong>Follow-up:</strong> copying the tree into a graph with parent links
is the easy route. Can you find the answer in one walk over the tree, without
building that graph?</p>
`,
    },
  ],
  hints: [
    'Level 1: the simple version tries every node as a start and walks down from it, adding values as it goes. That is O(n * h), fine for 1,000 nodes and a good first answer to say out loud.',
    'For O(n), walk down from the root carrying the running sum, the total from the root to the current node. Any downward path that ends at the current node is the difference of two running sums on that line.',
    'So the paths that end here and hit the target start right below a node whose running sum is running - targetSum. Count running sums in a hash map, and seed it with 0 once for paths that start at the root.',
    'Take a node\'s running sum back out of the map when you leave its subtree. Otherwise a node in another branch would pair with it, and that path would not go straight down.',
    'Level 2: the infection also moves up, but a node does not know its parent. Record every edge both ways in one walk, then run a breadth first search from start. The minute of the last node reached is the answer.',
    'One walk, no graph: for each node, return the height of its subtree and, if start is inside it, how far down start is. Where the path from start turns upward, the farthest node on the other side is that distance plus the other branch\'s height plus one.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Must a path start at the root or end at a leaf?</strong> No. Any downward run of one or more nodes counts.</li>
  <li><strong>Can values be negative?</strong> Yes. So a walk cannot stop once its sum passes the target, and the same node can end several matching paths.</li>
  <li><strong>Can the sums overflow?</strong> 1,000 values of up to 10<sup>9</sup> reach 10<sup>12</sup>, past 32 bits. Use a 64-bit type in Java or C++. Python and JavaScript are fine here.</li>
  <li><strong>Level 2: is start a value or a node?</strong> A value, and values are unique, so it names one node.</li>
  <li><strong>How deep can the tree be?</strong> Level 1 allows a 1,000 node chain, right at CPython's default limit of 1,000 frames. This site allows 3,000, so recursion passes here, but mention the limit. Level 2's limits allow a chain of 10<sup>5</sup> nodes, where only an explicit stack is safe. The tests here stay within 1,000 rows.</li>
</ul>

<h3>Level 1: running sums and a counter</h3>
<pre><code>def pathSum(self, root, targetSum):
    above = Counter({0: 1})          # running sums on the way down
    def walk(node, running):
        if node is None:
            return 0
        running += node.val
        found = above[running - targetSum]
        above[running] += 1
        found += walk(node.left, running) + walk(node.right, running)
        above[running] -= 1          # leaving: other branches must not see it
        return found
    return walk(build_tree(root), 0)</code></pre>
<p>Call the running sum of a node the total of the values from the root down
to it. A downward path from node <code>u</code> to node <code>v</code> sums
to the running sum of <code>v</code> minus the running sum of
<code>u</code>'s parent. So the paths that end at <code>v</code> and hit the
target are the nodes above <code>v</code> whose running sum is
<code>running - targetSum</code>, plus one more when the whole line from the
root works, which is what the seeded 0 stands for. The counter only ever
holds the line from the root to the current node: a sum goes in on the way
down and comes out on the way back up.</p>
<p>The O(n &times; h) version is a fine first answer: for every node, walk
down from it with the target minus each value. It is O(n<sup>2</sup>) on a
chain, which is 500,000 steps at 1,000 nodes, so it passes here. The counter
is the answer the follow-up wants. The reference uses an explicit stack with
a marker that takes the sum back out, so it never recurses.</p>

<h3>Level 2: add parent links, then spread</h3>
<pre><code>def amountOfTime(self, root, start):
    graph = defaultdict(list)
    stack = [build_tree(root)]
    while stack:
        node = stack.pop()
        for child in (node.left, node.right):
            if child:
                graph[node.val].append(child.val)
                graph[child.val].append(node.val)
                stack.append(child)
    minute = {start: 0}
    queue = deque([start])
    while queue:
        value = queue.popleft()
        for other in graph[value]:
            if other not in minute:
                minute[other] = minute[value] + 1
                queue.append(other)
    return max(minute.values())</code></pre>
<p>The infection ignores the direction of the edges, so treat the tree as an
undirected graph. Each minute is one ring of a breadth first search from
<code>start</code>, and the answer is the distance to the farthest node. A
parent map, <code>{child: parent}</code>, works as well as the adjacency
list.</p>
<p>The one walk version answers the follow-up. Each call returns the height
of its subtree, or, when <code>start</code> is inside it, the distance from
the node down to <code>start</code> (as a negative number, say, to tell the
two apart). At a node whose subtree holds <code>start</code> on one side, the
farthest node through it is that distance plus one plus the other side's
height. The answer is the largest of those values and the height below
<code>start</code>.</p>

<h3>Complexity</h3>
<ul>
  <li>Level 1: O(n) time. O(n) space for the counter and the stack.</li>
  <li>Level 1, every start node: O(n &times; h) time, O(h) space.</li>
  <li>Level 2: O(n) time and space, for the graph and the queue.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Level 1: stopping a walk once the sum passes the target. Values can be negative.</li>
  <li>Level 1: forgetting the seeded 0, which misses every path that starts at the root.</li>
  <li>Level 1: never taking a sum back out, which pairs nodes from different branches.</li>
  <li>Level 1: adding the node's own sum before the lookup. With a target of 0 that counts an empty path at every node.</li>
  <li>Level 2: searching only below <code>start</code>, which misses everything above it.</li>
  <li>Level 2: returning the height of the tree or the depth of <code>start</code>. The answer depends on where <code>start</code> sits.</li>
  <li>Level 2: counting nodes instead of minutes. A one node tree is 0.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Subarray Sum Equals K</strong> (LeetCode 560): the array version of the level 1 trick, without the take back step.</li>
  <li><strong>Path Sum II</strong> (LeetCode 113): root to leaf only, and return the paths themselves.</li>
  <li><strong>Paths that bend</strong>: allow a path to go up and back down through one node, as in Binary Tree Maximum Path Sum (LeetCode 124). The running sum trick stops working there.</li>
  <li><strong>All Nodes Distance K</strong> (LeetCode 863): the level 2 parent links and search, stopped at ring k.</li>
  <li><strong>Several infected nodes at minute 0</strong>: put all of them in the queue first.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./servicenow-binary-tree.tests.json').then((module) => module.default as TestCase[]),
}
