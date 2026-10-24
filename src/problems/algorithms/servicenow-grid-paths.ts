import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './servicenow-grid-paths.leetcode.json'
import referenceJavaScript from './servicenow-grid-paths.reference.js?raw'
import referencePython from './servicenow-grid-paths.reference.py?raw'
import starterJavaScript from './servicenow-grid-paths.starter.js?raw'
import starterPython from './servicenow-grid-paths.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>A cable has to run across a data center floor, a grid of tiles, from the
top left tile to the bottom right one. It can only move right or down. Each
level adds one method to <code>class Solution</code> in Python, or one
function in JavaScript.</p>
<p>Level 1 is LeetCode 64, Minimum Path Sum. Level 2 is LeetCode 63, Unique
Paths II: count the routes when some tiles are blocked. Level 3 asks for the
cheapest route itself.</p>
`

const source = `
<p>A ServiceNow Associate Software Engineer intern candidate in India wrote up
their loop on
<a href="https://leetcode.com/discuss/post/7043950/" target="_blank" rel="noreferrer">LeetCode Discuss</a>
in August 2025: an online assessment with three problems, then three
technical rounds. Round 2 had a dynamic programming question, a twist on the
cheapest path through a grid, followed by two follow-ups. They were asked to
run every solution on
an online compiler, and the interviewers supplied edge cases. They were
selected. The report does not say what the variation or the follow-ups
were.</p>
<p>A ServiceNow Senior Software Engineer (IC3) candidate in Hyderabad
<a href="https://leetcode.com/discuss/post/6971272/" target="_blank" rel="noreferrer">reported</a>
in July 2025 that round 1 was two easy dynamic programming questions:
LeetCode 62 Unique Paths, then LeetCode 63 Unique Paths II as the
follow-up.</p>
<p>So level 1 is LeetCode 64 as the intern reported it, and level 2 is the
follow-up from the IC3 report. Level 3, returning the route, is not from a
report. It is the usual next question once the cost is right, with a tie
rule added so there is one right answer.</p>
`

export const servicenowGridPaths: Problem = {
  slug: 'servicenow-grid-paths',
  title: 'Cheapest Cable Route, Then Count Around Pillars',
  difficulty: 'Medium',
  budgetMinutes: 40,
  companies: ['servicenow'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Dynamic programming', 'Grid', 'Matrix'],
  oopFocus: [
    'Each tile depends only on the tile above and the tile to the left, so fill the table row by row',
    'Keep one row instead of the whole table when only the final number is asked for',
    'Rebuild the route from a cost-to-finish table instead of storing a route per tile',
  ],
  summary:
    'Cheapest right-or-down route across a grid of tile costs, then the number of routes around blocked tiles, then the cheapest route itself.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'Cheapest cost',
      goal: 'Fill the table from the top left',
      description: 'LeetCode 64: the cheapest total cost of a right-or-down route.',
      statement: `
<p><code>grid[i][j]</code> is the cost of routing the cable through the tile
in row <code>i</code>, column <code>j</code>. The cable starts on the top left
tile and ends on the bottom right one, and every step goes one tile right or
one tile down. The cost of a route is the sum of every tile it passes
through, both ends included. Return the cheapest cost.</p>
<ul>
  <li>No diagonal steps, and no steps up or left.</li>
  <li>A 1 by 1 grid costs just its one tile.</li>
</ul>
<p>Write <code>minPathSum(grid)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The floor has <code>m</code> rows and <code>n</code> columns, each from 1 to 200.</li>
  <li>Every tile costs a whole number from 0 to 200.</li>
</ul>
<p><strong>Follow-up:</strong> trying every route is exponential: a 60 by
60 grid already has about 2 &times; 10<sup>34</sup> routes, and hidden cases
are that size. Can you do it in O(m &times; n) time and O(n) extra space?</p>
`,
    },
    {
      level: 2,
      minutes: 10,
      title: 'Count around pillars',
      goal: 'Add the ways from above and from the left',
      description: 'LeetCode 63: count the routes when some tiles are blocked.',
      statement: `
<p>Forget the costs. Now some tiles hold a pillar and the cable cannot pass
through them. <code>obstacleGrid[i][j]</code> is <code>1</code> for a pillar
and <code>0</code> for a free tile. Still moving only right or down, how many
different routes go from the top left tile to the bottom right one?</p>
<ul>
  <li>If the start or the end tile holds a pillar, there are 0 routes.</li>
  <li>A 1 by 1 grid with a free tile has exactly 1 route: stay put.</li>
</ul>
<p>Write <code>uniquePathsWithObstacles(obstacleGrid)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The floor has 1 to 100 rows and 1 to 100 columns.</li>
  <li>Every entry of <code>obstacleGrid</code> is <code>0</code> or <code>1</code>.</li>
  <li>The answer is at most 2 &times; 10<sup>9</sup>.</li>
</ul>
<p><strong>Follow-up:</strong> with no pillars at all, the answer is a
binomial coefficient. Which one, and why does a single pillar break the
formula?</p>
`,
    },
    {
      level: 3,
      minutes: 15,
      title: 'The route itself',
      goal: 'A cost-to-finish table, then a walk from the start',
      description: 'Return the cheapest route as a string of moves.',
      statement: `
<p>Back to the costs of level 1, no pillars. Return the cheapest route
itself, as a string of moves: <code>'D'</code> for one tile down and
<code>'R'</code> for one tile right. The string has exactly
<code>(m - 1) + (n - 1)</code> characters.</p>
<ul>
  <li>When several routes tie for the cheapest cost, return the one whose string comes first alphabetically. <code>'D'</code> sorts before <code>'R'</code>, so at the first place two tied routes split, take the one that goes down.</li>
  <li>A 1 by 1 grid returns the empty string.</li>
</ul>
<p>Write <code>cheapestRoute(grid)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>Same sizes as level 1: up to 200 by 200, every tile costing 0 to 200.</li>
</ul>
<p><strong>Follow-up:</strong> a table of cheapest cost <em>from the start</em>
can be traced back from the end, but then the tie rule is hard to apply. Why
does a table of cheapest cost <em>to the finish</em> make it easy?</p>
`,
    },
  ],
  hints: [
    'Level 1: the only ways into tile (i, j) are from (i - 1, j) and from (i, j - 1). So the cheapest cost to reach it is its own cost plus the cheaper of those two.',
    'The first row can only be reached from the left, and the first column only from above. Handle them before the general case, or pad the table with infinity.',
    'You only ever read the row above, so one array of length n is enough: row[j] still holds the value from above when you overwrite it.',
    'Level 2: ways[i][j] = ways[i - 1][j] + ways[i][j - 1], except a pillar tile has 0 ways. Start with 1 way at the top left, unless it is a pillar.',
    'A pillar in the first row blocks every tile to its right in that row. The single-row update ways[j] += ways[j - 1] handles that for free.',
    'Level 3: fill rest[i][j], the cheapest cost from (i, j) to the bottom right, starting from the bottom right corner. Then from (0, 0), go down whenever rest of the tile below is at most rest of the tile to the right.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Which moves?</strong> Right and down only. With all four directions and non-negative costs it becomes a shortest path problem (Dijkstra, LeetCode 1631 style).</li>
  <li><strong>Do both end tiles count?</strong> Yes, the cost includes the start and the finish.</li>
  <li><strong>Can costs be negative?</strong> Not here. With right-or-down moves the DP would still work, which is worth saying.</li>
  <li><strong>How big?</strong> Up to 200 by 200, so anything that enumerates routes is out.</li>
</ul>

<h3>Level 1: one row of DP</h3>
<pre><code>def minPathSum(self, grid):
    n = len(grid[0])
    row = [0] * n
    for i, line in enumerate(grid):
        for j, cost in enumerate(line):
            if i == 0 and j == 0: row[j] = cost
            elif i == 0:          row[j] = row[j - 1] + cost
            elif j == 0:          row[j] = row[j] + cost
            else:                 row[j] = min(row[j], row[j - 1]) + cost
    return row[-1]</code></pre>
<p>Every route into tile (i, j) comes from above or from the left, and the
best route into it extends the cheaper of the two best routes into those
tiles. Reading row by row, left to right, both are ready when needed:
<code>row[j]</code> still holds the value from the row above, and
<code>row[j - 1]</code> already holds the current row. O(m &times; n) time,
O(n) extra space. Writing into <code>grid</code> itself gets O(1) extra
space, but say that it destroys the input.</p>

<h3>Level 2: count instead of minimize</h3>
<pre><code>def uniquePathsWithObstacles(self, obstacleGrid):
    n = len(obstacleGrid[0])
    ways = [0] * n
    ways[0] = 1
    for line in obstacleGrid:
        for j, blocked in enumerate(line):
            if blocked:  ways[j] = 0
            elif j &gt; 0:  ways[j] += ways[j - 1]
    return ways[-1]</code></pre>
<p>Same shape, with <code>min</code> replaced by <code>+</code> and a pillar
forcing 0. A pillar on the start tile sets <code>ways[0]</code> to 0 on the
first step, so no special case is needed. Without pillars the answer is
C(m + n - 2, m - 1): choose which of the m + n - 2 moves go down. One pillar
removes every route through it, which no closed formula tracks.</p>

<h3>Level 3: cost to finish, then walk</h3>
<pre><code>def cheapestRoute(self, grid):
    m, n = len(grid), len(grid[0])
    rest = [[0] * n for _ in range(m)]
    for i in range(m - 1, -1, -1):
        for j in range(n - 1, -1, -1):
            if i == m - 1 and j == n - 1: best = 0
            elif i == m - 1:              best = rest[i][j + 1]
            elif j == n - 1:              best = rest[i + 1][j]
            else:                         best = min(rest[i + 1][j], rest[i][j + 1])
            rest[i][j] = grid[i][j] + best
    moves, i, j = [], 0, 0
    while i &lt; m - 1 or j &lt; n - 1:
        if i &lt; m - 1 and (j == n - 1 or rest[i + 1][j] &lt;= rest[i][j + 1]):
            moves.append('D'); i += 1
        else:
            moves.append('R'); j += 1
    return ''.join(moves)</code></pre>
<p>With <code>rest[i][j]</code> = cheapest cost from (i, j) to the finish,
going down from (i, j) is part of some cheapest route exactly when
<code>rest[i + 1][j]</code> is the smaller (or equal) of the two choices. To
get the alphabetically first string among the cheapest routes, take
<code>'D'</code> at every step where it is still optimal: the first character
is then as small as it can be, and the same holds for the rest of the walk.
A table built from the start would let you trace back from the end, but that
decides the <em>last</em> move first, which is the wrong end for the tie
rule. O(m &times; n) time and space.</p>

<h3>Complexity</h3>
<ul>
  <li>Level 1: O(m &times; n) time, O(n) extra space.</li>
  <li>Level 2: O(m &times; n) time, O(n) extra space.</li>
  <li>Level 3: O(m &times; n) time and space for the table, O(m + n) for the walk.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Recursion without memo from the corner: exponential.</li>
  <li>Initializing the whole first row and column to the tile cost, not the running sum.</li>
  <li>Level 2: setting the first row to 1 everywhere, so a pillar in the first row does not block the tiles after it.</li>
  <li>Level 2: forgetting the pillar on the start or the end tile.</li>
  <li>Level 3: tracing back from the end with a start-based table and breaking ties there, which picks a different route than the rule asks for.</li>
  <li>Level 3: storing a route string in every cell, O(m &times; n &times; (m + n)) memory.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Unique Paths</strong> (LeetCode 62): no pillars, count only, and the binomial formula.</li>
  <li><strong>Maximum instead of minimum</strong>: collect the most value, same table with <code>max</code>.</li>
  <li><strong>Pillars and costs together</strong>: give pillars an infinite cost.</li>
  <li><strong>Moves in four directions</strong>: the DP order breaks, use Dijkstra with a heap.</li>
  <li><strong>Two cables at once</strong> (Cherry Pickup, LeetCode 741): a 3D DP over both walkers.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./servicenow-grid-paths.tests.json').then((module) => module.default as TestCase[]),
}
