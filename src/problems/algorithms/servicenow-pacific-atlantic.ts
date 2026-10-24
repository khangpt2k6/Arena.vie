import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './servicenow-pacific-atlantic.leetcode.json'
import referenceJavaScript from './servicenow-pacific-atlantic.reference.js?raw'
import referencePython from './servicenow-pacific-atlantic.reference.py?raw'
import starterJavaScript from './servicenow-pacific-atlantic.starter.js?raw'
import starterPython from './servicenow-pacific-atlantic.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>A survey team has a height map of an island, stored as a grid:
<code>heights[r][c]</code> is how high the ground is in row <code>r</code>,
column <code>c</code>. Row 0 is the north shore and column 0 the west shore,
and both of those face the Pacific. The last row is the south shore and the
last column the east shore, and both of those face the Atlantic.</p>
<p>When rain lands on a square, it can run into any of the four squares
beside it (north, south, east or west) that is no higher than the square it
is on, and keep going from there. A square on a shore spills straight into
the ocean that shore faces.</p>
<p>List every square whose rain can end up in the Pacific and can also end
up in the Atlantic, as <code>[r, c]</code> pairs. Any order is fine.</p>
<ul>
  <li>Water runs across squares of equal height in either direction.</li>
  <li>The north-east and south-west corner squares sit on both oceans, so they are always listed.</li>
</ul>
<p>Write <code>pacificAtlantic(heights)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The map has 1 to 200 rows and 1 to 200 columns.</li>
  <li>Every height is a whole number from 0 to 10<sup>5</sup>.</li>
</ul>
<p><strong>Follow-up:</strong> following the water down from every square
repeats the same work over and over, O((m &times; n)<sup>2</sup>). A flat
100 by 100 hidden case makes that 10<sup>8</sup> steps under a tight time
limit, so search from the oceans instead. Hidden cases also make the water
climb through thousands of squares in one chain, deeper than Python's default
recursion limit of 1,000. Use a queue or an explicit stack.</p>
`

const source = `
<p>The same task as LeetCode 417, Pacific Atlantic Water Flow, asked as is.</p>
<p>A ServiceNow Associate Software Engineer (new grad) candidate in Hyderabad
wrote up their loop on
<a href="https://leetcode.com/discuss/post/5031583/" target="_blank" rel="noreferrer">LeetCode Discuss</a>
in April 2024: a 90 minute HackerRank test, then three technical rounds, and
an offer. The third round was this problem by name. They wrote it in a
shared editor, dry ran it, and were then asked to submit it on LeetCode
itself. The
<a href="https://raw.githubusercontent.com/snehasishroy/leetcode-companywise-interview-questions/master/servicenow/all.csv" target="_blank" rel="noreferrer">ServiceNow LeetCode company list</a>
(snapshot updated August 2026) tags LeetCode 417 as well, near the top of the
list.</p>
<p>That is a new grad report from India, not a US intern one. It is here
because it is the clearest graph question in the ServiceNow reports, and a
Chennai intern candidate in October 2025
<a href="https://www.glassdoor.com/Interview/ServiceNow-Interview-E403326-RVW101232493.htm" target="_blank" rel="noreferrer">reported</a>
a hard graph problem in their first round without naming it.</p>
`

export const servicenowPacificAtlantic: Problem = {
  slug: 'servicenow-pacific-atlantic',
  title: 'Rain That Reaches Both Oceans',
  difficulty: 'Medium',
  budgetMinutes: 30,
  companies: ['servicenow'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Graphs', 'BFS', 'Grid'],
  oopFocus: [
    'Reverse the direction of the search: start from the oceans and climb, instead of flowing down from every cell',
    'Run the same search twice with different starting cells and intersect the results',
    'Use a queue, not recursion, when one chain can cover the whole grid',
  ],
  summary:
    'List every square of an island height map whose rain can run to both the Pacific (north and west shores) and the Atlantic (south and east shores).',
  source,
  description,
  functional: true,
  leetcode,
  levels: [],
  hints: [
    'Asking "where can water from this cell go?" for every cell repeats a lot of work. Ask the reverse: "which cells can send water into this ocean?"',
    'Walking the water backwards means climbing: from a cell, you can step to a neighbour whose height is greater than or equal to the current one.',
    'Start one search from every square on the north and west shores at once. Every square it reaches drains to the Pacific.',
    'Run the same search from the south and east shores for the Atlantic. The answer is every square both searches reached.',
    'Use a queue (breadth first) or your own stack. A recursive search on a 200 by 200 grid can go tens of thousands of calls deep.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Does water flow to an equal neighbour?</strong> Yes, less than or equal. That is the condition you reverse.</li>
  <li><strong>Diagonals?</strong> No, four directions.</li>
  <li><strong>Which shores face which ocean?</strong> Pacific: row 0 and column 0. Atlantic: the last row and the last column. The north-east and south-west corners face both.</li>
  <li><strong>Output order?</strong> Any. Row by row is the natural one.</li>
</ul>

<h3>The idea: search from the oceans</h3>
<p>The direct approach starts at each cell and follows the water down to see
which oceans it reaches. That search can visit the whole grid from every
cell: O((m &times; n)<sup>2</sup>), 1.6 &times; 10<sup>9</sup> steps for a 200
by 200 grid.</p>
<p>Turn it around. Water reaches the Pacific from cell X exactly when you
can walk from a Pacific edge cell to X going only to neighbours that are at
least as high. So one search, started from every Pacific edge cell at once,
finds every cell that drains to the Pacific. Another from the Atlantic edges
does the same for the Atlantic. Each search visits each cell once.</p>

<h3>Code</h3>
<pre><code>from collections import deque

def pacificAtlantic(self, heights):
    m, n = len(heights), len(heights[0])

    def climb(starts):
        reached = [[False] * n for _ in range(m)]
        queue = deque()
        for r, c in starts:
            if not reached[r][c]:
                reached[r][c] = True
                queue.append((r, c))
        while queue:
            r, c = queue.popleft()
            for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if (0 &lt;= nr &lt; m and 0 &lt;= nc &lt; n and not reached[nr][nc]
                        and heights[nr][nc] &gt;= heights[r][c]):
                    reached[nr][nc] = True
                    queue.append((nr, nc))
        return reached

    pacific = climb([(0, c) for c in range(n)] + [(r, 0) for r in range(m)])
    atlantic = climb([(m - 1, c) for c in range(n)] + [(r, n - 1) for r in range(m)])
    return [[r, c] for r in range(m) for c in range(n)
            if pacific[r][c] and atlantic[r][c]]</code></pre>
<p>Mark a cell when it enters the queue, not when it leaves, or the same cell
can be queued several times. The corner cells appear in two start lists; the
<code>reached</code> check keeps them from being queued twice.</p>

<h3>Recursion depth</h3>
<p>The same search written as recursive DFS is shorter and is what most
LeetCode solutions show. On a flat 100 by 100 grid, or a grid whose heights
climb along a snake through every cell, the recursion can go thousands of
calls deep. Python stops at 1,000 frames by default, and raising the
limit can crash the interpreter instead. Say this before you write the
recursive version, or write the queue version from the start.</p>

<h3>Complexity</h3>
<ul>
  <li>O(m &times; n) time: each search visits each cell once and looks at four neighbours.</li>
  <li>O(m &times; n) space for the two reached grids and the queue.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Searching downhill from each cell, which times out on large grids.</li>
  <li>Climbing with <code>&gt;</code> instead of <code>&gt;=</code>, which stops at flat areas.</li>
  <li>Swapping the shores: the Pacific is row 0 and column 0.</li>
  <li>One shared <code>reached</code> grid for both oceans, so the second search stops wherever the first one has been.</li>
  <li>Recursive DFS on a grid that goes thousands of cells deep.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Only one ocean, or more than two</strong>: one search per ocean, then intersect.</li>
  <li><strong>Count instead of list</strong>: the same two grids, counted.</li>
  <li><strong>Surrounded Regions</strong> (LeetCode 130) and <strong>Number of Enclaves</strong> (LeetCode 1020): the same "start from the border" trick.</li>
  <li><strong>Number of Islands</strong> (LeetCode 200, also near the top of the ServiceNow list): one search per unvisited land cell.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./servicenow-pacific-atlantic.tests.json').then((module) => module.default as TestCase[]),
}
