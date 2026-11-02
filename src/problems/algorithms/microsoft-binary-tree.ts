import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './microsoft-binary-tree.leetcode.json'
import referenceJavaScript from './microsoft-binary-tree.reference.js?raw'
import referencePython from './microsoft-binary-tree.reference.py?raw'
import starterJavaScript from './microsoft-binary-tree.starter.js?raw'
import starterPython from './microsoft-binary-tree.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>You are given a binary tree. Each level asks a different classic question
about it. The levels are LeetCode 543, 103, 117 and 98.</p>
<p>Each method receives the tree in LeetCode's level order form, with
<code>null</code> for a missing child: <code>[5,3,8,null,4]</code>. The
starter has a <code>TreeNode</code> class and a <code>build_tree</code>
(<code>buildTree</code> in JavaScript) helper that turns the list into
nodes. Its <code>next_rows</code> (<code>nextRows</code>) helper is for
level 3; leave it alone until then.</p>
<p>Implement the following methods in the provided <code>Solution</code>
class (top-level functions in JavaScript). Each level adds one method.</p>
`

const glassdoor = (id: string, label: string) =>
  `<a href="https://www.glassdoor.com/Interview/Microsoft-Interview-E1651-RVW${id}.htm" target="_blank" rel="noreferrer">${label}</a>`

const source = `
<p>Trees are not the top Microsoft intern topic, but they come up in about 1
round in 8, so across two rounds the odds of meeting one are roughly 1 in 4.
These four are the tree questions named in Microsoft intern reports.</p>
<p>An Azure Cloud intern candidate from 2018, three of whose four
interviewers were on Azure Storage, reported Diameter of Binary Tree (LeetCode
543) and Populating Next Right Pointers II (LeetCode 117) with an O(1) space
follow-up. The next pointer question came back in a January 2026 full time
Microsoft post on
<a href="https://www.interviewdb.io/warren/company/microsoft" target="_blank" rel="noreferrer">InterviewDB</a>,
next to plain level order traversal.</p>
<p>A Redmond intern candidate got zigzag level order (LeetCode 103) with path
sum in a final in ${glassdoor('103202653', 'March 2026')}, and a Seattle
intern candidate got Validate Binary Search Tree (LeetCode 98) in
${glassdoor('101687045', 'December 2025')}.</p>
`

export const microsoftBinaryTree: Problem = {
  slug: 'microsoft-binary-tree',
  title: 'Diameter, Zigzag Rows and Next Pointers',
  difficulty: 'Medium',
  budgetMinutes: 45,
  companies: ['microsoft'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Trees', 'Depth-first search', 'Breadth-first search', 'Binary search tree'],
  oopFocus: [
    'Return one value up the recursion and keep the answer in a separate variable',
    'Walk the tree one row at a time and decide the direction per row, not per node',
    'Use the links you already made on one row to walk it while you link the row below',
    'Pass a range down the tree instead of comparing a node with its parent only',
  ],
  summary:
    'LeetCode 543, 103, 117 and 98 on a tree given as a level order list: the longest path in edges, rows in alternating direction, next pointers across each row in O(1) space, then whether it is a valid search tree.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 10,
      title: 'Diameter',
      goal: 'The longest path between any two nodes',
      description: 'LeetCode 543: the number of edges on the longest path.',
      statement: `
<p>Implement <code>diameterOfBinaryTree(root)</code>. Return the number of
edges on the longest path between any two nodes of the tree.</p>
<ul>
  <li>A path goes from node to node along parent and child edges and never visits a node twice. It may or may not pass through the root.</li>
  <li>For a tree with one node, or an empty tree, return <code>0</code>.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The tree has at most 5,000 nodes and at most 500 rows.</li>
  <li>Node values are integers from -1000 to 1000, and they can repeat.</li>
</ul>
`,
    },
    {
      level: 2,
      minutes: 10,
      title: 'Zigzag rows',
      goal: 'Rows in alternating direction',
      description: 'LeetCode 103: level order, every second row reversed.',
      statement: `
<p>Implement <code>zigzagLevelOrder(root)</code>. Return one list of values
per row, top row first.</p>
<ul>
  <li>The top row reads left to right, the next one right to left, and the direction keeps alternating.</li>
  <li>For an empty tree, return <code>[]</code>.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The tree has at most 5,000 nodes and at most 500 rows.</li>
  <li>Node values are integers from -1000 to 1000, and they can repeat.</li>
</ul>
`,
    },
    {
      level: 3,
      minutes: 15,
      title: 'Next pointers',
      goal: 'Link every row left to right',
      description: 'LeetCode 117: point each node at the next node in its row.',
      statement: `
<p>Every <code>TreeNode</code> also has a <code>next</code> field, which
starts as <code>None</code> (<code>null</code> in JavaScript).</p>
<p>Implement <code>connect(root)</code>. Set each node's <code>next</code>
to the node right of it in the same row, or leave it empty if the node is
the last in its row. The tree can have any shape: a row can have gaps, and
two neighbours in a row can have different parents.</p>
<ul>
  <li>Keep the <code>return next_rows(tree)</code> line from the starter (<code>nextRows</code> in JavaScript). It reads each row by following <code>next</code> from the row's leftmost node, so the output shows whether your links are right.</li>
  <li>For an empty tree the output is <code>[]</code>.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The tree has at most 5,000 nodes and at most 500 rows.</li>
  <li>Node values are integers from -1000 to 1000, and they can repeat.</li>
</ul>
<p><strong>Follow-up:</strong> can you do it with O(1) extra space, with no
queue? The recursion stack would not count, but you do not need one.</p>
`,
    },
    {
      level: 4,
      minutes: 10,
      title: 'Validate a search tree',
      goal: 'Every node inside the range its ancestors allow',
      description: 'LeetCode 98: is the tree a valid binary search tree?',
      statement: `
<p>Implement <code>isValidBST(root)</code>. Return whether the tree is a
binary search tree:</p>
<ul>
  <li>Every value in a node's left subtree is strictly less than the node's value.</li>
  <li>Every value in a node's right subtree is strictly greater than the node's value.</li>
  <li>An empty tree is valid.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The tree has at most 5,000 nodes and at most 500 rows.</li>
  <li>Node values are any 32-bit signed integers, -2<sup>31</sup> to 2<sup>31</sup> - 1, including both ends.</li>
</ul>
`,
    },
  ],
  hints: [
    'Level 1: write a helper that returns a node\'s height. While it is at a node, it also knows the longest path that turns there: left height plus right height (count edges, not nodes). Keep the best one in a variable outside the helper.',
    'Level 2: collect each row left to right with a queue, exactly like plain level order. Then reverse every second row before you add it. Reversing the row is simpler than changing which side you push first.',
    'Level 3: with a queue, link each node to the next one you pop in the same row. For O(1) space, walk a row you have already linked through its next pointers, and chain its children together behind a dummy node.',
    'Level 3: the dummy node\'s next, after the walk, is the leftmost node of the row below. That is where the next walk starts.',
    'Level 4: comparing a node only with its children is not enough. Pass down a (low, high) range: going left the high end becomes the node\'s value, going right the low end does.',
    'Level 4: use None or null for "no bound", not a sentinel like -2^31, because the smallest 32-bit value is a legal node value here.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Diameter in nodes or edges?</strong> Edges here, as on LeetCode. A single node is 0. Interviewers often mean nodes, so ask.</li>
  <li><strong>Which direction does the zigzag start?</strong> Left to right on the top row.</li>
  <li><strong>Is the tree perfect at level 3?</strong> No. That is LeetCode 116, where every parent has two children and the links are easier. This is 117, any shape.</li>
  <li><strong>Can a search tree have equal values?</strong> Not here: both sides are strict. Some interviewers allow equal values on one side, so ask.</li>
  <li><strong>How deep can the tree be?</strong> At most 500 rows here, so recursion is safe in Python. On a chain of 5,000 nodes it would pass the 1,000 frame limit. Saying so earns credit.</li>
</ul>

<h3>Level 1: height up, answer on the side</h3>
<pre><code>def diameterOfBinaryTree(self, root):
    best = 0

    def height(node):                 # in edges, -1 for no node
        nonlocal best
        if node is None:
            return -1
        left, right = height(node.left), height(node.right)
        best = max(best, left + right + 2)
        return max(left, right) + 1

    height(build_tree(root))
    return best</code></pre>
<p>The longest path turns at exactly one node, its highest one. At that node
it goes down the deepest left branch and the deepest right branch. So every
node offers one candidate, and the helper sees all of them while it computes
heights. O(n) time, O(h) stack.</p>
<p>The trap is returning the root's left height plus right height. That
misses a path that turns lower down, like <code>[9,4,null,2,7,1,null,null,8,0]</code>,
where the path turns at 4. Calling a height function from every node also
works, but it is O(n<sup>2</sup>) on a chain.</p>

<h3>Level 2: plain level order, then reverse every second row</h3>
<pre><code>def zigzagLevelOrder(self, root):
    tree = build_tree(root)
    rows, row = [], [tree] if tree else []
    while row:
        values = [node.val for node in row]
        rows.append(values if len(rows) % 2 == 0 else values[::-1])
        row = [c for node in row for c in (node.left, node.right) if c]
    return rows</code></pre>
<p>Build the next row from the children of the current one, always left to
right. Only the copy you output is reversed. Changing which child you push
first on odd rows breaks the order of the row after it, which is the usual
bug. A deque you append to from either end also works. O(n) time.</p>

<h3>Level 3: the row above is your queue</h3>
<pre><code>def connect(self, root):
    tree = build_tree(root)
    start = tree
    while start:
        head = tail = TreeNode()      # dummy in front of the row below
        node = start
        while node:                   # walk this row by its links
            for child in (node.left, node.right):
                if child:
                    tail.next = child
                    tail = child
            node = node.next
        start = head.next             # leftmost node of the row below
    return next_rows(tree)</code></pre>
<p>The easy version is a level order walk with a queue: pop a row, link each
node to the one after it. That is O(n) time and O(w) space for the widest
row, a good first answer. The follow-up is the point of the question. Once
a row is linked, you can walk it left to right without a queue, and while
you walk it you meet the row below in order. Chain those children behind a
dummy node, then start the next walk at the dummy's next. O(n) time, O(1)
extra space.</p>
<p>The trap in 117 is the perfect tree trick from 116,
<code>node.right.next = node.next.left</code>. With gaps, the node to link
to can be several parents away, as in <code>[6,2,9,1,null,null,12]</code>,
where 1 links to 12.</p>

<h3>Level 4: a range, not a parent check</h3>
<pre><code>def isValidBST(self, root):
    stack = [(build_tree(root), None, None)]
    while stack:
        node, low, high = stack.pop()
        if node is None:
            continue
        if (low is not None and node.val &lt;= low) or (high is not None and node.val &gt;= high):
            return False
        stack.append((node.left, low, node.val))
        stack.append((node.right, node.val, high))
    return True</code></pre>
<p>Each node must sit inside a range set by all of its ancestors, not just
its parent. In <code>[8,4,12,2,9]</code> the 9 is a fine right child of 4,
but it is in 8's left subtree. The other standard answer is an inorder walk
that checks each value is greater than the one before it. Both are O(n).</p>
<p>The sentinel trap: starting the range at <code>-2**31</code> and
<code>2**31 - 1</code> rejects a tree that holds those exact values. Use
"no bound" (None) or a wider type.</p>

<h3>Complexity</h3>
<ul>
  <li>Level 1: O(n) time, O(h) stack for the tree height h.</li>
  <li>Level 2: O(n) time, O(w) space for the widest row.</li>
  <li>Level 3: O(n) time, O(1) extra space with the dummy walk (O(w) with a queue).</li>
  <li>Level 4: O(n) time, O(h) space for the stack.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Level 1: counting nodes instead of edges, or only trying paths through the root.</li>
  <li>Level 2: flipping the push order instead of the output row.</li>
  <li>Level 3: assuming every parent has two children, or losing the start of the next row.</li>
  <li>Level 4: checking each node against its parent only, or using the 32-bit limits as bounds.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Max depth</strong> (LeetCode 104), asked in two Redmond intern finals: the level 1 helper without the best variable.</li>
  <li><strong>Path sum</strong> (LeetCode 112 and 113), the other half of the March 2026 final: pass the remaining sum down, check it at a leaf.</li>
  <li><strong>Level order</strong> (LeetCode 102): level 2 without the reverse.</li>
  <li><strong>Kth smallest in a search tree</strong> (LeetCode 230): the inorder walk from level 4, stopped after k values.</li>
  <li><strong>Lowest common ancestor</strong> (LeetCode 235 and 236): in a search tree, walk down until the two values split.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./microsoft-binary-tree.tests.json').then((module) => module.default as TestCase[]),
}
