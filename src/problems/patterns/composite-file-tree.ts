import type { Problem, TestCase } from '../types'
import cases from './composite-file-tree.tests.json'
import referencePython from './composite-file-tree.reference.py?raw'
import runnerPython from './composite-file-tree.runner.py?raw'
import starterPython from './composite-file-tree.starter.py?raw'

const description = `
<p>A file tree is the example the Composite pattern was invented for. A folder holds files and folders, and every question you can ask a file you can ask a folder. Once a leaf and a branch answer the same four questions, recursion does all the work and no caller ever has to ask which one it is holding.</p>

<h3>The contract</h3>
<ul>
  <li><code>name</code> is a plain attribute.</li>
  <li><code>size()</code> returns bytes. A file returns its own, a directory returns the sum of its children.</li>
  <li><code>count()</code> returns how many files are at or below the node. A file is 1, a directory is the sum of its children.</li>
  <li><code>listing(prefix)</code> returns <code>(path, size)</code> pairs for every file at or below the node. A file returns one pair, <code>prefix + name</code>. A directory prefixes its own name and a slash, then concatenates what its children return, in name order.</li>
  <li><code>render(depth)</code> returns one string per line, indented two spaces per level. A file is <code>name (size)</code>, a directory is <code>name/</code> followed by its children rendered one level deeper, in name order.</li>
</ul>

<h3>FileNode</h3>
<p><code>FileNode(name, size)</code>. It has no children, and it is where every recursion stops.</p>

<h3>Directory</h3>
<ul>
  <li><code>Directory(name)</code> starts empty.</li>
  <li><code>add(node)</code> attaches a child and returns it. A name that is already present raises <code>ValueError('duplicate name: main.py')</code>.</li>
  <li><code>remove(name)</code> detaches a child by name and returns whether anything was there.</li>
  <li><code>find(path)</code> walks a slash separated path down from this directory and returns the node, or <code>None</code> when any step is missing. A path that tries to descend through a file is missing.</li>
  <li><code>largest(n)</code> returns at most <code>n</code> strings shaped <code>path(size)</code> for the biggest files below this directory, sorted by size descending then path ascending. Paths are relative to this directory and do not include its own name.</li>
</ul>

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
<p>Composite is the pattern that turns a family of conditionals into a base case and a recursive case.</p>
<h3>The same four questions</h3>
<p>Notice that no method here takes a different shape between the two classes. <code>size</code> is a number or a sum of numbers. <code>count</code> is 1 or a sum. <code>listing</code> is one pair or a concatenation. That symmetry is the pattern, and it is why nothing above a node ever needs to know what it is holding.</p>
<h3>Prefixes belong to the parent</h3>
<p>The one design decision worth thinking about is who builds the path. If the child built it, every child would need to know its parent, and moving a subtree would mean rewriting it. Passing the prefix down means a node only ever contributes its own name, and a subtree can be attached anywhere.</p>
<h3>What the foreign node proves</h3>
<p>The judge's node is a leaf that claims two files inside it and prints in brackets. Nothing you wrote can predict that, and nothing you wrote has to. If your directory only calls the four contract methods, it is already correct for a node type that does not exist yet, which is the actual promise of this pattern.</p>
<h3>Common traps</h3>
<ul>
  <li>Caching a directory size and forgetting to invalidate it after a remove.</li>
  <li>Checking whether a child is a directory before recursing, which breaks on anything unfamiliar.</li>
  <li>Sorting only in render, so listing comes back in insertion order and the tie breaking in largest goes wrong.</li>
  <li>Letting find descend through a file, which should be a miss rather than an error.</li>
  <li>Counting directories in count. The spec counts files only, and an empty directory is 0.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  tests: cases as TestCase[],
}
