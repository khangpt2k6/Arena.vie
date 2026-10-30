import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './tesla-solar-panel-fit.leetcode.json'
import referenceJavaScript from './tesla-solar-panel-fit.reference.js?raw'
import referencePython from './tesla-solar-panel-fit.reference.py?raw'
import starterJavaScript from './tesla-solar-panel-fit.starter.js?raw'
import starterPython from './tesla-solar-panel-fit.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>You are given a roof as a grid. <code>grid[r][c]</code> is <code>0</code>
if the cell is <strong>free</strong> and <code>1</code> if something blocks it
(a vent, a chimney, a skylight). A solar <strong>panel</strong> is a
rectangle of whole cells, placed along the grid lines. It may only cover free
cells.</p>
<p>Implement the following methods in the provided <code>Solution</code> class
(top-level functions in JavaScript). Each level adds one method.</p>
<p>Level 1 places a panel of a given size. Levels 2 and 3 ask for the largest
panel the roof can take: LeetCode 221 (Maximal Square) and LeetCode 85
(Maximal Rectangle), with 0 as the free cell.</p>
`

const source = `
<p>The
<a href="https://www.1point3acres.com/interview/problems/company/tesla" target="_blank" rel="noreferrer">1point3acres Tesla question bank</a>
lists "solar panel placement grid" as a Software Engineer phone screen
question, reported once on 31 October 2025, tagged grid, prefix sum and
medium. Its
<a href="https://www.1point3acres.com/interview/problems/041c06ba-c25c-4f6a-88b2-f9e10798cbfd" target="_blank" rel="noreferrer">problem page</a>,
taken from a Tesla phone screen post of the same date, sums it up: a grid
of free and blocked cells, a panel of given height and width, and the first
place it fits. The rest of the post is locked. That page's inputs are hidden
cases at level 1, and the visible samples are new. Its expected outputs are
not public, so returning <code>[row, col]</code> in row-major order, and
<code>[-1, -1]</code> when nothing fits, is this version's choice.</p>
<p>Levels 2 and 3 are not from the report. They are the natural follow-up
once a fixed size is placed: what is the largest panel this roof can take.</p>
`

export const teslaSolarPanelFit: Problem = {
  slug: 'tesla-solar-panel-fit',
  title: 'Solar Panel on a Roof Grid',
  difficulty: 'Medium',
  budgetMinutes: 30,
  companies: ['tesla'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Matrix', 'Prefix sums', 'Dynamic programming', 'Monotonic stack'],
  oopFocus: [
    'A 2D prefix sum counts the blocked cells of any window in O(1)',
    'The largest free square ending at a cell depends only on three neighbours',
    'Each row turns the grid into a histogram, and a stack finds its largest rectangle',
  ],
  summary:
    'Find the first spot a fixed size panel fits with a 2D prefix sum, then the largest free square, then the largest free rectangle.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'First fit',
      goal: 'A 2D prefix sum, so each window costs O(1)',
      description: 'The first position, in row-major order, where a height by width panel fits.',
      statement: `
<p>The panel is <code>height</code> rows tall and <code>width</code> columns
wide, and it cannot be rotated.</p>
<p>Implement <code>firstFit(grid, height, width)</code>. Return the first
<code>[row, col]</code> where the panel fits, or <code>[-1, -1]</code> if it
fits nowhere.</p>
<ul>
  <li>A panel with its top-left cell at <code>[row, col]</code> covers rows <code>row</code> to <code>row + height - 1</code> and columns <code>col</code> to <code>col + width - 1</code>.</li>
  <li>It <strong>fits</strong> if all of those cells are inside the roof and free.</li>
  <li>Try positions in row-major order: every column of row 0 from left to right, then row 1, and so on.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= rows, cols &lt;= 150</code></li>
  <li><code>grid[r][c]</code> is <code>0</code> or <code>1</code>.</li>
  <li><code>1 &lt;= height, width &lt;= 150</code>. The panel may be bigger than the roof.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case puts one blocker in every 50 by
50 window of a 120 by 120 roof. Can you check each position in O(1)
time?</p>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'Largest square',
      goal: 'One DP pass over the grid',
      description: 'LeetCode 221: the side of the largest square panel that fits anywhere.',
      statement: `
<p>Implement <code>largestSquare(grid)</code>. Return the side length of the
largest square panel that fits somewhere on the roof, or <code>0</code> if no
cell is free.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= rows, cols &lt;= 150</code></li>
</ul>
<p><strong>Follow-up:</strong> hidden cases include roofs that are almost all
free. Can you solve it in O(rows &times; cols) time?</p>
`,
    },
    {
      level: 3,
      minutes: 15,
      stretch: true,
      title: 'Largest rectangle',
      goal: 'A histogram per row and a monotonic stack',
      description: 'LeetCode 85: the area of the largest rectangular panel that fits.',
      statement: `
<p>Panels can now be any rectangle.</p>
<p>Implement <code>largestRectangle(grid)</code>. Return the largest area, in
cells, of a rectangle of free cells on the roof, or <code>0</code> if no cell
is free.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= rows, cols &lt;= 150</code></li>
</ul>
`,
    },
  ],
  hints: [
    'Level 1: build blocked[r][c], the number of blocked cells above and to the left of (r, c), with one extra row and column of zeros.',
    'The blocked cells inside a window are blocked[r+h][c+w] - blocked[r][c+w] - blocked[r+h][c] + blocked[r][c]. The panel fits when that is 0. Try windows in row-major order and return the first.',
    'Level 2: let side[r][c] be the largest free square whose bottom-right corner is (r, c). For a free cell it is 1 + min(side above, side to the left, side up-left).',
    'Level 3: walk the rows top to bottom, keeping heights[c], the number of free cells straight up from row r in column c. Each row is now a histogram.',
    'The largest rectangle in a histogram: keep a stack of bars with increasing height. When a lower bar arrives, pop; the popped bar spans from the bar below it on the stack to the current one.',
  ],
  editorial: `
<h3>Clarify first</h3>
<ul>
  <li><strong>What is "first"?</strong> Ask. Row-major order of the top-left corner is the usual reading. Some interviewers want the position closest to a corner, or any position.</li>
  <li><strong>Can the panel rotate?</strong> Not here. If it can, try both orientations and keep the earlier position.</li>
  <li><strong>What should "no fit" return?</strong> Here <code>[-1, -1]</code>. The report does not say.</li>
</ul>

<h3>Level 1: 2D prefix sum</h3>
<pre><code>blocked = [[0] * (cols + 1) for _ in range(rows + 1)]
for r in range(rows):
    for c in range(cols):
        blocked[r+1][c+1] = (grid[r][c] + blocked[r][c+1]
                             + blocked[r+1][c] - blocked[r][c])
for r in range(rows - height + 1):
    for c in range(cols - width + 1):
        if (blocked[r+height][c+width] - blocked[r][c+width]
                - blocked[r+height][c] + blocked[r][c]) == 0:
            return [r, c]
return [-1, -1]</code></pre>
<p>Inclusion and exclusion: the big rectangle, minus the strip above, minus
the strip to the left, plus the corner that was taken away twice. Building
the table is O(rows &times; cols), each window is O(1), so the whole thing is
O(rows &times; cols). If the panel is bigger than the roof, both loops run
zero times.</p>

<h3>Level 2: the square DP</h3>
<p>A free square of side k ending at (r, c) needs squares of side k - 1
ending at the cell above, the cell to the left, and the cell up-left. So
<code>side[r][c] = 1 + min(side[r-1][c], side[r][c-1], side[r-1][c-1])</code>
for a free cell and 0 for a blocked one. Keep only the previous row and you
need O(cols) memory.</p>

<h3>Level 3: histograms</h3>
<p>Fix the bottom row of the rectangle. Then <code>heights[c]</code>, the
run of free cells going up from that row, is a histogram, and the best
rectangle with that bottom row is the largest rectangle in it (LeetCode 84).
A stack of increasing bars finds it in O(cols): when bar c is lower than the
top of the stack, the top bar cannot reach further right, and its left limit
is the bar below it on the stack. Over all rows that is
O(rows &times; cols).</p>

<h3>Common traps</h3>
<ul>
  <li>Off by one in the prefix table. The extra row and column of zeros remove every special case at the edges.</li>
  <li>Swapping height and width. Height counts rows.</li>
  <li>Level 2: returning the area instead of the side.</li>
  <li>Level 3: forgetting to flush the stack at the end of each row. A sentinel bar of height 0 does it.</li>
</ul>

<h3>Follow-ups</h3>
<ul>
  <li><strong>Many panel sizes on the same roof.</strong> Build the prefix table once and answer each size from it.</li>
  <li><strong>Place as many panels as possible.</strong> Exact packing is hard. Greedy first fit, marking each placed panel as blocked, is the usual answer; say it is not optimal.</li>
  <li><strong>Count every position where it fits.</strong> The same loop, counting instead of returning.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./tesla-solar-panel-fit.tests.json').then((module) => module.default as TestCase[]),
}
