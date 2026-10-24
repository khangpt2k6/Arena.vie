import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './microsoft-network-delay.leetcode.json'
import referenceJavaScript from './microsoft-network-delay.reference.js?raw'
import referencePython from './microsoft-network-delay.reference.py?raw'
import starterJavaScript from './microsoft-network-delay.starter.js?raw'
import starterPython from './microsoft-network-delay.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>A storage cluster has <code>n</code> nodes numbered <code>1</code> to
<code>n</code>. A write lands on node <code>k</code> and is copied to the
other nodes along replication links. Each entry <code>[u, v, w]</code> in
<code>times</code> is a link that copies data from node <code>u</code> to node
<code>v</code> in <code>w</code> milliseconds.</p>
<ul>
  <li>A link works in one direction only, from <code>u</code> to <code>v</code>.</li>
  <li>A node forwards a copy as soon as it has one, along every link out of it, all at once.</li>
  <li>The same pair can have more than one link, with different times.</li>
</ul>
<p>Each level adds one method to <code>class Solution</code> in Python, or one
function in JavaScript.</p>
`

const source = `
<p>A Microsoft SWE intern candidate interviewing in Redmond wrote on
<a href="https://www.glassdoor.com/Interview/Microsoft-Interview-E1651-RVW100558509.htm" target="_blank" rel="noreferrer">Glassdoor</a>
(October 2025) that one of the two 45 minute final rounds asked them to
implement Dijkstra's algorithm from scratch, and the other was a medium
sliding window string problem. A second October 2025 Redmond intern review
says the same: an online assessment, then two rounds that were almost all
technical, one of them Dijkstra.</p>
<p>The reports give no statement, so level 1 is LeetCode 743, Network Delay
Time, the standard way to ask for Dijkstra with a heap. The replication story
is this version's choice, picked because the round is with Azure Storage. The
next two levels are the follow-ups a graph round reaches for: return the route
itself, which is LeetCode 743 plus parent tracking, then cap the number of
links, which is LeetCode 787, Cheapest Flights Within K Stops. Ask in the real
round whether links are one way, and what to return when a node is never
reached.</p>
`

export const microsoftNetworkDelay: Problem = {
  slug: 'microsoft-network-delay',
  title: 'Replication Delay',
  difficulty: 'Medium',
  budgetMinutes: 30,
  companies: ['microsoft'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Graphs', 'Dijkstra', 'Heap', 'Bellman-Ford'],
  oopFocus: [
    'Write Dijkstra with a heap from memory, and skip stale entries when they pop',
    'Carry what the tie rule needs in the heap entry, so the first pop is the answer',
    'Know when Dijkstra stops working: a cap on links needs rounds of relaxation instead',
  ],
  summary:
    'A write copies itself across one way replication links: find when the last node has it (Dijkstra), return the fastest route with a strict tie rule, then the fastest route that passes through at most k nodes.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'Time to reach every node',
      goal: 'Dijkstra with a binary heap',
      description: 'LeetCode 743: when does the last node get its copy?',
      statement: `
<p>A write lands on node <code>k</code> at time <code>0</code>. Return the
time at which the last node receives its copy, or <code>-1</code> if some node
never receives one.</p>
<p>Write <code>networkDelayTime(times, n, k)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= n &lt;= 5000</code></li>
  <li><code>0 &lt;= times.length &lt;= 10<sup>4</sup></code></li>
  <li><code>times[i] = [u, v, w]</code> with <code>1 &lt;= u, v &lt;= n</code>, <code>u != v</code> and <code>0 &lt;= w &lt;= 100</code></li>
  <li><code>1 &lt;= k &lt;= n</code></li>
</ul>
<p><strong>Follow-up:</strong> LeetCode caps <code>n</code> at 100, where
scanning every node for the closest unvisited one is fine. A hidden case here
has 5,000 nodes and 9,000 links with a 1.5 second limit. The O(n<sup>2</sup>)
scan takes about 4 seconds on it in Python, and a heap takes about 20 ms. Can
you get to O((n + m) log m)?</p>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'The fastest route',
      goal: 'A path, with a tie rule the heap can enforce',
      description: 'Return the route itself, with a strict rule for ties.',
      statement: `
<p>Return the fastest route the copy can take from node <code>k</code> to
node <code>target</code>, as the list of nodes it passes through, starting
with <code>k</code> and ending with <code>target</code>.</p>
<ul>
  <li>If several routes are equally fast, return the one with the fewest links.</li>
  <li>If they also tie on links, compare them node by node from the start and return the one with the smaller node at the first place they differ.</li>
  <li>Return <code>[k]</code> when <code>target == k</code>, and <code>[]</code> when the copy never reaches <code>target</code>.</li>
</ul>
<p>Write <code>fastestRoute(times, n, k, target)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= n &lt;= 500</code></li>
  <li><code>0 &lt;= times.length &lt;= 2000</code></li>
  <li>Links follow the level 1 rules, and <code>1 &lt;= target &lt;= n</code>.</li>
</ul>
<p><strong>Follow-up:</strong> a parent array, where each node remembers the
node it was first reached from, gives a fastest route but not always this one.
Find a case where it picks the wrong route before you write anything.</p>
`,
    },
    {
      level: 3,
      minutes: 15,
      stretch: true,
      title: 'At most k stops',
      goal: 'Relax every link once per allowed hop',
      description: 'LeetCode 787: the fastest time when the copy may pass through at most a few nodes.',
      statement: `
<p>Each node a copy passes through on its way adds a hop of risk, so the
copy may pass through at most <code>stops</code> nodes between
<code>k</code> and <code>target</code>, which means at most
<code>stops + 1</code> links. Return the fastest time to reach
<code>target</code> under that rule, or <code>-1</code> if no route
qualifies. The answer is <code>0</code> when <code>target == k</code>.</p>
<p>Write <code>cheapestWithinStops(times, n, k, target, stops)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= n &lt;= 100</code></li>
  <li><code>0 &lt;= times.length &lt;= 2500</code>, and no pair has two links.</li>
  <li><code>0 &lt;= stops &lt;= 100</code></li>
  <li><code>times[i] = [u, v, w]</code> with <code>1 &lt;= u, v &lt;= n</code>, <code>u != v</code> and <code>0 &lt;= w &lt;= 10<sup>4</sup></code></li>
  <li><code>1 &lt;= k, target &lt;= n</code></li>
</ul>
<p><strong>Follow-up:</strong> plain Dijkstra settles each node once at its
fastest time, and the fastest route to a middle node may already use too many
links. Why does that break it, and what would you add to the heap entry to fix
it?</p>
`,
    },
  ],
  hints: [
    'Build an adjacency list once: links[u] holds (v, w) for every link out of u. Every level walks it, and only level 3 also loops over the raw list.',
    'Level 1: push (0, k) on a min heap. Pop the smallest time. If that node is already settled, skip it: it is an older entry that lost. Otherwise settle it and push (time + w, v) for each link out of it.',
    'The answer is the largest settled time. If any node was never settled, return -1. A plain BFS is wrong here, because the route with the fewest links is not always the fastest.',
    'Level 2: put the whole tie rule in the heap entry: (time, links, route). Python compares tuples and lists element by element, so the first entry popped for target is the answer. In JavaScript write that comparison yourself.',
    'Level 3: Dijkstra settles a node at its fastest time, even when that route has used up the stops. Instead, run stops + 1 rounds. In each round, relax every link from a copy of the previous round\'s times.',
    'Reading from the copy is what keeps one round from chaining two links. Relaxing in place on [[1,2,1],[2,3,1]] with no stops reaches node 3 in one round, which is wrong.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Are links one way?</strong> Yes. Each one goes into the adjacency list once, from <code>u</code> to <code>v</code>.</li>
  <li><strong>Can a time be 0?</strong> Yes, and that is fine for Dijkstra. A negative time is not, and would need Bellman-Ford.</li>
  <li><strong>Are nodes numbered from 0 or 1?</strong> From 1, as in LeetCode 743. Size the arrays <code>n + 1</code> and ignore index 0, or every lookup needs a <code>- 1</code>.</li>
  <li><strong>What if a node is never reached?</strong> Level 1 returns <code>-1</code>, level 2 returns <code>[]</code>. Both are the interviewer's choice, so ask.</li>
  <li><strong>What is a stop?</strong> A node the copy passes through, not counting <code>k</code> or <code>target</code>. <code>stops</code> stops means <code>stops + 1</code> links.</li>
</ul>

<h3>Level 1: Dijkstra with a heap</h3>
<pre><code>def networkDelayTime(self, times, n, k):
    links = [[] for _ in range(n + 1)]
    for u, v, w in times:
        links[u].append((v, w))
    dist = [-1] * (n + 1)
    heap = [(0, k)]
    while heap:
        d, u = heapq.heappop(heap)
        if dist[u] &gt;= 0:
            continue                  # stale: u was settled earlier, faster
        dist[u] = d
        for v, w in links[u]:
            if dist[v] &lt; 0:
                heapq.heappush(heap, (d + w, v))
    reached = dist[1:]
    return -1 if min(reached) &lt; 0 else max(reached)</code></pre>
<ul>
  <li>This is the lazy version: a node can sit in the heap several times, and every entry after the first one popped is skipped. It needs no decrease key, which Python's <code>heapq</code> does not have.</li>
  <li>The first time a node pops, its time is final. Every entry still in the heap is at least as large, and adding a link never makes a time smaller, because no link time is negative.</li>
  <li>Each link pushes at most one entry, so the heap holds at most <code>m</code> entries. That gives O((n + m) log m).</li>
  <li>JavaScript has no heap. Write a small binary heap with <code>push</code> and <code>pop</code> before the algorithm. Interviewers expect it, and it takes about 30 lines.</li>
</ul>

<h3>Level 2: put the tie rule in the heap</h3>
<pre><code>def fastestRoute(self, times, n, k, target):
    links = [[] for _ in range(n + 1)]
    for u, v, w in times:
        links[u].append((v, w))
    best = [None] * (n + 1)
    heap = [(0, 0, [k])]
    while heap:
        d, hops, route = heapq.heappop(heap)
        u = route[-1]
        if best[u] is not None:
            continue
        best[u] = route
        if u == target:
            return route
        for v, w in links[u]:
            if best[v] is None:
                heapq.heappush(heap, (d + w, hops + 1, route + [v]))
    return []</code></pre>
<p>The heap now orders whole labels: time, then links, then the route. That
is still Dijkstra, because the order survives extending a route. If two
labels for the same node compare one way, adding the same link to both keeps
them in that order. Time and links grow by the same amount, and the two routes
gain the same last node.</p>
<p>A parent array is the usual way to rebuild a path, and it is the right
answer when any fastest route will do. It fails the tie rule here. A node
keeps the first parent that reaches it, which is not always the parent on the
lexicographically smallest route. On <code>lexicographic-not-last</code>,
routes <code>1 2 5 6</code> and <code>1 3 4 6</code> tie, and choosing node
6's parent by the smaller number picks 4, the wrong route. Copying the route
costs O(length) per push, which is fine at this size. Mention it.</p>

<h3>Level 3: rounds of relaxation</h3>
<pre><code>def cheapestWithinStops(self, times, n, k, target, stops):
    INF = float('inf')
    cost = [INF] * (n + 1)
    cost[k] = 0
    for _ in range(stops + 1):
        previous = cost[:]
        for u, v, w in times:
            if previous[u] + w &lt; cost[v]:
                cost[v] = previous[u] + w
    return -1 if cost[target] == INF else cost[target]</code></pre>
<p>After round <code>r</code>, <code>cost[v]</code> is the fastest time over
at most <code>r</code> links. That is Bellman-Ford stopped after
<code>stops + 1</code> rounds instead of <code>n - 1</code>. The copy matters:
updating <code>cost</code> in place lets a link use a time set earlier in the
same round, so one round can cross two links. It is O(stops times m).</p>
<p>Dijkstra also works if the state is <code>(node, links used)</code>
instead of just the node. Push <code>(time, node, links)</code>, and do not
settle a node once and for all: a slower arrival with fewer links can still
matter. That is the fix the follow-up asks for.</p>

<h3>Complexity</h3>
<ul>
  <li>Level 1: O((n + m) log m) time, O(n + m) memory.</li>
  <li>Level 2: the same number of heap operations, times the route copy on each push.</li>
  <li>Level 3: O(stops times (n + m)) time, O(n) memory.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>BFS instead of Dijkstra. It finds the route with the fewest links, and <code>bfs-trap</code> has a direct link that is slower than four short ones.</li>
  <li>No stale check. Without <code>if dist[u] &gt;= 0: continue</code>, a node is expanded once per entry, which is still right and can be far slower.</li>
  <li>Marking a node done when it is pushed instead of when it is popped. A later, faster entry is then ignored.</li>
  <li>Forgetting that the source counts. With <code>n == 1</code> the answer is 0, not -1.</li>
  <li>Level 3 with plain Dijkstra. On <code>dijkstra-trap</code>, node 4 is fastest by a route that uses up the stops, and the slower direct link that leaves room is never tried.</li>
  <li>Level 3 relaxing in place, which lets one round chain several links.</li>
</ul>

<h3>Follow-ups for a storage team</h3>
<ul>
  <li><strong>Which node to write to first.</strong> Run level 1 from every node and take the one with the smallest result. That is n runs of Dijkstra, or Floyd-Warshall in O(n<sup>3</sup>) when n is small.</li>
  <li><strong>A link goes down.</strong> Remove it and run again. For many failures, ask which links are on every fastest route: those are the ones worth a second path.</li>
  <li><strong>Copies that need every replica.</strong> Azure Storage acknowledges a write only once all three replicas in a stamp have it, so the write's latency is the slowest of the three, which is level 1's max over a small set. Geo replication to the paired region happens later and off that path.</li>
  <li><strong>Many writes at once.</strong> Links have bandwidth, and copies compete for it. That stops being a shortest path question and becomes a flow or scheduling one. Say so instead of stretching Dijkstra.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./microsoft-network-delay.tests.json').then((module) => module.default as TestCase[]),
}
