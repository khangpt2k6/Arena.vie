import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './servicenow-network-links.leetcode.json'
import referenceJavaScript from './servicenow-network-links.reference.js?raw'
import referencePython from './servicenow-network-links.reference.py?raw'
import starterJavaScript from './servicenow-network-links.starter.js?raw'
import starterPython from './servicenow-network-links.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>A network has <code>n</code> servers, numbered <code>0</code> to
<code>n - 1</code>. A link joins two servers and works in both directions.
Servers that can reach one another through links, directly or through other
servers, form a <strong>component</strong>.</p>
<p>Level 1 is a design problem: a class whose methods the judge calls in
sequence. Level 2 is a method of the provided <code>Solution</code> class (a
top-level function in JavaScript).</p>
`

const source = `
<p>Level 1 comes from
<a href="https://prachub.com/interview-guide/servicenow-software-engineer-interview-questions-guide-2026" target="_blank" rel="noreferrer">PracHub's ServiceNow Software Engineer interview guide</a>
(updated October 2, 2026). Among the prompts candidates reported, the guide
lists building a disjoint set (union-find) that detects dynamic connectivity
and keeps track of the components of a network graph. It files that prompt
under the online assessment, which it says runs 90 to 120 minutes with two or
three coding problems. It gives no role level, location or date for the
prompt. The report is one line, so the class name, its three methods, their
return values and the limits are this site's.</p>
<p>Level 2 is
<a href="https://prachub.com/interview-questions/edges-whose-removal-disconnects-a-network" target="_blank" rel="noreferrer">Edges Whose Removal Disconnects a Network</a>
from PracHub's ServiceNow question bank, but it is not a ServiceNow report.
PracHub files it under an InMobi Software Engineer report, added on August
25, 2026 with the round listed only as "Other", and only lists ServiceNow under "also asked
at". It is LeetCode 1192, Critical Connections in a Network, with the same
function name and limits.</p>
<p>Pairing the two is this site's choice, since both ask how a network of
servers holds together. The examples and hidden cases are this site's
own.</p>
`

export const servicenowNetworkLinks: Problem = {
  slug: 'servicenow-network-links',
  title: 'Network Links: Union-Find, Then Critical Connections',
  difficulty: 'Advanced',
  budgetMinutes: 50,
  companies: ['servicenow'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Union-find', 'Graphs', 'DFS', 'Bridges'],
  oopFocus: [
    'Keep a count up to date on every merge instead of recounting the servers',
    'Hang the smaller tree under the larger one and flatten paths as you walk them',
    'Know what a structure cannot do: union-find only merges, so removing a link needs a different idea',
  ],
  summary:
    'Build a union-find that links servers and answers whether two are connected and how many components there are, then find every link whose removal splits the network.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 20,
      title: 'Union-find',
      goal: 'Merge components and answer questions in nearly constant time',
      description: 'Add links one at a time and keep track of the components.',
      statement: `
<p>Implement a disjoint set (union-find) for the network. The
<code>NetworkLinks</code> class keeps track of which servers can reach each
other while links are added one at a time.</p>
<ul>
  <li><code>NetworkLinks(int n)</code> starts a network of <code>n</code> servers with no links. Each server is a component on its own.</li>
  <li><code>boolean connect(int a, int b)</code> adds a link between servers <code>a</code> and <code>b</code>. Returns <code>true</code> if <code>a</code> and <code>b</code> were in different components before the call, so the link merged two components into one. Returns <code>false</code> if they could already reach each other. That includes <code>a == b</code> and a link that repeats an earlier one.</li>
  <li><code>boolean isConnected(int a, int b)</code> returns <code>true</code> if <code>a</code> and <code>b</code> are in the same component. A server is always connected to itself.</li>
  <li><code>int components()</code> returns the number of components right now.</li>
</ul>
<p>Each case is two lines: the operations, then their arguments. The judge
builds the object with the first operation and calls the rest in order. The
expected output is each call's return value, with <code>null</code> for the
constructor.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= n &lt;= 10<sup>5</sup></code></li>
  <li><code>0 &lt;= a, b &lt;= n - 1</code></li>
  <li>At most <code>10<sup>4</sup></code> calls after the constructor.</li>
</ul>
<p><strong>Follow-up:</strong> hidden cases have up to 100,000 servers and
4,800 calls. Relabelling every server on every merge, or scanning every server
to count components, takes seconds there. Searching the links again for every
question comes close to the limit on a long chain. Can you make
<code>connect</code> and <code>isConnected</code> run in nearly constant
amortized time, and <code>components</code> in O(1)?</p>
`,
    },
    {
      level: 2,
      minutes: 30,
      title: 'Critical connections',
      goal: 'Find every bridge with one depth-first search',
      description: 'Find the links whose removal splits the network.',
      statement: `
<p>Now the whole network is given at once. There are <code>n</code> servers,
and <code>connections[i] = [a, b]</code> is a link between servers
<code>a</code> and <code>b</code>. Every server can reach every other one.</p>
<p>A link is <strong>critical</strong> if removing it leaves some pair of
servers unable to reach each other.</p>
<p>Implement <code>criticalConnections(n, connections)</code>. Return every
critical link. The links may come back in any order, and each link's two
servers may come in either order.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>2 &lt;= n &lt;= 10<sup>5</sup></code></li>
  <li><code>n - 1 &lt;= connections.length &lt;= 10<sup>5</sup></code></li>
  <li><code>0 &lt;= a, b &lt;= n - 1</code> and <code>a != b</code></li>
  <li>No pair of servers has more than one link.</li>
</ul>
<p><strong>Follow-up:</strong> level 1's structure only ever adds links. It
cannot take one away, so with it you would rebuild the network once per
removed link, which is O(E &times; (n + E)) for E links. Hidden cases have up
to 2,500 servers and 4,000 links. Can you find every critical link with one
depth-first search, in O(n + E)?</p>
`,
    },
  ],
  hints: [
    'Level 1: give every server a parent, starting with itself. A server that is its own parent is a root, and two servers share a component when following parents from each one ends at the same root.',
    'connect finds both roots. If they differ, hang one root under the other and lower a component count by one. That count is all components() has to return.',
    'Keep the paths short: hang the smaller tree under the larger one, and on every find, point each server you passed straight at the root.',
    'Level 2: a link is critical exactly when it lies on no loop. Run one depth-first search and number the servers in the order you first reach them.',
    'For each server, work out low: the smallest number its subtree can reach without using the link it came in by. The tree link from parent p to child c is critical when low[c] > number[p].',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Level 1: can links be removed?</strong> No, only added. That is what makes union-find the right tool.</li>
  <li><strong>What does connect return for a link inside one component?</strong> <code>false</code>: it closes a loop and merges nothing. The same goes for <code>a == b</code> and a repeated link.</li>
  <li><strong>Level 2: is the network connected, and can one pair have two links?</strong> Connected, yes. Two links between one pair, no. If it could, neither of those two links would be critical.</li>
  <li><strong>How big?</strong> Up to 10<sup>5</sup> servers and links, so one search, not one per link.</li>
</ul>

<h3>Level 1: union-find with both tricks</h3>
<pre><code>class NetworkLinks:
    def __init__(self, n):
        self._parent = list(range(n))
        self._size = [1] * n
        self._count = n

    def connect(self, a, b):
        ra, rb = self._find(a), self._find(b)
        if ra == rb:
            return False
        if self._size[ra] &lt; self._size[rb]:
            ra, rb = rb, ra
        self._parent[rb] = ra
        self._size[ra] += self._size[rb]
        self._count -= 1
        return True

    def isConnected(self, a, b):
        return self._find(a) == self._find(b)

    def components(self):
        return self._count

    def _find(self, x):
        root = x
        while self._parent[root] != root:
            root = self._parent[root]
        while x != root:
            nxt = self._parent[x]
            self._parent[x] = root
            x = nxt
        return root</code></pre>
<p>Union by size keeps every tree at most log n tall, because a server only
moves one level deeper when the size of its tree at least doubles. Path
compression then flattens the paths that finds actually walk. With both, a
long run of calls costs nearly constant time per call, amortized. The exact
bound is the inverse Ackermann function, which stays below 5 for any input
that fits in memory. The count drops by exactly one on every real merge, so
<code>components</code> never looks at the servers.</p>
<p>The return value of <code>connect</code> is the "detect" part of the
prompt: <code>false</code> means the new link closed a loop. That is how
Kruskal's algorithm skips a link, and how LeetCode 684 finds the redundant
one.</p>

<h3>Level 2: discovery numbers and low values</h3>
<p>Union-find cannot help here, because it cannot take a link away. A link is
critical exactly when it lies on no loop, and one depth-first search finds
them all. Number the servers in the order the search first reaches them.
Then for each server work out <code>low</code>: the smallest number its
subtree can reach with one step along a link other than the one it came in
by. The tree link from <code>p</code> down to <code>c</code> is critical when
<code>low[c] &gt; number[p]</code>: nothing under <code>c</code> has another
way back up.</p>
<pre><code>def criticalConnections(self, n, connections):
    graph = [[] for _ in range(n)]
    for i, (a, b) in enumerate(connections):
        graph[a].append((b, i))
        graph[b].append((a, i))
    number, low, out = [-1] * n, [0] * n, []
    clock = [0]

    def dfs(server, via):
        number[server] = low[server] = clock[0]
        clock[0] += 1
        for nxt, link in graph[server]:
            if link == via:
                continue
            if number[nxt] == -1:
                dfs(nxt, link)
                low[server] = min(low[server], low[nxt])
                if low[nxt] &gt; number[server]:
                    out.append([server, nxt])
            else:
                low[server] = min(low[server], number[nxt])

    dfs(0, -1)
    return out</code></pre>
<p>Skipping the link the search came in by (<code>via</code>) is what stops
the parent from counting as a way back. Skipping it by its index, rather than
by the parent server, also keeps the code right if parallel links are ever
allowed.</p>
<p>The recursion goes as deep as the longest path the search follows, which
can be n. This site lets Python recurse about 3,000 levels, which covers the
hidden cases, but plain CPython stops at 1,000, and LeetCode's own limits go
to 10<sup>5</sup> servers. The reference keeps its own stack instead: each
entry holds a server, the link it came in by, and the next neighbour to look
at. When an entry runs out of neighbours, it hands its low value to the entry
under it, which is its parent.</p>

<h3>Complexity</h3>
<ul>
  <li>Level 1: O(n) to build. <code>connect</code> and <code>isConnected</code> take O(&alpha;(n)) amortized, and <code>components</code> takes O(1).</li>
  <li>Level 2: O(n + E) time and space.</li>
  <li>Removing each link and checking the rest: O(E &times; (n + E)).</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Level 1: hanging <code>b</code> itself under <code>a</code> instead of root under root. That splits a component.</li>
  <li>Level 1: lowering the count on every <code>connect</code>, including the ones that merged nothing.</li>
  <li>Level 1: counting components by scanning every server for roots. Correct, but O(n) per call.</li>
  <li>Level 2: testing <code>low[c] &gt;= number[p]</code>. That is the test for a critical server (an articulation point), not a critical link.</li>
  <li>Level 2: forgetting to skip the link back to the parent, which makes every tree link look like it is on a loop.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>The links do not fit in memory</strong> (a follow-up the guide lists): union-find keeps one parent and one size per server, never the links, so stream the links through it.</li>
  <li><strong>The worst case on real data</strong> (also from the guide): without union by size, links that arrive in order build one long chain, and every find walks it.</li>
  <li><strong>Number of Provinces</strong> (LeetCode 547) and <strong>Redundant Connection</strong> (LeetCode 684): level 1 in other clothes.</li>
  <li><strong>Critical servers</strong>: articulation points, the same search with <code>&gt;=</code> and a special rule for the root.</li>
  <li><strong>Links can also be removed</strong>: plain union-find no longer works. If every removal is known up front, process the operations backwards, so removals become additions.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./servicenow-network-links.tests.json').then((module) => module.default as TestCase[]),
}
