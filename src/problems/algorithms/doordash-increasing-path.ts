import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './doordash-increasing-path.leetcode.json'
import referenceJavaScript from './doordash-increasing-path.reference.js?raw'
import referencePython from './doordash-increasing-path.reference.py?raw'
import starterJavaScript from './doordash-increasing-path.starter.js?raw'
import starterPython from './doordash-increasing-path.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>A delivery zone is a grid of city blocks, and <code>matrix[r][c]</code> is
how many orders block <code>[r, c]</code> placed today. A dasher plans a
route that moves between blocks that share a side (up, down, left or right,
never diagonally), and every block on the route must have strictly more
orders than the block before it. A route never needs to revisit a block,
because the counts only go up.</p>
<p>Each level adds one method to <code>class Solution</code> in Python, or
one function in JavaScript.</p>
`

const source = `
<p>LeetCode 329, Longest Increasing Path in a Matrix. A DoorDash Software
Developer Intern candidate in Canada who accepted an offer listed it as
their interview question on
<a href="https://www.glassdoor.com/Interview/DoorDash-Interview-E813073-RVW81232669.htm" target="_blank" rel="noreferrer">Glassdoor</a>
in October 2023, from two back to back interviews that mixed behavioral
questions with coding, and no online assessment.
An E4 candidate who passed their phone screen in May 2025 wrote on
<a href="https://leetcode.com/discuss/post/6765958/" target="_blank" rel="noreferrer">LeetCode Discuss</a>
that they got the same problem told as a story about dashers, then a
follow-up asking for the path itself. That follow-up is level 2.</p>
<p>The dasher story here is reconstructed, since the post does not give the
reworded text. The tie rule at level 2 is not from the report either; ask
the interviewer which route they want when several are equally long.</p>
`

export const doordashIncreasingPath: Problem = {
  slug: 'doordash-increasing-path',
  title: 'Longest Rising Route',
  difficulty: 'Hard',
  budgetMinutes: 45,
  companies: ['doordash'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Dynamic programming', 'Depth first search', 'Topological order', 'Grids'],
  oopFocus: [
    'See that a strictly rising route cannot loop, so no visited set is needed',
    'Store the answer per starting cell so each cell is solved once',
    'Rebuild the route from the stored lengths instead of storing every route',
  ],
  summary:
    'The longest route through a grid whose values strictly rise at every step (LeetCode 329), then the route itself, as asked in a DoorDash intern loop and an E4 phone screen.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 25,
      title: 'Longest route',
      goal: 'Memoise the longest route from each cell',
      description: 'LeetCode 329: the number of blocks on the longest rising route.',
      statement: `
<p>Return the number of blocks on the longest rising route. A single block
is a route of length 1.</p>
<ul>
  <li>Each step goes to a block that shares a side with the current one.</li>
  <li>Each block on the route has strictly more orders than the one before. Equal counts do not continue a route.</li>
</ul>
<p>Write <code>longestIncreasingPath(matrix)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= rows, cols &lt;= 200</code></li>
  <li><code>-2<sup>31</sup> &lt;= matrix[r][c] &lt;= 2<sup>31</sup> - 1</code></li>
</ul>
<p><strong>Follow-up:</strong> trying every route from every block is
exponential. A hidden case is a 60 x 60 grid where every value is
<code>row + col</code>, which has an astronomical number of rising routes.
Can you do it in O(rows * cols)?</p>
`,
    },
    {
      level: 2,
      minutes: 20,
      title: 'Return the route',
      goal: 'Walk the stored lengths back into a route',
      description: 'The E4 follow-up: return the route, not just its length.',
      statement: `
<p>Return a longest rising route itself, as a list of
<code>[row, col]</code> blocks from the fewest orders to the most.</p>
<p>When several routes are equally long, return the one that comes first
when routes are compared block by block: compare the first blocks, by row
and then by column, and if they are the same compare the second blocks, and
so on.</p>
<p>Write <code>longestIncreasingRoute(matrix)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong> the same as level 1.</p>
<p><strong>Follow-up:</strong> storing a whole route for every block costs
O((rows * cols)<sup>2</sup>) memory in the worst case. Can you rebuild the
route from the level 1 numbers alone?</p>
`,
    },
  ],
  hints: [
    'A route only ever moves to a bigger value, so it can never come back to a block. You do not need a visited set.',
    'Let longest(r, c) be the length of the longest rising route that starts at [r, c]. It is 1 plus the largest longest() of a higher neighbour, or 1 if no neighbour is higher.',
    'Compute each longest(r, c) once and store it. A DFS with a memo table, or a loop over the blocks from the highest value down, both work.',
    'The answer to level 1 is the largest longest(r, c) over all blocks.',
    'Level 2: start at the first block, row by row, whose longest() equals the answer.',
    'From a block with longest() = L, the next block is a higher neighbour with longest() = L - 1. Check the neighbours in order up, left, right, down: that is also row and column order, so the first match is the one the tie rule wants.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Diagonals?</strong> No, four directions.</li>
  <li><strong>Strictly increasing?</strong> Yes. Equal neighbours do not extend a route. Asking this shows you noticed it is what makes the problem easy to memoise.</li>
  <li><strong>Path length in blocks or steps?</strong> Blocks: one block alone is 1.</li>
  <li><strong>Which route if several tie?</strong> Not in the report. Ask, and state the rule you pick before level 2.</li>
</ul>

<h3>Level 1: memoised DFS</h3>
<pre><code>def longestIncreasingPath(self, matrix):
    rows, cols = len(matrix), len(matrix[0])
    @cache
    def longest(r, c):
        best = 1
        for nr, nc in ((r - 1, c), (r, c - 1), (r, c + 1), (r + 1, c)):
            if 0 &lt;= nr &lt; rows and 0 &lt;= nc &lt; cols and matrix[nr][nc] &gt; matrix[r][c]:
                best = max(best, 1 + longest(nr, nc))
        return best
    return max(longest(r, c) for r in range(rows) for c in range(cols))</code></pre>
<p>Draw an edge from each block to every higher neighbour. Because values
strictly rise along an edge, there is no cycle: the grid is a directed
acyclic graph, and the question is its longest path. On a DAG,
"longest route from here" depends only on the answers for the next blocks,
so each block is solved once and reused. That is what turns the exponential
search into O(rows * cols).</p>
<p>A visited set is not needed and is actually wrong here: it would stop a
second route from reusing a block that an earlier search already went
through.</p>

<h3>The same thing without recursion</h3>
<p>A route through every block of a 200 x 200 grid is 40,000 deep, far past
Python's default recursion limit of 1,000. Sort the blocks by value from
high to low and fill the table in that order instead. When a block is
processed, every higher neighbour already has its final answer:</p>
<pre><code>longest = [[1] * cols for _ in range(rows)]
for value, r, c in sorted(((matrix[r][c], r, c) for r in range(rows) for c in range(cols)), reverse=True):
    for nr, nc in neighbours(r, c):
        if matrix[nr][nc] &gt; value:
            longest[r][c] = max(longest[r][c], longest[nr][nc] + 1)</code></pre>
<p>That is O(rows * cols * log) for the sort. Kahn's algorithm (peel off the
blocks with no lower neighbour, layer by layer, and count the layers) gets
O(rows * cols) and also avoids recursion. The hidden cases here keep routes
short enough for a memoised DFS, but say this out loud in the interview.</p>

<h3>Level 2: rebuild the route from the table</h3>
<pre><code>best = max(map(max, longest))
r, c = next((r, c) for r in range(rows) for c in range(cols) if longest[r][c] == best)
route = [[r, c]]
while longest[r][c] &gt; 1:
    for nr, nc in ((r - 1, c), (r, c - 1), (r, c + 1), (r + 1, c)):   # row, col order
        if on_map(nr, nc) and matrix[nr][nc] &gt; matrix[r][c] and longest[nr][nc] == longest[r][c] - 1:
            r, c = nr, nc
            break
    route.append([r, c])</code></pre>
<p>A block with <code>longest = L</code> always has a higher neighbour with
<code>longest = L - 1</code>; that is how L was computed. Following those
links from the best start spells out a longest route, with no extra memory
beyond the table.</p>
<p>Why the greedy choice gives the tie rule's route: two routes that agree
on their first i blocks and differ at block i + 1 are ordered by that block.
So the best route must start at the first block that can start a longest
route, and from each block it must step to the first neighbour that can
still finish one. Checking up, left, right, down is exactly row and column
order for the four neighbours.</p>

<h3>Complexity</h3>
<ul>
  <li>Level 1: O(rows * cols) with the memo (O(rows * cols * log) with the sort), O(rows * cols) space.</li>
  <li>Level 2: the same, plus O(route length) to walk it back.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>DFS without a memo. Correct on the samples, exponential on the gradient grid.</li>
  <li>A visited set shared across starts, which blocks valid routes.</li>
  <li>Allowing equal neighbours, which creates cycles and wrong answers.</li>
  <li>Level 2: storing a route per block. It works, and costs quadratic memory and time on the long hidden routes.</li>
  <li>Level 2: checking neighbours in down, up, right, left order, which returns a valid longest route but not the first one.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Diagonal moves allowed.</strong> Eight neighbours, nothing else changes.</li>
  <li><strong>Non-decreasing routes.</strong> Equal values now create cycles. Merge equal neighbours into one component first, then it is a longest path in the DAG of components.</li>
  <li><strong>The grid updates during the day.</strong> One changed block can change the answers of every block that can reach it, so recompute only those, in reverse topological order.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./doordash-increasing-path.tests.json').then((module) => module.default as TestCase[]),
}
