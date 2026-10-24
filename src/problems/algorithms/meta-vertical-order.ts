import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './meta-vertical-order.leetcode.json'
import referenceJavaScript from './meta-vertical-order.reference.js?raw'
import referencePython from './meta-vertical-order.reference.py?raw'
import starterJavaScript from './meta-vertical-order.starter.js?raw'
import starterPython from './meta-vertical-order.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>A binary tree seen from the right, then read column by column. The levels
are LeetCode 199, 314 and 987.</p>
<p>Arena has no tree type, so each method receives the tree the way LeetCode
prints it: a level order list with <code>null</code> for a missing child,
<code>[5,3,8,null,4]</code>. The starter already has a
<code>TreeNode</code> class and a <code>build_tree</code>
(<code>buildTree</code> in JavaScript) helper that turns the list into nodes,
so the code you write is the same tree code you would write on LeetCode or
in the interview. Each level adds one method to <code>class Solution</code>
in Python, or one function in JavaScript.</p>
`

const source = `
<p>Tree questions are the most common shape in Meta coding rounds, and these
two are the ones reported most. A Meta SWE intern candidate wrote on
<a href="https://leetcode.com/discuss/post/6242211/meta-swe-intern-by-anonymous_user-dm4b/" target="_blank" rel="noreferrer">LeetCode Discuss</a>
on 7 January 2025 that their two intern interviews that day were four Meta
tagged questions, one of them Binary Tree Right Side View (LeetCode 199). A
London SWE intern candidate who interviewed in February 2025
<a href="https://leetcode.com/discuss/post/6649571/meta-interview-swe-intern-by-anonymous_u-vx9m/" target="_blank" rel="noreferrer">reported</a>
a first question that was a plain depth first traversal of a binary tree,
returning the visit order.</p>
<p>Vertical order (LeetCode 314) comes from full time reports. A US SWE
product candidate's non-AI onsite coding round, posted on
<a href="https://leetcode.com/discuss/post/7335359/usa-meta-onsite-non-ai-coding-by-mathrul-d3ip/" target="_blank" rel="noreferrer">LeetCode Discuss</a>
on 8 November 2025, opened with a column by column traversal of a binary
tree, with the higher node first inside a column. An E4 candidate
<a href="https://leetcode.com/discuss/post/7412228/meta-us-e4-interview-experince-giving-ba-lsfq/" target="_blank" rel="noreferrer">got</a>
Vertical Order Traversal in the phone screen (posted 14 December 2025). The
<a href="https://www.1point3acres.com/interview/problems/company/meta" target="_blank" rel="noreferrer">1point3acres Meta question bank</a>
lists vertical order and right side view as one entry with 7 reports from
1 December 2025 to 19 July 2026, in phone screens and onsites, and
<a href="https://www.interviewdb.io/warren/company/meta" target="_blank" rel="noreferrer">InterviewDB</a>
has a January 2026 onsite that asked for both side views of a binary
tree.</p>
<p>Level 3 is not from a report. It is LeetCode 987, the version where nodes
sharing a cell are sorted by value; it is on LeetCode's Meta list and is the
usual "now what if two nodes land in the same spot" follow-up.</p>
`

export const metaVerticalOrder: Problem = {
  slug: 'meta-vertical-order',
  title: 'Right Side View, Then Vertical Order',
  difficulty: 'Medium',
  budgetMinutes: 40,
  companies: ['meta'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Trees', 'Breadth-first search', 'Hashing', 'Sorting'],
  oopFocus: [
    'Pick the traversal whose visiting order is already the output order',
    'Carry (row, column) along with each node instead of recomputing positions',
    'Group by column in a map and read the columns back from the smallest key, not by sorting a list of lists',
  ],
  summary:
    'LeetCode 199, 314 and 987 on a tree given as a level order list: the rightmost node per row, columns top to bottom and left to right, then columns with shared cells sorted by value.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 10,
      title: 'Right side view',
      goal: 'The last node of every row',
      description: 'LeetCode 199: what you see standing on the right of the tree.',
      statement: `
<p><code>root</code> is a binary tree in level order form; the starter's
helper turns it into nodes. Look at the tree from its right-hand side and
list what you can see, top row first. Write
<code>rightSideView(root)</code> to return that list.</p>
<ul>
  <li>Each row shows exactly one node, the one furthest right in that row, no matter which subtree it hangs from.</li>
  <li>For an empty tree, <code>[]</code>, return <code>[]</code>.</li>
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
      minutes: 15,
      title: 'Vertical order',
      goal: 'Columns, top to bottom, left to right',
      description: 'LeetCode 314: read the tree column by column.',
      statement: `
<p>Number the columns: the root is in column 0, every left child is one
column left of its parent, and every right child one column right. Write
<code>verticalOrder(root)</code>, which returns one list of values per
column, leftmost column first.</p>
<ul>
  <li>A column lists its nodes from the top row down.</li>
  <li>Two nodes in one row and one column keep the order they have in that row, left one first.</li>
  <li>For an empty tree, return <code>[]</code>.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The tree has at most 5,000 nodes and at most 500 rows.</li>
  <li>Node values are integers from -1000 to 1000, and they can repeat.</li>
</ul>
<p><strong>Follow-up:</strong> a depth first walk gets the columns right and
the order inside a column wrong. Which traversal visits nodes in exactly the
order the output wants, so that nothing needs sorting?</p>
`,
    },
    {
      level: 3,
      minutes: 15,
      title: 'Shared cells by value',
      goal: 'Sort only where the order is not given',
      description: 'LeetCode 987: nodes in the same row and column are sorted by value.',
      statement: `
<p>The columns are the same as at level 2, and one tie rule changes. Write
<code>verticalTraversal(root)</code>: columns from left to right, each from
the top row down, but when several nodes share both a row
<strong>and</strong> a column, they are listed by value, smallest
first.</p>
<ul>
  <li>The row still decides first: a small value in a lower row stays below a large value in a higher row.</li>
  <li>Equal values in one cell simply sit next to each other.</li>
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
  ],
  hints: [
    'Level 1: walk the tree one row at a time with a queue. The last node you take out of the queue for a row is the one visible from the right.',
    'A depth first version works too: visit right before left, and record a node the first time you reach a new depth.',
    'Level 2: push (node, column) pairs through a breadth first queue. Breadth first visits rows top to bottom and, inside a row, left to right, which is exactly the required order.',
    'Collect values in a map from column to list. Track the smallest and largest column as you go, then read the columns from min to max instead of sorting the keys.',
    'Level 3: the order is now (column, row, value). Collect those triples and sort them once, then cut the sorted list wherever the column changes.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Empty tree?</strong> Return an empty list at every level.</li>
  <li><strong>Same row and column at level 2?</strong> Left to right, the order a level order walk meets them. At level 3 the rule is by value. Ask, because the interviewer may have either in mind when they say "vertical order".</li>
  <li><strong>Can values repeat or be negative?</strong> Yes. Nothing here may rely on values being unique; key on positions, never on values.</li>
  <li><strong>How deep can the tree be?</strong> Here at most 500 rows, so recursion is safe. On a tree that is a long chain, a recursive walk in Python hits the 1,000 frame limit, one more reason to go breadth first.</li>
</ul>

<h3>Level 1: the last node of each row</h3>
<pre><code>def rightSideView(self, root):
    tree = build_tree(root)
    view = []
    queue = deque([tree] if tree else [])
    while queue:
        for i in range(len(queue)):
            node = queue.popleft()
            if i == 0:
                view.append(node.val)      # first popped is rightmost below
            if node.right: queue.append(node.right)
            if node.left: queue.append(node.left)
    return view</code></pre>
<p>Pushing right before left makes the first node of each row the rightmost
one. Pushing left before right and keeping the last one is the same thing.
The depth first version, right subtree first and "record the first node at
each new depth", is shorter and also O(n). Both are worth knowing; Meta
interviewers often ask for the other one as a follow-up.</p>
<p>The trap is answering "follow right pointers from the root". In
<code>[1,2,3,4]</code> the 4 hangs off the left subtree and is still
visible.</p>

<h3>Level 2: breadth first is already the right order</h3>
<pre><code>def verticalOrder(self, root):
    tree = build_tree(root)
    if not tree:
        return []
    columns = defaultdict(list)
    low = high = 0
    queue = deque([(tree, 0)])
    while queue:
        node, col = queue.popleft()
        columns[col].append(node.val)
        low, high = min(low, col), max(high, col)
        if node.left: queue.append((node.left, col - 1))
        if node.right: queue.append((node.right, col + 1))
    return [columns[c] for c in range(low, high + 1)]</code></pre>
<p>A breadth first queue hands nodes out row by row, and inside a row from
left to right. So appending to each column's list in the order nodes come
out of the queue gives exactly "top to bottom, then left to right". No
sort. Columns form one unbroken range (a child is always one column from
its parent), so reading <code>low</code> to <code>high</code> skips the
O(c log c) key sort as well. O(n) time and space.</p>
<p>A preorder DFS gets this wrong. In <code>[1,2,3,null,4,5,null,null,6]</code>
DFS reaches 6 (row 3, column 1) through the left subtree before it reaches
3 (row 1, column 1). If you do use DFS, record the row and sort each column
by row with a stable sort, which costs O(n log n).</p>

<h3>Level 3: sort what the walk cannot order</h3>
<pre><code>def verticalTraversal(self, root):
    tree = build_tree(root)
    cells = []
    queue = deque([(tree, 0, 0)] if tree else [])
    while queue:
        node, row, col = queue.popleft()
        cells.append((col, row, node.val))
        if node.left: queue.append((node.left, row + 1, col - 1))
        if node.right: queue.append((node.right, row + 1, col + 1))
    cells.sort()
    result, last = [], None
    for col, _, val in cells:
        if col != last:
            result.append([])
            last = col
        result[-1].append(val)
    return result</code></pre>
<p>The key is the tuple (column, row, value). One sort handles columns,
rows and ties, and the walk can now be any traversal at all. O(n log n). In
JavaScript, write the comparator out: <code>a[0] - b[0] || a[1] - b[1] ||
a[2] - b[2]</code>.</p>
<p>A common slip is sorting each column by value alone, which lets a small
value from a low row jump above a large value from a higher row:
<code>[10,2,3,null,1]</code> must give column 0 as <code>[10, 1]</code>.</p>

<h3>Complexity</h3>
<ul>
  <li>Level 1: O(n) time, O(w) space for the queue, where w is the widest row.</li>
  <li>Level 2: O(n) time and space, no sorting.</li>
  <li>Level 3: O(n log n) time for the sort, O(n) space. Sorting inside each cell only is O(n log k) for the largest cell k, the same in the worst case.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Level 1: following only right children.</li>
  <li>Level 2: a DFS that appends as it goes, so a deep left subtree node lands above a shallow right subtree node.</li>
  <li>Level 2: sorting each column by value, which is level 3's rule, not this one.</li>
  <li>Level 3: forgetting the row in the sort key.</li>
  <li>Keying anything on node values. Values repeat.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Left side view</strong>, or both sides (the January 2026 report): the first node of each row and the last.</li>
  <li><strong>Top view or bottom view</strong>: the first or last entry of each column at level 2.</li>
  <li><strong>Column sums</strong>: the same walk with a running total per column instead of a list.</li>
  <li><strong>Level order traversal</strong> (LeetCode 102) and <strong>zigzag order</strong> (LeetCode 103): the level 1 loop, keeping every row.</li>
  <li><strong>Lowest common ancestor</strong> (LeetCode 236, and 1650 with parent pointers): the other Meta tree staple. An intern reported LeetCode 236 in December 2024.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./meta-vertical-order.tests.json').then((module) => module.default as TestCase[]),
}
