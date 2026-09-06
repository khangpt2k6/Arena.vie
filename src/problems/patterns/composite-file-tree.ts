import type { Problem, TestCase } from '../types'
import cases from './composite-file-tree.tests.json'
import referencePython from './composite-file-tree.reference.py?raw'
import runnerPython from './composite-file-tree.runner.py?raw'
import starterPython from './composite-file-tree.starter.py?raw'

const description = `
<p>A file tree is the example the Composite pattern was invented for. A folder holds files and folders, and every question you can ask a file you can ask a folder. Once a leaf and a branch answer the same four questions, recursion does all the work and no caller ever has to ask which one it is holding.</p>

<h3>The contract</h3>
<p>Sizes and counts are <code>int</code>. Names and paths are <code>str</code>. Note that <code>listing</code> and <code>render</code> both return lists, but of different element types: tuples in one, strings in the other.</p>
<table>
  <tr><th>Signature</th><th>Returns</th></tr>
  <tr><td><code>name</code></td><td>a plain attribute, a <code>str</code>. Read as <code>node.name</code>, not <code>node.name()</code>.</td></tr>
  <tr><td><code>size() -> int</code></td><td>an <code>int</code> of bytes. A file returns its own, a directory returns the sum of its children.</td></tr>
  <tr><td><code>count() -> int</code></td><td>an <code>int</code>, how many files are at or below the node. A file is <code>1</code>, a directory is the sum of its children, and a directory does not count itself.</td></tr>
  <tr><td><code>listing(prefix: str) -> list[tuple[str, int]]</code></td><td>a <code>list</code> of <code>(path, size)</code> tuples, each a <code>str</code> and an <code>int</code>, one per file at or below the node. Not a dict and not a list of formatted strings. A directory with no files returns <code>[]</code>.</td></tr>
  <tr><td><code>render(depth: int) -> list[str]</code></td><td>a <code>list</code> of line strings, not one joined string with newlines in it. <code>depth</code> is an <code>int</code> and each level indents two spaces. A file is one line, <code>'main.py (100)'</code>. A directory is <code>'src/'</code> followed by its children rendered at <code>depth + 1</code>, in name order.</td></tr>
</table>

<h3>FileNode</h3>
<p><code>FileNode(name: str, size: int)</code>. It has no children, and it is where every recursion stops.</p>

<h3>Directory</h3>
<table>
  <tr><th>Signature</th><th>Returns</th></tr>
  <tr><td><code>Directory(name: str)</code></td><td>nothing. Starts empty.</td></tr>
  <tr><td><code>add(node) -> node</code></td><td>the node that was passed in, not <code>self</code> and not a bool, so calls can be nested. A name already present raises <code>ValueError('duplicate name: main.py')</code>.</td></tr>
  <tr><td><code>remove(name: str) -> bool</code></td><td>a <code>bool</code>: <code>True</code> when a child was detached, <code>False</code> when there was no such child. It removes the whole subtree, not just one file.</td></tr>
  <tr><td><code>find(path: str) -> Node | None</code></td><td>the node object itself, not its name and not its size, or <code>None</code> when any step is missing. <code>path</code> is one slash separated <code>str</code> such as <code>'src/lib/util.py'</code>. A path that tries to descend through a file is missing. The empty string <code>''</code> returns the directory itself.</td></tr>
  <tr><td><code>largest(n: int) -> list[str]</code></td><td>a <code>list</code> of at most <code>n</code> formatted strings shaped <code>'src/main.py(100)'</code>, not tuples. Sorted by size descending then path ascending. Paths are relative to this directory and do not include its own name. Nothing below returns <code>[]</code>.</td></tr>
</table>

<h3>The deciding requirement</h3>
<p>The judge puts its own node into your directory. It inherits from nothing you wrote, it is a leaf that nevertheless reports two files inside itself, and it renders in its own style. Every total, every listing and every rendering has to come out right anyway. If a directory checks types or reaches into a child's internals, those cases fail.</p>
`

export const compositeFileTree: Problem = {
  slug: 'composite-file-tree',
  title: 'Composite: File Tree',
  difficulty: 'Easy',
  category: 'pattern',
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

<h3>Follow ups the interviewer will reach for</h3>
<ul>
  <li><strong>Move a subtree.</strong> Detach and attach. Because paths are built by parents, nothing inside the subtree needs touching, which is the payoff of that design choice.</li>
  <li><strong>Cached sizes.</strong> Store a size on the directory and push a delta to the parent on every change. Now every node needs a parent pointer, which is a real cost.</li>
  <li><strong>Symlinks and cycles.</strong> The recursion has no cycle guard. A visited set turns it into a graph traversal.</li>
  <li><strong>Visitor.</strong> Once you want five different traversals, adding a fifth method to the contract stops scaling and Visitor takes over.</li>
  <li><strong>Very deep trees.</strong> Python recursion runs out around a thousand frames, so an explicit stack is the production answer.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  tests: cases as TestCase[],
}
