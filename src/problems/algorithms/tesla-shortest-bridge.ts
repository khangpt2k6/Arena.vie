import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './tesla-shortest-bridge.leetcode.json'
import referenceJavaScript from './tesla-shortest-bridge.reference.js?raw'
import referencePython from './tesla-shortest-bridge.reference.py?raw'
import starterJavaScript from './tesla-shortest-bridge.starter.js?raw'
import starterPython from './tesla-shortest-bridge.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>You are given a site map as a grid of cells: <code>1</code> for land and
<code>0</code> for water.</p>
<ul>
  <li>An <strong>island</strong> is a group of land cells joined up, down, left or right. Diagonal neighbors do not join.</li>
  <li>You can <strong>flip</strong> a water cell into land. Each flip costs one.</li>
</ul>
<p>Implement the following methods in the provided <code>Solution</code> class
(top-level functions in JavaScript). Each level adds one method.</p>
<p>Level 1 is LeetCode 934 (Shortest Bridge). Level 2 has any number of
islands. Level 3 asks for the cheapest way from one land cell to another,
which is LeetCode 2290 with water in place of obstacles.</p>
`

const source = `
<p>A Tesla Software Engineer who accepted an offer wrote on
<a href="https://www.glassdoor.com/Interview/Tesla-Interview-E43129-RVW105300693.htm" target="_blank" rel="noreferrer">Glassdoor</a>
(August 2026) that the technical rounds were a JSON merge API design, then
this question, joining two islands with the shortest bridge, then a
concurrency safe shared account API. PracHub lists the same question
for Tesla as an
<a href="https://prachub.com/coding-questions/shortest-bridge-to-connect-two-islands" target="_blank" rel="noreferrer">onsite coding question</a>
(published June 2026, role Software Engineer), and it is on the
<a href="https://www.1point3acres.com/interview/problems/company/tesla" target="_blank" rel="noreferrer">1point3acres Tesla list</a>
too. These are full time reports. On the intern side, a San Francisco
Software Engineer Intern on
<a href="https://www.glassdoor.com/Interview/Tesla-Interview-E43129-RVW92396872.htm" target="_blank" rel="noreferrer">Glassdoor</a>
(October 2024) listed two CoderPad tasks: build a small data structure such
as a heap, and walk across islands to reach a goal.</p>
<p>Level 1 is the reported question. Levels 2 and 3 are not from a report.
Level 3 is one reading of the intern task about reaching a goal across
islands, written so it can be judged; ask what the goal is in the real
round.</p>
`

export const teslaShortestBridge: Problem = {
  slug: 'tesla-shortest-bridge',
  title: 'Shortest Bridge Between Islands',
  difficulty: 'Medium',
  budgetMinutes: 40,
  companies: ['tesla'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Graphs', 'BFS', 'DFS', 'Matrix'],
  oopFocus: [
    'Flood fill one island, then grow it ring by ring with a BFS',
    'Start the BFS from every cell of the island at once, not from one cell',
    'Grow all islands together and remember which one reached each cell',
    'When land is free and water costs one, use a deque: 0-1 BFS',
  ],
  summary:
    'The fewest water cells to flip so two islands join (LeetCode 934), then the closest two of many islands, then the cheapest crossing from a start cell to a goal cell.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'Two islands',
      goal: 'Flood fill one island, then a multi-source BFS',
      description: 'LeetCode 934: the fewest flips that join the only two islands.',
      statement: `
<p><code>grid</code> holds exactly two islands.</p>
<p>Implement <code>shortestBridge(grid)</code>. Return the smallest number of
flips that join the two islands into one.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= rows, cols &lt;= 100</code></li>
  <li><code>grid[r][c]</code> is <code>0</code> or <code>1</code>.</li>
  <li>There are exactly two islands.</li>
</ul>
<p><strong>Follow-up:</strong> hidden cases have two islands of more than
3,000 cells each and a time limit. Can you solve it in
O(rows &times; cols) time?</p>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'Many islands',
      goal: 'Grow every island at once and watch where they meet',
      description: 'Any number of islands: join the closest two.',
      statement: `
<p><code>grid</code> now holds two or more islands.</p>
<p>Implement <code>shortestBridgeAny(grid)</code>. Return the smallest number
of flips that join at least two of the islands into one.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= rows, cols &lt;= 100</code></li>
  <li>There are at least two islands.</li>
</ul>
<p><strong>Follow-up:</strong> hidden cases can have hundreds of islands. Can
you solve it in O(rows &times; cols) time?</p>
`,
    },
    {
      level: 3,
      minutes: 10,
      title: 'Start to goal',
      goal: 'A shortest path where land is free: 0-1 BFS',
      description: 'The fewest flips that let you walk from a start cell to a goal cell.',
      statement: `
<p>You are given two land cells, <code>start</code> and <code>goal</code>,
each as <code>[row, col]</code>.</p>
<p>Implement <code>minFlipsToGoal(grid, start, goal)</code>. Return the
smallest number of flips that lets you walk from <code>start</code> to
<code>goal</code>.</p>
<ul>
  <li>You walk up, down, left or right, over land only. You may flip water cells to walk over them.</li>
  <li>Walking over land costs nothing, even land of a third island.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= rows, cols &lt;= 100</code></li>
  <li><code>grid[start[0]][start[1]] == 1</code> and <code>grid[goal[0]][goal[1]] == 1</code></li>
</ul>
`,
    },
  ],
  hints: [
    'Level 1: find any land cell and flood fill its island. Mark every cell of it as seen.',
    'Put all of that island in the BFS frontier at distance 0. Each round, step into unseen water and count one more flip. The first time a step lands on unseen land, that is the other island: return the count.',
    'Use a stack or queue for the flood fill, not recursion. A 3,000 cell island is deeper than the default Python recursion limit.',
    'Level 2: label every island first, then BFS from all land cells together. Each water cell takes the label and distance of the island that reaches it first.',
    'Whenever a step goes between two cells with different labels, the islands meet there: dist[a] + dist[b] flips join them. Keep the minimum.',
    'Level 3: entering water costs 1 and entering land costs 0. Push a free step to the front of a deque and a paid step to the back, so cells come out in order of cost.',
  ],
  editorial: `
<h3>Clarify first</h3>
<ul>
  <li><strong>Do diagonals count?</strong> No, only the four directions.</li>
  <li><strong>What does the answer count?</strong> Water cells flipped, not steps. Two islands that are one water cell apart need 1.</li>
  <li><strong>Can I change the grid?</strong> Marking cells as 2 in place saves a seen array; ask first, or copy.</li>
</ul>

<h3>Level 1: fill, then grow</h3>
<pre><code>def shortestBridge(self, grid):
    rows, cols = len(grid), len(grid[0])
    first = next((r, c) for r in range(rows) for c in range(cols) if grid[r][c])
    seen = {first}
    island, stack = [], [first]
    while stack:                              # flood fill island A
        r, c = stack.pop()
        island.append((r, c))
        for nr, nc in neighbours(r, c):
            if (nr, nc) not in seen and grid[nr][nc] == 1:
                seen.add((nr, nc)); stack.append((nr, nc))
    frontier, flips = island, 0
    while frontier:                           # grow A one ring at a time
        ring = []
        for r, c in frontier:
            for nr, nc in neighbours(r, c):
                if (nr, nc) in seen: continue
                if grid[nr][nc] == 1:
                    return flips              # reached island B
                seen.add((nr, nc)); ring.append((nr, nc))
        frontier, flips = ring, flips + 1</code></pre>
<p>The BFS starts from every cell of island A at once, so after
<code>flips</code> rounds the frontier holds exactly the water cells that are
<code>flips</code> flips from A. The first land cell outside A that it
touches belongs to B. Every cell enters the fill or the BFS once:
O(rows &times; cols) time and space.</p>

<h3>Level 2: grow every island together</h3>
<p>Label the islands with a flood fill, then run one BFS seeded with every
land cell at distance 0. A water cell takes the label and distance of the
island that reaches it first. After that, look at every pair of neighbours
<code>a</code>, <code>b</code> with different labels: the two islands can be
joined by flipping the cells on the way to <code>a</code> and on the way to
<code>b</code>, which is <code>dist[a] + dist[b]</code> flips. The smallest
such sum is the answer.</p>
<p>Why is it exact? Each sum is the cost of a real bridge, so the answer is
never below the true minimum. And along the best bridge between any two
islands the labels must change somewhere; at that edge, each side is at least
as close to its own island as the bridge says, so that sum is at most the
bridge's cost, and the answer is never above it. Still
O(rows &times; cols).</p>

<h3>Level 3: 0-1 BFS</h3>
<pre><code>cost[start] = 0
queue = deque([start])
while queue:
    cell = queue.popleft()
    for nxt in neighbours(cell):
        step = 0 if grid[nxt] == 1 else 1
        if cost[cell] + step &lt; cost[nxt]:
            cost[nxt] = cost[cell] + step
            if step == 0: queue.appendleft(nxt)
            else:         queue.append(nxt)
return cost[goal]</code></pre>
<p>A plain BFS counts steps, not flips, and would prefer a short swim to a
long walk. Dijkstra with a heap is correct too, O(V log V). With only two
edge weights, 0 and 1, a deque keeps cells in order of cost without a heap:
free steps go to the front, paid ones to the back. O(rows &times; cols).</p>

<h3>Common traps</h3>
<ul>
  <li>Starting the BFS from one cell of island A instead of all of them. It finds a path, not the shortest one.</li>
  <li>Returning the BFS distance when you reach B, plus one or minus one. Count flips: the land cell of B itself is not flipped.</li>
  <li>Marking cells as seen when you pop them instead of when you push them, which pushes the same cell many times.</li>
  <li>A recursive flood fill on a large island: <code>RecursionError</code> in Python, a stack overflow in other languages.</li>
  <li>Level 3: a plain BFS that counts moves. A long walk over land is free.</li>
</ul>

<h3>Follow-ups</h3>
<ul>
  <li><strong>Return the bridge.</strong> Store the parent of each cell in the BFS and walk back from the meeting point.</li>
  <li><strong>Join all islands.</strong> That is a Steiner tree in general, which is hard. Joining them one pair at a time with the cheapest bridges (Kruskal on island-to-island distances) is a good approximation; say so.</li>
  <li><strong>The map is huge.</strong> Run the BFS from both islands toward each other (bidirectional) to touch fewer cells.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./tesla-shortest-bridge.tests.json').then((module) => module.default as TestCase[]),
}
