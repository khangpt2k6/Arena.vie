import type { Problem, TestCase } from '../types'
import referencePython from './composite-file-tree.reference.py?raw'
import runnerPython from './composite-file-tree.runner.py?raw'
import starterPython from './composite-file-tree.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Implement a file tree in which a directory holds files and other directories.
A file and a directory answer the same four questions, so a caller holding a
node does not need to know which kind it holds.</p>

<p>The starter defines the node interface:</p>

<pre><code>class Node:
    name: str
    def size(self) -&gt; int
    def count(self) -&gt; int
    def listing(self, prefix) -&gt; list[tuple[str, int]]
    def render(self, depth) -&gt; list[str]</code></pre>

<p>The test harness also adds its own node to directories. It inherits from
nothing in the starter, it is a leaf, and it has exactly this interface:</p>

<pre><code>class ArchiveNode:
    name: str
    def __init__(self, name, size)
    def size(self) -&gt; int
    def count(self) -&gt; int
    def listing(self, prefix) -&gt; list[tuple[str, int]]
    def render(self, depth) -&gt; list[str]</code></pre>

<p>It has no <code>add</code>, <code>remove</code>, <code>find</code> or
<code>largest</code>. It reports two files inside itself: <code>count()</code>
returns <code>2</code>, and <code>listing(prefix)</code> returns
<code>(prefix + name + '!/one', size // 2)</code> and
<code>(prefix + name + '!/two', size - size // 2)</code>. It renders as one line
such as <code>'backup [1001]'</code>, indented two spaces per depth level.</p>

<p>Implement the following classes:</p>

<pre><code>class FileNode(Node):
    def __init__(self, name, size)
    def size(self) -&gt; int
    def count(self) -&gt; int
    def listing(self, prefix) -&gt; list[tuple[str, int]]
    def render(self, depth) -&gt; list[str]


class Directory(Node):
    def __init__(self, name)
    def size(self) -&gt; int
    def count(self) -&gt; int
    def listing(self, prefix) -&gt; list[tuple[str, int]]
    def render(self, depth) -&gt; list[str]
    def add(self, node) -&gt; node
    def remove(self, name) -&gt; bool
    def find(self, path) -&gt; Node | None
    def largest(self, n) -&gt; list[str]</code></pre>

<h3>Nodes</h3>
<ul>
  <li><code>name</code> is a plain attribute on every node, read as <code>node.name</code>.</li>
  <li>A <code>FileNode</code> has a name and a size in bytes, and no children.</li>
  <li>A <code>Directory</code> starts with no children. Two children of one directory never share a name.</li>
  <li>Whenever a directory goes through its children, in <code>listing</code>, <code>render</code> and <code>largest</code>, it goes in ascending name order.</li>
</ul>

<h3>Extensibility requirement</h3>
<p>A directory must use a child only through <code>name</code>,
<code>size()</code>, <code>count()</code>, <code>listing(prefix)</code> and
<code>render(depth)</code>. It must not check the type of a child or read its
internal fields. A tree holding the harness's node must still give correct
sizes, counts, largest files and renderings.</p>

<h3>size()</h3>
<p>Return the size in bytes.</p>
<p>Requirements:</p>
<ul>
  <li><code>FileNode</code>: its own size.</li>
  <li><code>Directory</code>: the sum of <code>size()</code> over its children, or <code>0</code> when it has none.</li>
</ul>

<h3>count()</h3>
<p>Return how many files are at or below the node.</p>
<p>Requirements:</p>
<ul>
  <li><code>FileNode</code>: <code>1</code>.</li>
  <li><code>Directory</code>: the sum of <code>count()</code> over its children, or <code>0</code> when it has none. A directory does not count itself or its subdirectories.</li>
</ul>

<h3>listing(prefix)</h3>
<p>Return one <code>(path, size)</code> tuple per file at or below the node.</p>
<p>Requirements:</p>
<ul>
  <li><code>FileNode</code>: <code>[(prefix + name, size)]</code>.</li>
  <li><code>Directory</code>: the entries of <code>child.listing(prefix + name + '/')</code> for each child in name order, joined into one list. Return <code>[]</code> when there is no file below it.</li>
  <li>For example, a directory <code>'src'</code> holding <code>main.py</code> of size 500 returns <code>[('src/main.py', 500)]</code> for <code>listing('')</code>.</li>
</ul>

<h3>render(depth)</h3>
<p>Return a list of strings, one per line. Each line is indented by two spaces per depth level.</p>
<p>Requirements:</p>
<ul>
  <li><code>FileNode</code>: one line, the name, a space and the size in parentheses, for example <code>'main.py (100)'</code>.</li>
  <li><code>Directory</code>: the line <code>'&lt;name&gt;/'</code>, for example <code>'src/'</code>, then the lines of <code>child.render(depth + 1)</code> for each child in name order.</li>
</ul>

<h3>Directory.add(node)</h3>
<p>Add <code>node</code> as a child and return the node that was passed in, not <code>self</code>.</p>
<p>Requirements:</p>
<ul>
  <li>Accept any node, including the harness's node.</li>
  <li>If a child with the same name already exists, raise <code>ValueError('duplicate name: main.py')</code> with that name, and leave the directory unchanged.</li>
</ul>

<h3>Directory.remove(name)</h3>
<p>Remove the direct child called <code>name</code>, together with everything below it.</p>
<p>Requirements:</p>
<ul>
  <li>Return <code>True</code> when a child was removed.</li>
  <li>Return <code>False</code> when this directory has no direct child with that name.</li>
</ul>

<h3>Directory.find(path)</h3>
<p>Return the node at <code>path</code>, or <code>None</code>.</p>
<p>Requirements:</p>
<ul>
  <li><code>path</code> is relative to this directory, with parts separated by <code>'/'</code>, for example <code>'src/lib/util.py'</code>. It does not include this directory's own name.</li>
  <li>Return the node object itself.</li>
  <li>Return <code>None</code> when any part of the path does not exist.</li>
  <li>Return <code>None</code> when the path continues below a node that is not a directory, for example <code>'src/main.py/deeper'</code>.</li>
  <li>Empty parts are ignored. An empty path returns this directory.</li>
</ul>

<h3>Directory.largest(n)</h3>
<p>Return the <code>n</code> largest files below this directory as strings
shaped <code>'src/main.py(500)'</code>: the path, then the size in parentheses
with no space.</p>
<p>Requirements:</p>
<ul>
  <li>The files are the entries of <code>child.listing('')</code> over all children. Each path is relative to this directory and does not include its own name. Entries reported by the harness's node are included.</li>
  <li>Sort by size descending, then by path ascending.</li>
  <li>Return at most <code>n</code> strings. Return <code>[]</code> when there are no files.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li>Sizes are <code>int</code> values, <code>0</code> or more. <code>n</code> is a positive <code>int</code>.</li>
  <li>Names contain no <code>'/'</code>.</li>
  <li>The tests call <code>render(0)</code>.</li>
</ul>

<h3>Important</h3>
<p>The tests compare the results of <code>size()</code>, <code>count()</code>,
<code>find</code> (the found node's name and size, or none),
<code>largest</code> and <code>remove</code>, every rendered line, and the
message of the duplicate name error.</p>
<p>A file renders with a space before the size, <code>'main.py (100)'</code>. A
<code>largest</code> entry has no space, <code>'src/main.py(100)'</code>.</p>
<p>Counting <code>FileNode</code> objects gives wrong totals. The harness's node
is one child that reports two files, so <code>count()</code> and
<code>largest()</code> must ask each child.</p>

<h3>Example</h3>
<pre><code>root = Directory('root')
root.add(FileNode('notes.txt', 120))

root.size()                # 120
root.count()               # 1
root.find('notes.txt')     # the FileNode named 'notes.txt'
root.largest(1)            # ['notes.txt(120)']
root.render(0)             # ['root/', '  notes.txt (120)']
root.remove('notes.txt')   # True</code></pre>
`

export const compositeFileTree: Problem = {
  slug: 'composite-file-tree',
  title: 'Composite: File Tree',
  difficulty: 'Medium',
  budgetMinutes: 35,
  category: 'pattern',
  group: 'composition',
  topics: ['Composite', 'Recursion', 'Tree traversal'],
  oopFocus: [
    'Give the leaf and the branch one interface',
    'Let recursion replace a type check',
    'Aggregate through children instead of reaching into them',
  ],
  summary:
    'Build a file tree where a folder and a file answer the same questions, so sizes, counts and listings fall out of recursion.',
  description,
  levels: [],
  hints: [
    'Write the file class first. Every method on it is one line, and those lines are the base cases.',
    'A directory method should only call the same method on its children. The moment you write an isinstance check, the pattern is gone.',
    'Sort the children once in a small helper and use it from render and listing. That keeps the two orderings from drifting apart.',
    'find should hand the rest of the path to the child rather than walking a dict itself. A leaf has no find, which is exactly the answer you want.',
    'largest asks children for their listings, so the paths it gets back are already relative to the directory it was called on.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Does count include directories?</strong> No, files only, so an empty directory counts zero.</li>
  <li><strong>Are names unique inside a directory?</strong> Yes, and a duplicate raises rather than overwrites.</li>
  <li><strong>Is the ordering of children defined?</strong> Yes, by name ascending, and both render and listing use it.</li>
  <li><strong>Are paths relative to the node you called, or absolute?</strong> Relative, and the directory you called does not appear in them.</li>
  <li><strong>What happens if a path tries to descend through a file?</strong> It is a miss, not an error.</li>
  <li><strong>Can the tree contain a cycle?</strong> No. Say it out loud, because the recursion assumes it.</li>
</ul>

<h3>What kind of problem is this</h3>
<ul>
  <li>A structure where a container and a leaf must be treated the same is <strong>Composite</strong>, and a file tree is the canonical example.</li>
  <li>The tell is that every question you can ask a file you can ask a folder, and the folder answer is an aggregate of the file answers.</li>
  <li>Composite replaces a family of type checks with one base case and one recursive case, which is why the directory code ends up shorter than the description of it.</li>
</ul>

<h3>Entities and who owns what</h3>
<table>
  <tr><th>Class</th><th>Owns</th><th>Answers</th></tr>
  <tr><td>Node (contract)</td><td>a name</td><td>size, count, listing, render</td></tr>
  <tr><td>FileNode (leaf)</td><td>its own byte size</td><td>the four questions, terminally</td></tr>
  <tr><td>Directory (composite)</td><td>its children, keyed by name</td><td>the same four questions, by asking its children</td></tr>
</table>
<p>There is no third role. A tree of arbitrary depth is fully described by a leaf and a branch that share one interface.</p>

<h3>The thinking process, in order</h3>
<ol>
  <li>Write the leaf first. Every method on it is one line, and those lines are your base cases.</li>
  <li>Write the branch by pattern: for each contract method, ask the same method of every child and combine.</li>
  <li>Decide who builds the path. Passing a prefix down keeps a child ignorant of its parent, so a subtree can be moved anywhere.</li>
  <li>Put the child ordering in one helper and call it from both render and listing, so the two orderings cannot drift.</li>
  <li>For find, hand the remainder of the path to the child. A leaf has no find, which is exactly the miss you want.</li>
</ol>

<h3>The code that carries the idea</h3>
<pre><code>class FileNode(Node):
    def size(self):    return self._size
    def count(self):   return 1
    def listing(self, prefix): return [(prefix + self.name, self._size)]

class Directory(Node):
    def size(self):    return sum(c.size() for c in self._children.values())
    def count(self):   return sum(c.count() for c in self._children.values())
    def listing(self, prefix):
        here = prefix + self.name + '/'
        return [entry for c in self._ordered() for entry in c.listing(here)]</code></pre>
<ul>
  <li>Read the two classes side by side. Each pair is a value and a fold over the same value, which is the entire pattern.</li>
  <li>Nothing in the directory asks what a child is. That is why the judge can drop a node type you have never seen into your tree and every total still comes out right.</li>
</ul>

<h3>Complexity</h3>
<ul>
  <li><code>size</code> and <code>count</code>: O(n) over the subtree, every call. Cache them only if you are prepared to invalidate upward on every add and remove.</li>
  <li><code>listing</code>: O(n log k) where k is the branching factor, because each directory sorts its own children.</li>
  <li><code>find</code>: O(p) in the path depth, since each step is a dict lookup.</li>
  <li><code>largest</code>: O(n log n) for the sort on top of the O(n) traversal. A heap of size n makes it O(n log n) with less memory.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Caching a directory size and forgetting to invalidate after a remove.</li>
  <li>Checking whether a child is a directory before recursing, which breaks on anything unfamiliar.</li>
  <li>Sorting only in render, so listing comes back in insertion order and the tie breaking in largest goes wrong.</li>
  <li>Letting find descend through a file, which should be a miss rather than an exception.</li>
  <li>Counting directories in count, which makes an empty folder weigh one.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Move a subtree.</strong> Detach and attach. Because paths are built by parents, nothing inside the subtree needs touching, which is the payoff of that design choice.</li>
  <li><strong>Cached sizes.</strong> Store a size on the directory and push a delta to the parent on every change. Now every node needs a parent pointer, which is a real cost.</li>
  <li><strong>Symlinks and cycles.</strong> The recursion has no cycle guard. A visited set turns it into a graph traversal.</li>
  <li><strong>Visitor.</strong> Once you want five different traversals, adding a fifth method to the contract stops scaling and Visitor takes over.</li>
  <li><strong>Very deep trees.</strong> Python recursion runs out around a thousand frames, so an explicit stack is the production answer.</li>
</ul>
`,
  classMap: {
    nodes: [
      {
        name: 'Node',
        owns: [
          'nothing, it is the contract'
        ],
        answers: [
          'how big am I',
          'how many files am I',
          'draw me'
        ]
      },
      {
        name: 'Directory',
        owns: [
          'its children, by name',
          'which may be files or more directories'
        ],
        answers: [
          'the same questions, by asking its children'
        ]
      },
      {
        name: 'FileNode',
        owns: [
          'its name and its size'
        ],
        answers: [
          'the same questions, for itself, and the recursion stops'
        ]
      }
    ],
    edges: [
      {
        from: 'Node',
        to: 'Directory',
        label: 'implemented by'
      },
      {
        from: 'Node',
        to: 'FileNode',
        label: 'implemented by'
      }
    ],
    flows: {
      size: [
        'Node',
        'Directory'
      ],
      count: [
        'Node',
        'FileNode'
      ],
      render: [
        'Node',
        'Directory'
      ]
    }
  },
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./composite-file-tree.tests.json').then((module) => module.default as TestCase[]),
}
