import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './doordash-closest-dashmart.leetcode.json'
import referenceJavaScript from './doordash-closest-dashmart.reference.js?raw'
import referencePython from './doordash-closest-dashmart.reference.py?raw'
import starterJavaScript from './doordash-closest-dashmart.starter.js?raw'
import starterPython from './doordash-closest-dashmart.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>DashMarts are DoorDash's own small warehouses, and city planners want to
know how far each spot in town is from the nearest one. The city is a grid
of cells, and each cell is one character:</p>
<ul>
  <li><code>' '</code> (a space) is an open road. You can travel over it up, down, left or right.</li>
  <li><code>'X'</code> is a blocked road. You cannot travel through it.</li>
  <li><code>'D'</code> is a DashMart.</li>
  <li><code>'C'</code> is a customer, at level 3 only. A customer stands on an open road, so you can travel through it.</li>
</ul>
<p>Each step moves to one of the four neighbouring cells, and the distance
between two cells is the fewest steps over open cells. Each level adds one
method to <code>class Solution</code> in Python, or one function in
JavaScript.</p>
`

const source = `
<p>This is DoorDash's most reported LeetCode style question of 2025. A
candidate posted the full prompt and the example on
<a href="https://leetcode.com/discuss/post/6855674/" target="_blank" rel="noreferrer">LeetCode Discuss</a>
in June 2025 as a phone interview question. Level 1 uses that city and those
locations. Another candidate posted the same prompt in
<a href="https://leetcode.com/discuss/post/7291490/" target="_blank" rel="noreferrer">October 2025</a>
with a follow-up: customers <code>'C'</code> are served by their closest
DashMart, so find the DashMart that serves the most customers. That is
level 3. An E4 candidate who got it as a phone screen in
<a href="https://leetcode.com/discuss/post/6937836/" target="_blank" rel="noreferrer">July 2025</a>
was also asked for the distance from a location on a blocked cell, with
every other blocked cell still closed. That is level 2.</p>
<p>Other E4 phone screens in 2025 got the same search as
<a href="https://leetcode.com/discuss/post/6684308/" target="_blank" rel="noreferrer">Walls and Gates</a>
(LeetCode 286, April) and as
<a href="https://leetcode.com/discuss/post/6696711/" target="_blank" rel="noreferrer">01 Matrix</a>
(LeetCode 542, April). A senior candidate in
<a href="https://leetcode.com/discuss/post/7546922/" target="_blank" rel="noreferrer">February 2026</a>
had the same search framed as the nearest dasher to a location. The
<a href="https://www.interviewdb.io/question/doordash" target="_blank" rel="noreferrer">InterviewDB DoorDash list</a>
shows "Find Closest DashMart" with 6 reports, the last in December 2025, and
PracHub lists it as "Find Each Cell's Nearest Source". None of these reports
is from an intern, but DoorDash intern loops have a 1 hour LeetCode round
and an SF intern in January 2024 reported a graph question.</p>
<p>Two details are not in the reports and were chosen here. The posted
answer for location <code>[1, 8]</code>, a blocked cell, is 6, which only
works under the level 2 rule, so level 1 returns -1 for a blocked location
and level 2 reproduces the posted answer. The October 2025 post does not say
what happens to a customer at the same distance from two DashMarts. Here
that customer counts for neither, and equal counts go to the DashMart that
comes first row by row. Ask about both in the real round.</p>
<p>Meta asks the same multi-source BFS: the
<a href="https://www.1point3acres.com/interview/problems/company/meta" target="_blank" rel="noreferrer">1point3acres Meta question bank</a>
lists Walls and Gates with 2 reports from March to April 2026, phone screen
and onsite, no level given.</p>
`

export const doordashClosestDashmart: Problem = {
  slug: 'doordash-closest-dashmart',
  title: 'Closest DashMart',
  difficulty: 'Medium',
  budgetMinutes: 40,
  companies: ['doordash', 'meta'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Breadth first search', 'Grids', 'Multi-source BFS'],
  oopFocus: [
    'Search once from every DashMart together instead of once per location',
    'Check the location against the map bounds before you index the grid',
    'Carry an owner through the search and mark ties so they spread',
  ],
  summary:
    "DoorDash's phone screen favourite: the distance from each location to its closest DashMart, then from a blocked cell too, then the DashMart that serves the most customers.",
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'Distance to the closest DashMart',
      goal: 'One breadth first search from all DashMarts at once',
      description: 'The question as posted: a distance for every location.',
      statement: `
<p>You are given the <code>city</code> grid and a list of
<code>locations</code>, each one <code>[row, col]</code>. For every location,
return the distance to its closest DashMart, in the same order.</p>
<ul>
  <li>A location on a DashMart has distance 0.</li>
  <li>Return -1 when the location is off the map, when it is a blocked road, or when no DashMart can be reached from it.</li>
  <li>The same location may be asked more than once.</li>
</ul>
<p>Write <code>closestDashMart(city, locations)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= rows, cols &lt;= 300</code></li>
  <li>Every cell is <code>' '</code>, <code>'X'</code> or <code>'D'</code>. There may be no DashMart at all.</li>
  <li><code>0 &lt;= locations.length &lt;= 10<sup>4</sup></code>, and a coordinate can be any integer from -10<sup>3</sup> to 10<sup>3</sup>.</li>
</ul>
<p><strong>Follow-up:</strong> one search per location costs
O(locations * rows * cols), about 10<sup>9</sup> steps at the limits. A
hidden case asks 2,500 locations in a winding city with a time limit. Can
you answer every location from a single O(rows * cols) search?</p>
`,
    },
    {
      level: 2,
      minutes: 10,
      title: 'Starting on a blocked road',
      goal: 'One more step off a blocked cell, nothing else changes',
      description: "The E4 follow-up: blocked locations get a distance too.",
      statement: `
<p>Same city, same locations. Now a location may be a blocked road, for
example a dasher parked on a closed street. They can step off it onto an
open neighbour, but every other blocked cell is still blocked, including a
blocked neighbour.</p>
<ul>
  <li>Open roads and DashMarts get the same answer as at level 1.</li>
  <li>A blocked location is one step more than its best open neighbour, or -1 if no open neighbour reaches a DashMart.</li>
  <li>Off the map is still -1.</li>
</ul>
<p>Write <code>closestDashMartAnywhere(city, locations)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong> the same as level 1.</p>
`,
    },
    {
      level: 3,
      minutes: 15,
      title: 'The busiest DashMart',
      goal: 'Carry the owner through the search and let ties spread',
      description: 'The October 2025 follow-up: which DashMart serves the most customers?',
      statement: `
<p>Now the city also has customers, cells marked <code>'C'</code>. A customer
stands on an open road, so routes can pass through them. Each customer is
served by their closest DashMart.</p>
<ul>
  <li>A customer at the same distance from two or more closest DashMarts is not counted for any of them.</li>
  <li>A customer who cannot reach any DashMart is not counted.</li>
  <li>Return the <code>[row, col]</code> of the DashMart that serves the most customers. When several serve the same number, return the one that comes first reading row by row, top to bottom and left to right.</li>
  <li>Return <code>[-1, -1]</code> when no DashMart serves anyone.</li>
</ul>
<p>Write <code>busiestDashMart(city)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= rows, cols &lt;= 300</code></li>
  <li>Every cell is <code>' '</code>, <code>'X'</code>, <code>'D'</code> or <code>'C'</code>.</li>
</ul>
<p><strong>Follow-up:</strong> one search per DashMart is
O(DashMarts * rows * cols). A hidden case has about 500 DashMarts on a
100 x 100 grid, with a time limit. Can you do it in one search?</p>
`,
    },
  ],
  hints: [
    'Level 1: turn the question around. Instead of searching from every location for a DashMart, search from every DashMart outward, all at once.',
    'Put every DashMart in the queue with distance 0 before the loop starts. Breadth first search then reaches each cell first from its closest DashMart.',
    'Mark a cell when you push it, not when you pop it, or a cell can sit in the queue several times.',
    'Check the bounds of a location before you read city[r][c]. In Python a negative index reads from the other end of the list instead of failing.',
    'Level 2: the search does not change. A blocked location looks at its four neighbours and takes the best open one plus 1.',
    'Level 3: store, next to each distance, which DashMart reached the cell. If a cell is reached again at the same distance by a different DashMart, mark it as a tie. A cell first reached from a tied cell is tied too.',
    'The tie marking is safe because breadth first search finishes a whole layer before the next one starts, so a cell owner is final before anything is reached through it.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>What counts as a step?</strong> Up, down, left or right, one cell. No diagonals.</li>
  <li><strong>Can routes pass through a DashMart or a customer?</strong> Yes for a customer. Passing through a DashMart never helps, since that DashMart is closer.</li>
  <li><strong>What about a location off the map or on a blocked road?</strong> The posted example answers -1 for <code>[200, 200]</code>. Blocked locations are levels 1 and 2.</li>
  <li><strong>How many locations?</strong> Many. That is the hint that you should not search once per location.</li>
</ul>

<h3>Level 1: search from the DashMarts, not from the locations</h3>
<pre><code>def closestDashMart(self, city, locations):
    rows, cols = len(city), len(city[0])
    dist = [[-1] * cols for _ in range(rows)]
    queue = deque()
    for r in range(rows):
        for c in range(cols):
            if city[r][c] == "D":
                dist[r][c] = 0
                queue.append((r, c))
    while queue:
        r, c = queue.popleft()
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if 0 &lt;= nr &lt; rows and 0 &lt;= nc &lt; cols and city[nr][nc] != "X" and dist[nr][nc] == -1:
                dist[nr][nc] = dist[r][c] + 1
                queue.append((nr, nc))
    return [dist[r][c] if 0 &lt;= r &lt; rows and 0 &lt;= c &lt; cols and city[r][c] != "X" else -1
            for r, c in locations]</code></pre>
<p>Starting the queue with every DashMart is the same as adding one fake
source joined to all of them. Breadth first search visits cells in order of
distance from that source, so the first time a cell is reached it is
reached from its closest DashMart. O(rows * cols) for the search, then O(1)
per location.</p>
<p>The common first answer is a breadth first search from each location
until it hits a <code>'D'</code>. It is correct and it is what the
interviewer expects you to improve: with 10<sup>4</sup> locations on a
300 x 300 city, the limits, it does about 10<sup>9</sup> steps.</p>

<h3>Level 2: one step off the blocked cell</h3>
<p>The distances do not change, because every other blocked cell is still
blocked. A blocked location only needs its four neighbours:</p>
<pre><code>best = -1
for dr, dc in DIRS:
    nr, nc = r + dr, c + dc
    if on_map(nr, nc) and city[nr][nc] != "X" and dist[nr][nc] &gt;= 0:
        if best == -1 or dist[nr][nc] + 1 &lt; best:
            best = dist[nr][nc] + 1</code></pre>
<p>The posted example's answer for <code>[1, 8]</code> is 6: step left onto
<code>[1, 7]</code>, which is 5 from the DashMart at <code>[0, 3]</code>.
Its neighbour <code>[5, 8]</code> stays -1 because both of its neighbours on
the map are blocked.</p>

<h3>Level 3: carry an owner, and let ties spread</h3>
<p>Run the same search, but give each DashMart an index and copy it to every
cell it reaches first. When a cell is reached a second time at the same
distance from a different owner, it has two closest DashMarts. Mark it as a
tie (-2 here). A cell reached first from a tied cell is tied as well, since
it inherits both of those DashMarts.</p>
<pre><code>if dist[nr][nc] == -1:
    dist[nr][nc] = dist[r][c] + 1
    owner[nr][nc] = owner[r][c]
    queue.append((nr, nc))
elif dist[nr][nc] == dist[r][c] + 1 and owner[nr][nc] != owner[r][c]:
    owner[nr][nc] = -2</code></pre>
<p>Why the owner is final in time: every cell that can reach a cell at
distance d + 1 sits at distance d, and breadth first search pops all of
layer d before any cell of layer d + 1. So a cell owner has stopped
changing before anything is reached through it. Then count customers per
owner and take the first maximum; the DashMarts were numbered row by row, so
that is also the tie rule.</p>
<p>Two shortest routes from the <em>same</em> DashMart are not a tie. The
check compares owners, not just distances.</p>

<h3>Complexity</h3>
<ul>
  <li>Every level: O(rows * cols) time and space for the search, plus O(1) per location.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Searching once per location. Correct, and too slow on the hidden cases.</li>
  <li>Marking cells visited when they are popped, so a cell enters the queue several times.</li>
  <li><code>city[r][c]</code> with <code>r = -1</code>. Python reads the last row instead of failing, so <code>[-1, 0]</code> can come back as a distance.</li>
  <li>Using <code>list.pop(0)</code> in Python or <code>shift()</code> in JavaScript. Each one is O(n), which turns the search quadratic.</li>
  <li>Level 2: letting a blocked start open every blocked cell, which changes everyone else's distance.</li>
  <li>Level 3: running one search per DashMart and comparing distances. It works and costs a factor of the number of DashMarts.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Return the closest DashMart itself, or all of them when tied.</strong> The owner array from level 3 is the first half of that.</li>
  <li><strong>DashMarts open and close during the day.</strong> A new DashMart only lowers distances, so a search from it alone can update the grid, stopping wherever it no longer improves a cell.</li>
  <li><strong>Roads have different travel times.</strong> Breadth first search no longer works; use Dijkstra with all DashMarts as sources.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./doordash-closest-dashmart.tests.json').then((module) => module.default as TestCase[]),
}
