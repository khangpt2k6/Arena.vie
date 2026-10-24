import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './intuit-dungeon-game.leetcode.json'
import referenceJavaScript from './intuit-dungeon-game.reference.js?raw'
import referencePython from './intuit-dungeon-game.reference.py?raw'
import starterJavaScript from './intuit-dungeon-game.starter.js?raw'
import starterPython from './intuit-dungeon-game.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>A grid game has <code>m</code> rows and <code>n</code> columns of cells.
The player starts in the top-left cell and wins on reaching the bottom-right
cell. Each step goes one cell to the right or one cell down, nothing
else.</p>
<p>Every cell holds a number that is added to the player's health on
entering it: a trap is negative, a potion is positive, and 0 changes
nothing. The start cell and the goal cell count too.</p>
<p>Health has to stay at least 1 at every moment. As soon as it reaches 0
the game is lost. Return the least starting health that still lets the
player win, assuming they pick the best route.</p>
<p>Write <code>calculateMinimumHP(dungeon)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= m, n &lt;= 200</code></li>
  <li><code>-1000 &lt;= dungeon[i][j] &lt;= 1000</code></li>
</ul>
<p><strong>Follow-up:</strong> a 100 x 100 dungeon already has about
10<sup>58</sup> paths, and hidden cases are that big. Can you do it in
O(m &middot; n) time with one row of extra memory?</p>
`

const source = `
<p>LeetCode 174, Dungeon Game. An Intuit SWE intern candidate from an Indian
campus drive
<a href="https://leetcode.com/discuss/post/8502025/intuit-swe-intern-2026-oncampus-intervie-keaj/" target="_blank" rel="noreferrer">wrote on LeetCode</a>
on 4 September 2026 that the online assessment was proctored on Glider
with four questions, easy to hard: a prefix sum, find the median of a data
stream, Alien Dictionary, and a grid where each cell adds or removes
health, asking for the least starting health that gets from the top-left to
the bottom-right. They solved it with binary search on the answer plus BFS,
and passed every case.</p>
<p>A second
<a href="https://leetcode.com/discuss/post/8428105/intuit-oa-questions-on-campus-by-ishowco-m7cr/" target="_blank" rel="noreferrer">LeetCode post</a>
from 29 July 2026 lists the same four on-campus OA questions in 90 minutes,
naming this one as LeetCode 174 with the rule that health must never drop
below 1. The intern post only says health must not go negative; this page
uses the stricter rule, where 0 already loses.</p>
<p>Both reports are India campus intern OAs, not US ones. The US intern
reports from 2024 to 2026 describe an OA too, but none of them names a
dynamic programming question.</p>
`

export const intuitDungeonGame: Problem = {
  slug: 'intuit-dungeon-game',
  title: 'Dungeon Game',
  difficulty: 'Hard',
  budgetMinutes: 45,
  companies: ['intuit'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Dynamic programming', 'Grid', 'Binary search'],
  oopFocus: [
    'Pick the direction of the DP so each state depends only on what is already known',
    'Clamp at 1 so a potion later cannot pay for dying earlier',
    'Keep one row instead of the full table',
  ],
  summary:
    'The least starting health that gets a player from the top-left to the bottom-right of a grid of traps and potions, alive the whole way.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [],
  hints: [
    'Try the forward DP first and find where it breaks. Two numbers matter at each cell, the health you have and the lowest you ever had, and the best path for one is not the best for the other.',
    'Go backwards instead. Let need[i][j] be the least health the player must have on entering cell (i, j) to finish alive from there.',
    'In the goal cell, the player needs enough to survive that cell: need = max(1, 1 - dungeon[m-1][n-1]).',
    'Anywhere else, take the easier of right and down, then pay for this cell: need[i][j] = max(1, min(need[i+1][j], need[i][j+1]) - dungeon[i][j]).',
    'The max(1, ...) matters. A cell with a big potion can make the formula say 0 or less, but the player still has to be alive on the way in.',
    'You only ever read the row below, so one array of n + 1 values filled right to left is enough.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Is 0 health alive?</strong> Here it is not: health must stay at least 1. The intern report only rules out negative health, which would allow 0. Ask; it shifts every answer by one.</li>
  <li><strong>Does the first cell count?</strong> Yes. A trap in the start cell hits before the first step.</li>
  <li><strong>Does the goal cell count?</strong> Yes, and a trap there can be the lowest point of the whole path.</li>
  <li><strong>Moves?</strong> Right and down only. With all four directions this becomes a shortest path problem.</li>
</ul>

<h3>Why the forward DP fails</h3>
<p>Going forward, a cell's best state is two numbers: the health in hand and
the lowest point so far. One path can be richer now and have dipped lower
earlier, and neither dominates. In the third example, right, right, down
ends with the most health but dips to -5; down, right, right ends poorer and
never goes below -3. Keeping one number per cell picks the wrong one.</p>

<h3>Backwards DP</h3>
<p>Going backwards, one number is enough: <code>need[i][j]</code>, the least
health on entering cell <code>(i, j)</code> that still finishes alive. The
future from a cell does not depend on how the player got there.</p>
<pre><code>def calculateMinimumHP(self, dungeon):
    m, n = len(dungeon), len(dungeon[0])
    need = [float("inf")] * (n + 1)
    need[n - 1] = 1                     # "below" the goal
    for i in range(m - 1, -1, -1):
        for j in range(n - 1, -1, -1):
            need[j] = max(1, min(need[j], need[j + 1]) - dungeon[i][j])
    return need[0]</code></pre>
<p>Setting <code>need[n - 1] = 1</code> before the last row stands for "after
the goal cell the player only has to be alive". Every other out-of-grid cell is
infinite, so the min never picks it.</p>

<h3>Binary search plus BFS, the intern's answer</h3>
<p>If the player survives starting with <code>h</code>, they survive with
anything more, so the answer can be binary searched over 1 to about
<code>1000 &middot; (m + n) + 1</code>. For a fixed <code>h</code>, walk the
grid forward keeping the best health reachable in each cell (a plain max DP,
or a BFS that only enters cells where health stays above 0). That is
O(m &middot; n &middot; log(answer)), which also passes, but it is longer to
write and the backwards DP is what an interviewer expects to discuss.</p>

<h3>Complexity</h3>
<ul>
  <li>Time O(m &middot; n).</li>
  <li>Space O(n) for one row, or O(m &middot; n) for the full table.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Leaving out <code>max(1, ...)</code>, which returns 0 or a negative number when there is a potion.</li>
  <li>Returning <code>1 - min path sum</code>. The worst moment can come in the middle of a path, not at the end.</li>
  <li>Forgetting the start cell's own value, or the goal cell's.</li>
  <li>Plain recursion over both moves without memo: 2<sup>m + n</sup> calls.</li>
</ul>

<h3>Follow-ups</h3>
<ul>
  <li><strong>Return the path.</strong> Keep the table and walk forward from (0, 0), stepping toward the neighbour with the smaller <code>need</code>.</li>
  <li><strong>Four directions.</strong> Binary search on <code>h</code> with a BFS that stays above 0, or a Dijkstra-like search on the lowest point reached.</li>
  <li><strong>Minimum path sum</strong> (LeetCode 64) and <strong>cherry pickup</strong> (LeetCode 741) are the grid DPs this one is usually compared with.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./intuit-dungeon-game.tests.json').then((module) => module.default as TestCase[]),
}
