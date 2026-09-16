import type { Problem, TestCase } from '../types'
import referencePython from './composite-file-tree.reference.py?raw'
import runnerPython from './composite-file-tree.runner.py?raw'
import starterPython from './composite-file-tree.starter.py?raw'

const description = `
<p>Design a file tree in which a directory holds files and other directories. Every question that can be asked of a file can be asked of a directory, so a caller holding a node never has to know which kind it holds.</p>

<h3>The shared node contract</h3>
<pre><code>name: str                                              # plain attribute
def size(self) -> int
def count(self) -> int
def listing(self, prefix: str) -> list[tuple[str, int]]
def render(self, depth: int) -> list[str]</code></pre>
<ul>
  <li><code>name</code> is a plain attribute, read as <code>node.name</code> and not <code>node.name()</code>.</li>
  <li><code>size()</code> returns bytes. A file returns its own size, and a directory returns the sum of its children.</li>
  <li><code>count()</code> returns how many files are at or below the node. A file is <code>1</code>. A directory is the sum of its children and does not count itself.</li>
  <li><code>listing(prefix)</code> returns one <code>(path, size)</code> tuple per file at or below the node. A directory holding no files returns <code>[]</code>.</li>
  <li><code>render(depth)</code> returns one line per node, not a joined string. Each level indents two spaces. A file is <code>'main.py (100)'</code>. A directory is <code>'src/'</code> followed by its children rendered at <code>depth + 1</code>, in name order.</li>
</ul>

<h3>FileNode</h3>
<p><code>FileNode(name: str, size: int)</code> has no children. It is where every recursion stops.</p>

<h3>Directory</h3>
<pre><code>Directory(name: str)
def add(self, node) -> node
def remove(self, name: str) -> bool
def find(self, path: str) -> Node | None
def largest(self, n: int) -> list[str]</code></pre>
<ul>
  <li><code>Directory(name)</code> starts empty.</li>
  <li><code>add(node)</code> returns the node that was passed in, not <code>self</code>, so calls can be nested. A name already present raises <code>ValueError('duplicate name: main.py')</code>.</li>
  <li><code>remove(name)</code> returns <code>True</code> when a child was detached and <code>False</code> when there was no such child. It removes the whole subtree, not one file out of it.</li>
  <li><code>find(path)</code> returns the node object itself, or <code>None</code> when any step is missing. <code>path</code> is slash separated, such as <code>'src/lib/util.py'</code>. A path that tries to descend through a file is missing, and the empty string returns the directory itself.</li>
  <li><code>largest(n)</code> returns at most <code>n</code> strings shaped <code>'src/main.py(100)'</code>, sorted by size descending then path ascending. Paths are relative to this directory and do not include its own name.</li>
</ul>

<h3>Extensibility requirement</h3>
<p>The judge puts its own node into the directory. It inherits from nothing in the starter, it is a leaf that nevertheless reports two files inside itself, and it renders in its own style. Every total, listing and rendering still has to come out right. A directory that checks types or reaches into a child's internals fails those cases.</p>

<h3>Output format</h3>
<pre><code>file render      -> f'{name} ({size})'   # one space
directory render -> f'{name}/'
listing entry    -> ({path}, {size})     # a tuple
largest entry    -> f'{path}({size})'    # no space</code></pre>

<h3>Constraints</h3>
<ul>
  <li>Sizes, counts and <code>depth</code> are <code>int</code>. Names and paths are <code>str</code>.</li>
  <li><code>listing</code> and <code>render</code> both return lists, but of different element types: tuples in one, strings in the other.</li>
</ul>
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
