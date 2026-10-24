import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './rippling-common-ancestors.leetcode.json'
import referenceJavaScript from './rippling-common-ancestors.reference.js?raw'
import referencePython from './rippling-common-ancestors.reference.py?raw'
import starterJavaScript from './rippling-common-ancestors.starter.js?raw'
import starterPython from './rippling-common-ancestors.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>A family graph is given as <code>pairs</code>. Each pair
<code>[parent, child]</code> says that <code>parent</code> is a parent of
<code>child</code>.</p>
<ul>
  <li>People are labelled with positive integers. Labels say nothing about age: <code>9</code> can be a parent of <code>2</code>.</li>
  <li>A person is in the data only if they appear in at least one pair.</li>
  <li>Everyone has at most two parents.</li>
  <li>No pair appears twice, and following parents upwards from anyone never comes back to the same person.</li>
</ul>
<p>Each level adds one method to <code>class Solution</code> in Python, or one
function in JavaScript.</p>
`

const source = `
<p>A Rippling intern technical screen in December 2025, listed on PracHub,
was a "45mins-1hr simple graph question on common ancestors". That line is
the whole report. A Rippling SDE-1 on-campus loop from December 2024
(LeetCode Discuss post 6389562) was close: the first question was string
manipulation that reduced to a directed graph and a DFS, and the follow-up
was "kinda similar to finding LCA of given two nodes (LC 236)".</p>
<p>Neither report published the exact spec, so this problem uses the
standard three-part form of the common ancestors question that many
companies use in phone screens: parent and child pairs, then people with zero
or one parent, then whether two people share an ancestor, then the earliest
ancestor. Counting generations along the longest chain and breaking ties on
the smallest label are this problem's choices. Ask about both in the real
round, and about whether a person counts as their own ancestor.</p>
<p>LinkedIn asks the same question. In an
<a href="https://leetcode.com/discuss/post/7644399/linkedin-sse-interview-by-anonymous_user-nyey/" target="_blank" rel="noreferrer">SSE interview</a>
(March 2026) the task was to decide from parent-child pairs whether two
people share an ancestor, with a family diagram like level 2's. Two LinkedIn
intern finals on Glassdoor (October 2024 and November 2025) asked the binary
tree version, the lowest common ancestor.</p>
`

export const ripplingCommonAncestors: Problem = {
  slug: 'rippling-common-ancestors',
  title: 'Common Ancestors in a Family Graph',
  difficulty: 'Medium',
  budgetMinutes: 40,
  companies: ['rippling', 'linkedin'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Graph', 'DFS', 'BFS', 'Topological sort'],
  oopFocus: [
    'Index the pairs the way every question walks them: child to parents',
    'Visit each person once, however many paths lead there',
    'Get a longest path in a DAG from a topological order instead of trying every path',
  ],
  summary:
    'Parent and child pairs form a family graph: list who has zero or one parent, decide whether two people share an ancestor, then find the earliest ancestor along the longest chain.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 10,
      title: 'Zero or one parent',
      goal: 'Count parents per person in one pass',
      description: 'List the people with no parents and the people with exactly one.',
      statement: `
<p>Given <code>pairs</code>, return two lists: the people with no parents,
and the people with exactly one parent. Return them as
<code>[zero, one]</code>, each sorted in ascending order.</p>
<ul>
  <li>Only people who appear in the data count. Someone who is only ever a parent has zero parents.</li>
  <li>Someone with two parents is in neither list.</li>
  <li>With no pairs, both lists are empty.</li>
</ul>
<p>Write <code>findZeroAndOneParent(pairs)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>0 &lt;= pairs.length &lt;= 10<sup>4</sup></code></li>
  <li><code>pairs[i] = [parent, child]</code> with <code>1 &lt;= parent, child &lt;= 10<sup>5</sup></code> and <code>parent != child</code></li>
</ul>
<p><strong>Follow-up:</strong> can you do it in one pass over the pairs,
plus the sort?</p>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'A shared ancestor',
      goal: 'Walk upwards from both people and look for an overlap',
      description: 'Decide whether two people have an ancestor in common.',
      statement: `
<p>An <strong>ancestor</strong> of a person is one of their parents, or an
ancestor of one of their parents. A person is not their own ancestor.</p>
<p>Given <code>pairs</code> and two people <code>a</code> and
<code>b</code>, return <code>true</code> if some person is an ancestor of
both, and <code>false</code> otherwise.</p>
<ul>
  <li>A person who does not appear in the data has no ancestors.</li>
  <li><code>a</code> and <code>b</code> can be the same person. Then the answer is whether that person has any ancestor.</li>
  <li>When <code>a</code> is a parent of <code>b</code>, <code>a</code> itself does not count: it is an ancestor of <code>b</code> but not of <code>a</code>.</li>
</ul>
<p>Write <code>hasCommonAncestor(pairs, a, b)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>0 &lt;= pairs.length &lt;= 10<sup>4</sup></code>, with pairs as in level 1</li>
  <li><code>1 &lt;= a, b &lt;= 10<sup>5</sup></code></li>
</ul>
<p><strong>Follow-up:</strong> hidden cases include a line 2,000 generations
deep and forty generations where everyone is the child of both people above
them, which is 2<sup>40</sup> paths from the bottom to the top. Can you visit
each person at most once, without recursion?</p>
`,
    },
    {
      level: 3,
      minutes: 15,
      title: 'Earliest ancestor',
      goal: 'The ancestor at the end of the longest chain upwards',
      description: 'Find the ancestor the most generations away.',
      statement: `
<p>Count the steps from a person <code>x</code> up to one of their ancestors
<code>y</code>, one step per parent link. Several chains can lead from
<code>x</code> to <code>y</code>. The <strong>generation</strong> of
<code>y</code> is the largest count over all of them. A parent is generation
1 and a grandparent generation 2, unless a longer chain also leads to
them.</p>
<p>Given <code>pairs</code> and a person <code>x</code>, return
<code>x</code>'s earliest ancestor: the ancestor with the largest generation.
When several share it, return the smallest label. Return <code>-1</code> when
<code>x</code> has no parents, including when <code>x</code> is not in the
data.</p>
<p>Write <code>earliestAncestor(pairs, x)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>0 &lt;= pairs.length &lt;= 10<sup>4</sup></code>, with pairs as in level 1</li>
  <li><code>1 &lt;= x &lt;= 10<sup>5</sup></code></li>
</ul>
<p><strong>Follow-up:</strong> a breadth first search that marks people as
seen finds the shortest chain to each ancestor, and answers 2 on example 2.
Trying every chain finds the longest but takes 2<sup>40</sup> steps on a
hidden case. Can you find every ancestor's generation in time linear in the
number of pairs?</p>
`,
    },
  ],
  hints: [
    'Every question walks from a child up to its parents, so build a map from each child to the list of its parents.',
    'For level 1, count parents per child, and make sure people who are only ever parents are in the count too, with zero.',
    "For level 2, collect a's ancestors with a stack and a seen set. Then walk b's ancestors the same way and stop at the first one already in a's set.",
    'The seen set is not optional. When everyone has two parents, the number of paths doubles with every generation, but the number of people does not.',
    "For level 3, the generation of a person is one more than the largest generation among their children on the way up from x. So handle a person only after all of those children: count them for each ancestor, and release the ancestor when the count reaches zero (Kahn's algorithm, started from x).",
    'Then return the ancestor with the largest generation, the smallest label on a tie. That person never has parents of their own, which is a quick sanity check.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Which way do the pairs point?</strong> <code>[parent, child]</code>. Say it back, since half the bugs in this question come from reading them the other way.</li>
  <li><strong>Is a person their own ancestor?</strong> Here, no. It changes level 2's answer when <code>a</code> is a parent of <code>b</code>.</li>
  <li><strong>Can someone appear who is in no pair?</strong> Yes, as a query. They have no parents and no ancestors.</li>
  <li><strong>How many parents can someone have, and can the graph loop?</strong> At most two, and no loops. The graph is a DAG, not a tree, so two paths can lead to the same ancestor.</li>
  <li><strong>What does "earliest" measure?</strong> Here, the longest chain. Ask, because the shortest chain is the other natural reading and gives a different answer.</li>
</ul>

<h3>Level 1: count parents</h3>
<pre><code>def findZeroAndOneParent(self, pairs):
    count = Counter()
    people = set()
    for parent, child in pairs:
        people.update((parent, child))
        count[child] += 1
    zero = sorted(p for p in people if count[p] == 0)
    one = sorted(p for p in people if count[p] == 1)
    return [zero, one]</code></pre>
<p>The one detail is the people who are only ever parents. A count keyed by
child alone never sees them, so they need their own entry.</p>

<h3>Level 2: two ancestor sets</h3>
<pre><code>def parents_of(pairs):
    parents = defaultdict(list)
    for parent, child in pairs:
        parents[child].append(parent)
    return parents

def ancestors(parents, person):
    seen = set()
    stack = list(parents.get(person, []))
    while stack:
        above = stack.pop()
        if above not in seen:
            seen.add(above)
            stack.extend(parents.get(above, []))
    return seen

def hasCommonAncestor(self, pairs, a, b):
    parents = parents_of(pairs)
    return not ancestors(parents, a).isdisjoint(ancestors(parents, b))</code></pre>
<p>Starting the stack with the person's parents, not the person, is what
keeps a person out of their own ancestor set. An early exit while walking
<code>b</code> helps when the answer is <code>true</code>, but the worst case
is the same.</p>
<p>This is where the LeetCode 236 comparison comes from. In a binary tree the
two paths to the root always meet, and the question is where. In a family
graph they may never meet, and when they do there can be several lowest
meeting points, so the question becomes whether the sets overlap at all.</p>

<h3>Level 3: longest chain, in topological order</h3>
<p>The generation of an ancestor is one more than the generation of the child
it was reached from, maximised over every such child. That is a longest path
in a DAG, which is easy once people are handled in topological order: a
person goes only after every one of their children that lies between them
and <code>x</code>.</p>
<pre><code>above = ancestors(parents, x)
if not above:
    return -1
waiting = Counter()                  # children still to handle, per ancestor
for person in above | {x}:
    for parent in parents.get(person, []):
        waiting[parent] += 1
generation = {x: 0}
queue = [x]
for person in queue:
    for parent in parents.get(person, []):
        generation[parent] = max(generation.get(parent, 0), generation[person] + 1)
        waiting[parent] -= 1
        if waiting[parent] == 0:
            queue.append(parent)
return min(above, key=lambda p: (-generation[p], p))</code></pre>
<p>A memoised depth first search works too: the generation of a person is
the longest path down to <code>x</code>, cached per person. In Python it has
to be iterative, since a line 2,000 generations deep is past the recursion
limit.</p>
<p>Why the order matters: in example 2, person 1 is a parent of 5 and also
sits above 2, 3 and 4. A breadth first search with a seen set reaches 1
first through the short chain, marks it, and never revisits it, so it
reports generation 1 for it and answers 2. Without the seen set it would
find generation 4, and on the forty generation hidden case it would never
finish.</p>

<h3>Complexity</h3>
<ul>
  <li>Level 1: <code>O(p + n log n)</code> for <code>p</code> pairs and <code>n</code> people, the log from the sort.</li>
  <li>Level 2: <code>O(p + n)</code>. Each person enters a seen set once per query side.</li>
  <li>Level 3: <code>O(p + n)</code>. Every parent link between <code>x</code> and its ancestors is used once.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Reading pairs as <code>[child, parent]</code>.</li>
  <li>Leaving people who are only parents out of level 1's zero list.</li>
  <li>Putting <code>a</code> into its own ancestor set, which makes a parent and its child "share" an ancestor.</li>
  <li>Walking without a seen set. Correct on small cases, exponential on the ladder.</li>
  <li>Counting generations along the first path found instead of the longest.</li>
  <li>Recursion in Python on a 2,000 generation line.</li>
  <li>Breaking ties by the order people were found instead of the smallest label.</li>
</ul>

<h3>Follow-ups interviewers push</h3>
<ul>
  <li><strong>Return the lowest common ancestors.</strong> Common ancestors that are not an ancestor of another common ancestor. In a DAG there can be several. Intersect the two sets, then drop every member that has a child in the set.</li>
  <li><strong>Many queries on one graph.</strong> Precompute each person's ancestor set once, as a bitset if the graph is small, or answer a tree-shaped graph with binary lifting in <code>O(log n)</code> per query.</li>
  <li><strong>The binary tree version.</strong> LeetCode 236, where the answer is one node and a single recursive pass finds it.</li>
  <li><strong>A loop in the data.</strong> Bad input in real family data. Kahn's algorithm notices: an ancestor whose count never reaches zero sits on a cycle.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./rippling-common-ancestors.tests.json').then((module) => module.default as TestCase[]),
}
