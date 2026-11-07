import type { Problem, TestCase } from '../types'
import referencePython from './leaderboard.reference.py?raw'
import runnerPython from './leaderboard.runner.py?raw'
import starterPython from './leaderboard.starter.py?raw'

const description = `
<h3>The idea</h3>
<p>A game keeps a scoreboard. Each time a player scores, their points go on top
of a running <strong>total</strong>. You build the board that keeps those
totals and answers questions about the best players.</p>

<p>This problem has two parts, like the real interview. Part 1 is the basic
board. Part 2 is the follow-up the interviewer asks next, and it opens once
Part 1 passes.</p>

<pre><code>class Leaderboard:
    def __init__(self)
    def add_score(self, player, points) -&gt; int
    def top(self, k) -&gt; int
    def reset(self, player) -&gt; None</code></pre>

<h3>Who is on the board</h3>
<ul>
  <li>A new board is empty.</li>
  <li>A player joins the board with their first <code>add_score</code> call.</li>
  <li>They stay on it until they are reset.</li>
</ul>

<h3>Rules for every part</h3>
<ul>
  <li>Player names are non-empty strings with no spaces.</li>
  <li><code>points</code> is an integer from 1 to 1,000.</li>
  <li><code>k</code> is an integer, 1 or more.</li>
  <li>At most 1,000 players are on the board at once.</li>
  <li>The tests check every value a method returns.</li>
</ul>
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
    'Derive places from the data instead of storing them',
    'Make every query agree on what removal means',
  ],
  summary:
    'Keep running totals per player and sum the top k, then rank players so that equal totals share a place.',
  description,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'Keep the totals',
      goal: 'add_score, top and reset',
      description: 'Add points to running totals, sum the best totals, take a player off.',
      statement: `
<h3>Part 1: keep the totals</h3>
<p>Build the board.</p>

<h3>add_score(player, points)</h3>
<p>Add <code>points</code> to the player's total. Return the new total.</p>
<ul>
  <li>A player who is not on the board starts from 0. So their first call returns <code>points</code>.</li>
</ul>

<h3>top(k)</h3>
<p>Return the sum of the <code>k</code> highest totals on the board.</p>
<ul>
  <li>If fewer than <code>k</code> players are on the board, add up all of them.</li>
  <li>An empty board returns <code>0</code>.</li>
  <li>Equal totals count one by one. With totals 50, 30, 30 and 10,
  <code>top(2)</code> is <code>80</code> and <code>top(3)</code> is <code>110</code>.</li>
</ul>

<h3>reset(player)</h3>
<p>Take the player off the board. Return nothing.</p>
<ul>
  <li>Their total is gone, so <code>top</code> no longer counts it.</li>
  <li>A later <code>add_score</code> puts them back on, starting from 0.</li>
  <li>Resetting a player who is not on the board does nothing.</li>
</ul>

<h3>Example</h3>
<pre><code>board = Leaderboard()
board.add_score('alice', 50)  # 50
board.add_score('bob', 30)    # 30
board.add_score('alice', 10)  # 60
board.top(1)                  # 60
board.top(5)                  # 90, there are only two players
board.reset('alice')
board.top(1)                  # 30
board.add_score('alice', 5)   # 5, she starts again from 0</code></pre>
`,
    },
    {
      level: 2,
      minutes: 10,
      title: 'Ranks',
      goal: 'Rank one player, with ties sharing a place',
      description: 'The follow-up: one more method that says where a player stands.',
      statement: `
<h3>Part 2: ranks</h3>
<p>The interviewer's follow-up: "Players want to know where they stand. Add a
method that returns one player's rank."</p>

<pre><code>    def rank(self, player) -&gt; int | None</code></pre>

<h3>What changes</h3>
<ul>
  <li><code>rank(player)</code> returns the player's place. The highest total is rank 1.</li>
  <li>A player's rank is 1 plus the number of players with a
  <strong>strictly higher</strong> total.</li>
  <li>So equal totals share a rank, and the next rank skips the shared places.
  Totals 50, 30, 30 and 10 give ranks 1, 2, 2 and 4, not 1, 2, 3 and 4.</li>
  <li>A player who is not on the board has no rank. That is a player never
  added, or one reset and not added again. Return <code>None</code>.</li>
  <li>A reset player does not count in anyone else's rank either.</li>
  <li><code>add_score</code>, <code>top</code> and <code>reset</code> do not change.</li>
</ul>

<h3>Why this is harder</h3>
<p><code>top</code> only needed the biggest numbers. It never cared who owned
them. <code>rank</code> asks about one named player, and two shortcuts that
passed Part 1 now fail.</p>
<ul>
  <li>If <code>reset</code> stored 0 instead of removing the player,
  <code>top</code> never noticed, because a 0 adds nothing. <code>rank</code>
  notices: a reset player must have no rank, not last place.</li>
  <li>Sorting the totals and returning the player's position gives two players
  on 30 two different ranks.</li>
</ul>

<h3>Example</h3>
<pre><code>board = Leaderboard()
board.add_score('alice', 50)  # 50
board.add_score('bob', 30)    # 30
board.add_score('cara', 30)   # 30
board.add_score('dan', 10)    # 10
board.rank('bob')             # 2
board.rank('dan')             # 4, two players share rank 2
board.top(2)                  # 80
board.reset('alice')
board.rank('alice')           # None
board.top(5)                  # 70</code></pre>
`,
    },
  ],
  hints: [
    'A dict from player to total is the whole board. Every method reads or writes it.',
    '`heapq.nlargest(k, totals)` returns fewer than k items on a small board, so `top` needs no special case. Sorting all the totals is also fine at 1,000 players.',
    'Let reset delete the player from the dict. Then "on the board" simply means "in the dict".',
    'Part 2: a rank is 1 plus the number of players with a strictly higher total. Count them in one pass instead of sorting.',
    'Part 2: a player missing from the dict has no rank. If reset only set the total to 0, this is where it shows.',
  ],
  editorial: `
<h3>Part 1: one dict holds the board</h3>
<p>The board is a map from player to total. <code>add_score</code> reads and
writes one entry. <code>reset</code> deletes one. <code>top</code> asks for the
k biggest values and adds them up.</p>

<pre><code>def add_score(self, player, points):
    total = self._totals.get(player, 0) + points
    self._totals[player] = total
    return total

def top(self, k):
    return sum(heapq.nlargest(k, self._totals.values()))</code></pre>

<ul>
  <li><code>heapq.nlargest</code> returns fewer than k items when the board is
  small, so an empty board gives <code>sum([])</code>, which is 0. No special case.</li>
  <li>Deleting the key in <code>reset</code>, rather than storing 0, keeps one
  meaning for "on the board": the player is in the dict. Part 1 cannot tell the
  two apart, but Part 2 can.</li>
  <li><code>add_score</code> and <code>reset</code> are O(1) on average.
  <code>top(k)</code> is O(n log k) for n players.</li>
</ul>

<h3>Part 2: a rank is a count, not a position</h3>
<pre><code>def rank(self, player):
    total = self._totals.get(player)
    if total is None:
        return None
    ahead = sum(1 for other in self._totals.values() if other &gt; total)
    return ahead + 1</code></pre>

<ul>
  <li>Counting the players strictly ahead gives shared ranks for ties and skips
  the right number of places after them, with no special case.</li>
  <li>Sorting the totals and taking the player's index is the usual mistake. It
  gives two players on 30 different ranks, and merging ties by walking the
  sorted list is longer and easier to get wrong.</li>
  <li>A player who was reset is not in the dict, so <code>rank</code> returns
  <code>None</code> for them and nobody else counts them. If reset had stored
  0, the reset player would get last place instead.</li>
  <li><code>rank</code> is O(n), one pass over the totals. That is fine at 1,000 players.</li>
</ul>

<h3>What else they might ask</h3>
<ul>
  <li><strong>Millions of players.</strong> Keep the totals in a sorted
  structure as well, so a rank is a binary search. Every <code>add_score</code>
  then has to move the player inside it, and the dict and the sorted structure
  must stay in step.</li>
  <li><strong>Break ties by time.</strong> Store when each player reached their
  current total and compare on that second, so ties no longer share a rank.</li>
  <li><strong>Return names, not a sum.</strong> <code>top</code> returns the k
  best players in order. Now the order of tied players inside the top k is part
  of the answer.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./leaderboard.tests.json').then((module) => module.default as TestCase[]),
}
