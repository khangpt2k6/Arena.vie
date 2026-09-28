import type { Problem, TestCase } from '../types'
import referencePython from './leaderboard.reference.py?raw'
import runnerPython from './leaderboard.runner.py?raw'
import starterPython from './leaderboard.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Implement a leaderboard that keeps a running total of points for each player and ranks the players by total.</p>

<p>Implement the following class:</p>

<pre><code>class Leaderboard:
    def __init__(self)
    def add_score(self, player, points) -&gt; int
    def top(self, k) -&gt; int
    def reset(self, player) -&gt; None
    def rank(self, player) -&gt; int | None</code></pre>

<h3>The board</h3>
<ul>
  <li><code>Leaderboard()</code> creates an empty board.</li>
  <li>A player is on the board after their first <code>add_score</code> call, until they are reset.</li>
  <li>A player who is not on the board has no total and no rank.</li>
</ul>

<h3>Ranking</h3>
<ul>
  <li>Higher totals rank first. The highest total has rank 1.</li>
  <li>A player's rank is 1 plus the number of players on the board with a strictly higher total.</li>
  <li>Players with equal totals therefore share the best rank among them, and the next rank skips the shared places. Totals 50, 30, 30, 10 give ranks 1, 2, 2, 4.</li>
</ul>

<h3>Leaderboard.add_score(player, points)</h3>
<p>Add <code>points</code> to the player's total and return the new total.</p>
<p>Requirements:</p>
<ul>
  <li>If the player is not on the board, add them with a total of 0 first. The call returns <code>points</code>.</li>
  <li>If the player is on the board, add <code>points</code> to their current total.</li>
</ul>

<h3>Leaderboard.top(k)</h3>
<p>Return the sum of the <code>k</code> highest totals on the board.</p>
<p>Requirements:</p>
<ul>
  <li>If fewer than <code>k</code> players are on the board, return the sum of all their totals.</li>
  <li>An empty board returns <code>0</code>.</li>
  <li>Equal totals count separately. With totals 50, 30, 30, 10, <code>top(2)</code> returns <code>80</code> and <code>top(3)</code> returns <code>110</code>.</li>
</ul>

<h3>Leaderboard.reset(player)</h3>
<p>Set the player's total back to 0 and take them off the board. Returns <code>None</code>.</p>
<p>Requirements:</p>
<ul>
  <li>After a reset, <code>rank(player)</code> returns <code>None</code>.</li>
  <li>A reset player is not counted in <code>top</code> or in any other player's rank.</li>
  <li>A later <code>add_score</code> for the player puts them back on the board, starting from 0.</li>
  <li>Resetting a player who is not on the board changes nothing.</li>
</ul>

<h3>Leaderboard.rank(player)</h3>
<p>Return the player's 1 based rank, following the Ranking rules, or <code>None</code> if the player is not on the board.</p>
<p>Requirements:</p>
<ul>
  <li>A player who was never added returns <code>None</code>.</li>
  <li>A player who was reset and not added again returns <code>None</code>.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li>Player names are non-empty strings with no spaces.</li>
  <li><code>points</code> is an integer from 1 to 1,000.</li>
  <li><code>k</code> is an integer, 1 or more.</li>
  <li>At most 1,000 players are on the board at once.</li>
</ul>

<h3>Important</h3>
<p>The tests check the return value of every <code>add_score</code>, <code>top</code> and <code>rank</code> call.</p>
<p>Taking a player's position in a sorted list of totals gives ranks 1, 2, 3, 4 for totals 50, 30, 30, 10. The expected ranks are 1, 2, 2, 4.</p>

<h3>Example</h3>
<pre><code>board = Leaderboard()
board.add_score('alice', 50)  # 50
board.add_score('bob', 30)    # 30
board.add_score('cara', 30)   # 30
board.add_score('dan', 10)    # 10
board.rank('bob')             # 2
board.rank('dan')             # 4
board.top(2)                  # 80
board.reset('alice')
board.rank('alice')           # None
board.top(5)                  # 70</code></pre>
`

export const leaderboard: Problem = {
  slug: 'leaderboard',
  title: 'Leaderboard',
  difficulty: 'Easy',
  budgetMinutes: 25,
  category: 'classic',
  group: 'modelling',
  topics: ['Modelling', 'Hash map', 'Ranking'],
  oopFocus: [
    'One private dict as the single source of truth',
    'Derive rank from the data instead of storing it',
    'Make every query agree on what removal means',
  ],
  summary:
    'Keep running totals per player, sum the top k, and rank players so that equal totals share a place.',
  description,
  levels: [],
  hints: [
    'A dict from player to total is the whole board. Every method reads or writes it.',
    'Reset should delete the player, not store 0. A player kept at 0 would still get a rank.',
    'A rank is 1 plus the number of players with a strictly higher total. Count them instead of sorting.',
    '`heapq.nlargest(k, totals)` returns fewer than k items on a small board, so `top` needs no special case.',
  ],
  editorial: `
<h3>One dict holds the board</h3>
<p>The board is a map from player to total. <code>add_score</code> reads and writes one entry and <code>reset</code> deletes one. Deleting the key, rather than setting it to 0, is what makes <code>rank</code> return <code>None</code> afterwards and keeps the player out of everyone else's rank.</p>

<h3>A rank is a count, not a position</h3>
<pre><code>def rank(self, player):
    total = self._totals.get(player)
    if total is None:
        return None
    ahead = sum(1 for other in self._totals.values() if other &gt; total)
    return ahead + 1</code></pre>
<p>Counting the players strictly ahead gives shared ranks for ties and skips the right number of places after them, with no special case. Sorting the totals and taking the player's index is the usual mistake: it gives two players on 30 different ranks, and fixing that by walking the sorted list to merge ties is longer and easier to get wrong.</p>

<h3>Complexity</h3>
<ul>
  <li><code>add_score</code> and <code>reset</code>: O(1) on average, one dict operation.</li>
  <li><code>top(k)</code>: O(n log k) with <code>heapq.nlargest</code>. Sorting all n totals is O(n log n), which is also fine at 1,000 players.</li>
  <li><code>rank</code>: O(n), one pass over the totals.</li>
</ul>

<h3>Follow-ups</h3>
<ul>
  <li><strong>Millions of players.</strong> Keep the totals in a sorted structure as well, so a rank is a binary search. Every <code>add_score</code> then has to move the player inside it, and the dict and the sorted structure must stay in step.</li>
  <li><strong>Break ties by time.</strong> Store when each player reached their current total and compare on that second.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./leaderboard.tests.json').then((module) => module.default as TestCase[]),
}
