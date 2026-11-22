import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './microsoft-number-of-islands.leetcode.json'
import referenceJavaScript from './microsoft-number-of-islands.reference.js?raw'
import referencePython from './microsoft-number-of-islands.reference.py?raw'
import starterJavaScript from './microsoft-number-of-islands.starter.js?raw'
import starterPython from './microsoft-number-of-islands.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>You are given a grid where each cell is land or water. An
<strong>island</strong> is a group of land cells joined up, down, left or
right. Cells that only touch at a corner are not joined. Everything outside
the grid counts as water.</p>
<p>Implement the following methods in the provided <code>Solution</code>
class (top-level functions in JavaScript). Each level adds one method.</p>
`

const source = `
<p>Number of Islands, LeetCode 200, is one of the most reported questions in
Microsoft's US intern final rounds. Three Redmond intern reviews on Glassdoor
name it:
<a href="https://www.glassdoor.com/Interview/Microsoft-Interview-E1651-RVW100581743.htm" target="_blank" rel="noreferrer">October 2025</a>,
<a href="https://www.glassdoor.com/Interview/Microsoft-Interview-E1651-RVW86840295.htm" target="_blank" rel="noreferrer">April 2024</a> and
<a href="https://www.glassdoor.com/Interview/Microsoft-Interview-E1651-RVW83916424.htm" target="_blank" rel="noreferrer">January 2024</a>.
The final is two 45 minute rounds, each with some behavioral questions and
one coding question.</p>
<p>A Summer 2026 intern candidate wrote on
<a href="https://leetcode.com/discuss/post/7312991/" target="_blank" rel="noreferrer">LeetCode Discuss</a>
(October 2025) that round 1 was a graph DFS problem, then the same problem
with changed constraints, then a BFS follow-up. Level 2 (LeetCode 695, Max
Area of Island) and the all-land hidden case at level 1 are this version's
take on those follow-ups. Level 3 is LeetCode 305, Number of Islands II, the
usual last step when the first two go quickly. It is not named in a
report.</p>
<p>DoorDash has used the same search. An E4 backend candidate wrote on
<a href="https://leetcode.com/discuss/post/6788135/" target="_blank" rel="noreferrer">LeetCode Discuss</a>
in May 2025 that their technical screen was about areas of dasher
availability on a grid, close to counting islands, and that they solved it
with breadth first search.</p>
<p>Google interns get it too. A 1point3acres thread of 21 April 2026,
<a href="https://www.1point3acres.com/interview/thread/1173896" target="_blank" rel="noreferrer">a Google SWE intern phone screen</a>
(body locked), is summarized by the site as number of islands plus a
backtracking count of the ways to spell GOOGLE from a list of letters.
PracHub files the same pair as a Google intern phone screen,
<a href="https://prachub.com/coding-questions/solve-grid-and-counting-problems" target="_blank" rel="noreferrer">Solve Grid and Counting Problems</a>.</p>
<p>LinkedIn asks it too, usually wrapped in a story or with diagonal moves
allowed. An
<a href="https://leetcode.com/discuss/post/7645779/linkedin-interview-experience-software-e-4ueh/" target="_blank" rel="noreferrer">IC2 candidate</a>
had a variation in the first coding round (March 2026), an
<a href="https://leetcode.com/discuss/post/7418491/linkedin-ic2-systems-infra-interview-pro-qjjd/" target="_blank" rel="noreferrer">IC2 Systems Infra candidate in the US</a>
had one in the phone screen (December 2025), and a LinkedIn intern final in
India named it in December 2022.</p>
<p>Tesla asks grid traversal as well. A Tesla Software Engineer Intern in San
Francisco listed, on
<a href="https://www.glassdoor.com/Interview/Tesla-Interview-E43129-RVW92396872.htm" target="_blank" rel="noreferrer">Glassdoor</a>
(October 2024), a CoderPad task to walk across islands to reach a goal. The
report gives no more detail. tesla-shortest-bridge has the bridge and the
start to goal versions.</p>
<p>Amazon asks it too, as a story. Two Amazon SDE intern candidates on
LeetCode Discuss, in
<a href="https://leetcode.com/discuss/post/8573198/amazon-sde-i-intern-interview-experience-4cfj/" target="_blank" rel="noreferrer">October 2026</a>
and
<a href="https://leetcode.com/discuss/post/8577504/" target="_blank" rel="noreferrer">the same month</a>,
got a grid of houses and empty lots and had to count the delivery partners
needed, one per connected group of houses: level 1 under another name.</p>
<p>ServiceNow: LeetCode 200 is at 87.5% on the
<a href="https://raw.githubusercontent.com/snehasishroy/leetcode-companywise-interview-questions/master/servicenow/all.csv" target="_blank" rel="noreferrer">ServiceNow LeetCode list</a>
(August 2026 snapshot). No ServiceNow report found names it. Level 4 is
LeetCode 694, Number of Distinct Islands. PracHub files it as
<a href="https://prachub.com/interview-questions/count-island-shapes-up-to-translation-only" target="_blank" rel="noreferrer">Count Island Shapes up to Translation Only</a>,
an Anduril question reported on 9 September 2026, and lists ServiceNow among
the companies that also asked it, with no round or level.</p>
<p>The
<a href="https://www.1point3acres.com/interview/problems/company/meta" target="_blank" rel="noreferrer">1point3acres Meta question bank</a>
lists a Number of Islands variant where the grid is reached through an
API, one onsite report from August 2026, no level given.</p>
<p>Gemini: prep-site lists (TechPrep, Dataford) that collect questions for
Gemini's online assessment include LeetCode 200, framed there as counting
pods of desks on a trading floor. No round report quotes that prompt, so
treat level 1 as likely practice rather than a known question.</p>
`

export const microsoftNumberOfIslands: Problem = {
  slug: 'microsoft-number-of-islands',
  title: 'Number of Islands, Then Islands as Land Arrives',
  difficulty: 'Medium',
  budgetMinutes: 40,
  companies: ['microsoft', 'doordash', 'google', 'linkedin', 'tesla', 'amazon', 'servicenow', 'meta', 'gemini'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Graphs', 'BFS', 'DFS', 'Union-find', 'Matrix'],
  oopFocus: [
    'Mark a cell as seen when it joins the queue, not when it leaves it',
    'Use an explicit queue or stack when the recursion could be as deep as the grid',
    'Keep a running count with union find instead of recounting after every change',
  ],
  summary:
    'Count the islands in a grid, then find the largest one, then keep the island count as land cells are added one by one, then count the different island shapes.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 10,
      title: 'Count the islands',
      goal: 'One flood fill per island',
      description: 'LeetCode 200: count the islands.',
      statement: `
<p>You are given <code>grid</code>, with <code>m</code> rows and
<code>n</code> columns. Each cell holds the character <code>'1'</code> for
land or <code>'0'</code> for water.</p>
<p>Implement <code>numIslands(grid)</code>. Return the number of
islands.</p>
<ul>
  <li>Two land cells are on the same island if you can walk from one to the other in steps up, down, left or right without leaving land.</li>
  <li>You may change <code>grid</code>.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The grid has 1 to 300 rows and 1 to 300 columns.</li>
  <li>Every cell is the character <code>'0'</code> or <code>'1'</code>.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case is a 150 by 150 grid that is
all land, one island of 22,500 cells. Does your solution handle it within
Python's default recursion limit and the JavaScript call stack?</p>
`,
    },
    {
      level: 2,
      minutes: 10,
      title: 'The largest island',
      goal: 'The same flood fill, returning a size',
      description: 'LeetCode 695: the area of the largest island.',
      statement: `
<p>The cells are now numbers: <code>1</code> for land and <code>0</code> for
water. The <strong>area</strong> of an island is the number of land cells in
it.</p>
<p>Implement <code>maxAreaOfIsland(grid)</code>. Return the area of the
largest island, or <code>0</code> if the grid has no land.</p>
<ul>
  <li>You may change <code>grid</code>.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The grid has 1 to 50 rows and 1 to 50 columns.</li>
  <li>Every cell is the number <code>0</code> or <code>1</code>.</li>
</ul>
<p><strong>Follow-up:</strong> suppose you cannot change the grid because
another thread reads it. How would you track which cells you have seen, and
what does it cost?</p>
`,
    },
    {
      level: 3,
      minutes: 20,
      title: 'Islands as land arrives',
      goal: 'Union find, one merge at a time',
      description: 'LeetCode 305: keep the count while cells turn into land.',
      statement: `
<p>The grid now starts as <code>m</code> rows and <code>n</code> columns of
water. Land is added one cell at a time: <code>positions[i] = [r, c]</code>
turns the cell in row <code>r</code>, column <code>c</code> into land.</p>
<p>Implement <code>numIslands2(m, n, positions)</code>. Return a list with
one entry per position: the number of islands after that position is
added.</p>
<ul>
  <li>A position may repeat. Adding land to a land cell changes nothing, and the count stays the same.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>m</code> and <code>n</code> are at least 1, and the grid has at most 10<sup>4</sup> cells.</li>
  <li>There are 1 to 10<sup>4</sup> positions, and each one is inside the grid.</li>
</ul>
<p><strong>Follow-up:</strong> two hidden cases add 10,000 cells to a grid
of 10,000 cells, with a 500 ms limit. Can you make each addition close to
O(1)?</p>
`,
    },
    {
      level: 4,
      minutes: 15,
      stretch: true,
      title: 'Different island shapes',
      goal: 'One flood fill per island, one key per shape',
      description: 'LeetCode 694: count the distinct island shapes.',
      statement: `
<p>Back to a full grid. As in level 2, each cell is the number
<code>1</code> for land or <code>0</code> for water.</p>
<p>Two islands have the <strong>same shape</strong> when one can be slid
onto the other: move it some rows up or down and some columns left or
right, without turning or flipping it, and its cells land exactly on the
other island's cells.</p>
<p>Implement <code>numDistinctIslands(grid)</code>. Return the number of
different island shapes in the grid.</p>
<ul>
  <li>A copy that only matches after a turn or a mirror flip is a different shape.</li>
  <li>You may change <code>grid</code>.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The grid has 1 to 50 rows and 1 to 50 columns.</li>
  <li>Every cell is the number <code>0</code> or <code>1</code>.</li>
</ul>
<p><strong>Follow-up:</strong> what would change if turned and flipped
copies counted as the same shape too?</p>
`,
    },
  ],
  hints: [
    'Level 1: scan every cell. When you find land, that is a new island: add one, then flood fill the whole island to water so the scan never counts it again.',
    'Flood fill with a queue (BFS) or an explicit stack. Set a cell to water when you push it, not when you pop it, or the same cell can be pushed by several neighbours.',
    'Level 2 is the same scan. Make the flood fill return how many cells it turned to water, and keep the largest.',
    'Level 3: recounting is too slow. Keep a count instead. A new land cell adds one island, and each time it touches a different island the two merge, so subtract one.',
    '"Is this neighbour on a different island?" is what union find answers. Give each land cell a parent, and find(cell) follows parents to the island\'s root. Two cells are on the same island when their roots match.',
    'Index the cell at (r, c) as r * n + c, and keep -1 as the parent of water. Skip a position that is already land, or it adds an island that does not exist.',
    'Level 4: describe each island by its cells measured from the first cell the scan meets. Two islands have the same shape exactly when those offsets match.',
    'Make the flood fill return the cells it sank. Turn them into offsets, store each island\'s offsets as one hashable key (a frozenset, or a sorted string in JavaScript) in a set, and return the size of the set.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Do diagonal cells connect?</strong> No, only up, down, left and right. Ask, because "8 directions" is a common variant.</li>
  <li><strong>May I change the grid?</strong> Here yes, which lets the grid itself be the visited set. If not, keep a separate boolean grid or a set.</li>
  <li><strong>How big can it get?</strong> 300 by 300 is 90,000 cells. That is the number that rules out recursion in Python.</li>
  <li><strong>Level 3: can a position repeat?</strong> Yes. It must not add an island.</li>
  <li><strong>Level 4: is a turned or flipped copy the same shape?</strong> No, only a slide is. Ask, because LeetCode 711 counts turns and flips as the same.</li>
</ul>

<h3>Level 1: one flood fill per island</h3>
<pre><code>from collections import deque

def numIslands(self, grid):
    rows, cols = len(grid), len(grid[0])
    count = 0
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] != "1":
                continue
            count += 1
            grid[r][c] = "0"
            queue = deque([(r, c)])
            while queue:
                x, y = queue.popleft()
                for nx, ny in ((x+1, y), (x-1, y), (x, y+1), (x, y-1)):
                    if 0 &lt;= nx &lt; rows and 0 &lt;= ny &lt; cols and grid[nx][ny] == "1":
                        grid[nx][ny] = "0"
                        queue.append((nx, ny))
    return count</code></pre>
<p>Every cell is turned to water once and looked at from at most four
neighbours, so it is O(m * n) time. The queue holds at most O(min(m, n))
cells for BFS on a grid, and up to O(m * n) for a DFS stack.</p>
<p>The recursive DFS is shorter and is fine to write first. Say out loud that
it can go m * n calls deep, then switch. That is the "BFS follow-up" the
report mentions, and saying it before you are asked is worth more than the
code.</p>

<h3>Level 2: the flood fill returns a size</h3>
<p>Count the cells the flood fill pops (or pushes) and return the count. The
scan keeps the largest. Nothing else changes, which is the point of the
follow-up: the interviewer wants to see the fill as a function you can
reuse, not a block you copy.</p>

<h3>Level 3: union find</h3>
<pre><code>def numIslands2(self, m, n, positions):
    parent = [-1] * (m * n)

    def find(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    islands, answer = 0, []
    for r, c in positions:
        cell = r * n + c
        if parent[cell] == -1:
            parent[cell] = cell
            islands += 1
            for nr, nc in ((r+1, c), (r-1, c), (r, c+1), (r, c-1)):
                if 0 &lt;= nr &lt; m and 0 &lt;= nc &lt; n and parent[nr * n + nc] != -1:
                    a, b = find(cell), find(nr * n + nc)
                    if a != b:
                        parent[a] = b
                        islands -= 1
        answer.append(islands)
    return answer</code></pre>
<ul>
  <li>A new cell is one more island. Each neighbour on a different island is one merge, and one fewer island.</li>
  <li>Find again after every union. A cell whose two neighbours are already on the same island, like the last cell of a ring, must subtract one only once.</li>
  <li>Path halving (<code>parent[i] = parent[parent[i]]</code>) keeps the trees flat. Add union by rank or size for the textbook bound: O(k * &alpha;(mn)), close to O(1) per addition.</li>
</ul>

<h3>Level 4: one key per shape</h3>
<p>Measure every island from the first cell the row by row scan meets. A
slide keeps the scan order of the cells, so a copy of the same shape is met
first at the matching cell and gives the same set of offsets, wherever it
sits. A turned or flipped copy gives a different set. So put each island's
offsets in a set of shapes and count the set.</p>
<pre><code>def numDistinctIslands(self, grid):
    shapes = set()
    for r in range(len(grid)):
        for c in range(len(grid[0])):
            if grid[r][c] == 1:
                cells = flood(grid, r, c, 1, 0)   # the BFS from level 1, returning the cells
                shapes.add(frozenset((x - r, y - c) for x, y in cells))
    return len(shapes)</code></pre>
<p>The only change to the flood fill is that it hands back the cells it
sank, and level 2 takes the length of that list. Each cell is visited once
and becomes one offset, so this is O(m * n) time, plus hashing the keys, and
O(m * n) space.</p>
<p>Another common key is the path the fill takes, one letter per move. It
only works with a mark for every step back. Without them, a column of three
with a cell beside its bottom and a column of three with a cell beside its
middle write the same letters. A hidden case holds that pair.</p>

<h3>Complexity</h3>
<ul>
  <li>Levels 1 and 2: O(m * n) time, O(m * n) extra space in the worst case for the queue or stack.</li>
  <li>Level 3: O(m * n + k * &alpha;(mn)) time with both union find tricks, O(m * n) space.</li>
  <li>Level 4: O(m * n) time and space.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Marking a cell as seen when it is popped instead of when it is pushed. The answer is still right, but a cell can sit in the queue up to four times, and on a big grid that is slow.</li>
  <li>Recursive DFS in Python on a large all-land grid: <code>RecursionError</code>. Raising the limit with <code>sys.setrecursionlimit</code> trades it for a crashed interpreter.</li>
  <li>Comparing against the number <code>1</code> on the character grid of level 1, or against <code>"1"</code> on the integer grid of level 2.</li>
  <li><code>queue.shift()</code> in JavaScript, which is O(n). Walk a head index instead.</li>
  <li>Level 3: indexing a cell as <code>r * m + c</code> instead of <code>r * n + c</code>. It only breaks on grids that are not square.</li>
  <li>Level 3: counting a repeated position as a new island.</li>
  <li>Level 4: a key made of height, width and cell count. Two different shapes can share all three.</li>
  <li>Level 4: a path key with no mark for the steps back, as above.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>The grid does not fit in memory.</strong> Read it a row at a time and union the current row with the one above, keeping only two rows of labels. That is how connected components are labelled in images, and the kind of "data bigger than one machine" turn an Azure Storage interviewer likes.</li>
  <li><strong>The grid is split across machines.</strong> Count islands per tile, then merge the islands that touch along the tile borders with a union find over border labels.</li>
  <li><strong>Turns and flips count as the same shape</strong> (LeetCode 711). Build all eight turned and flipped versions of an island, slide each so its smallest cell sits at (0, 0), sort the cells, and keep the smallest of the eight as the key.</li>
  <li><strong>Land can also turn back into water.</strong> Union find cannot split a set. Recount the one island the cell was on, or process the operations in reverse so removals become additions.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./microsoft-number-of-islands.tests.json').then((module) => module.default as TestCase[]),
}
