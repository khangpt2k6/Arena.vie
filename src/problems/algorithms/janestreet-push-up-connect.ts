import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './janestreet-push-up-connect.leetcode.json'
import referenceJavaScript from './janestreet-push-up-connect.reference.js?raw'
import referencePython from './janestreet-push-up-connect.reference.py?raw'
import starterJavaScript from './janestreet-push-up-connect.starter.js?raw'
import starterPython from './janestreet-push-up-connect.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Two players, <code>B</code> and <code>R</code>, drop discs into the
columns of a board. The game has one twist on Connect Four: a disc enters
its column at the <strong>bottom</strong>, and every disc already in that
column moves up one row. No other column changes.</p>
<ul>
  <li>Row 0 is the bottom row. A new disc always lands in row 0 of its column.</li>
  <li>The moves arrive as two inputs of the same length. <code>players</code> is a string with one letter per move, <code>'B'</code> or <code>'R'</code>, and <code>columns[i]</code> is the column of move <code>i</code>.</li>
  <li>Moves are played in the order given. The players do not have to take turns.</li>
</ul>
<p>Implement the following methods in the provided <code>Solution</code>
class (top-level functions in JavaScript). Each level adds one method.</p>
`

const source = `
<p>Jane Street says its interviews build one practical problem up in parts,
in a shared editor and in any language
(<a href="https://blog.janestreet.com/what-a-jane-street-dev-interview-is-like/" target="_blank" rel="noreferrer">its own write-up</a>,
February 2017). A game on a grid is the shape candidates report most.
PracHub lists several Jane Street software engineer questions about one
variant, a connect game where discs enter at the bottom and push the column
up:
<a href="https://prachub.com/coding-questions/implement-connect-four-with-bottom-push-up" target="_blank" rel="noreferrer">Implement Connect Four with bottom push-up</a>
(listed 6 September 2025: the board, the drop, the win check, then undo),
<a href="https://prachub.com/coding-questions/bottom-insertion-connect-game-detect-the-first-k-in-a-row-winner" target="_blank" rel="noreferrer">Bottom-Insertion Connect Game: Detect the First k-in-a-Row Winner</a>
(listed 6 November 2025 with an Intern tag, technical screen), and a third
titled First Winning Move in a Gravity Drop Game on an Unbounded Board
(7 August 2026). Two related board questions were listed on 24 and 25
November 2026, a Connect Four that returns the final board and a 3 by 3
tic-tac-toe with gravity. Only the November 2025 entry carries a level.
An r/csMajors
<a href="https://www.reddit.com/r/csMajors/comments/1sz0h2d/" target="_blank" rel="noreferrer">thread on the intern onsite</a>
(April 2026) also says to expect implementation heavy questions and game
logic, with clean modular code valued.</p>
<p>Level 1 is the board and the drop from the September 2025 write-up,
including the disc that a full column loses at the top. Levels 2 and 3
follow the intern tagged write-up: players B and R, <em>k</em> in a line
along a row or a column, diagonals not counted, both players able to win on
one move, and in level 3 a board with no edges and columns from
-10<sup>6</sup> to 10<sup>6</sup>. That write-up allows 5,000 moves, and the
limits here are smaller. It hands over the moves as (player, column) pairs.
Here they are a string and a list, so both languages get plain types. The
return shapes, the bounded middle level and every example are this
version's own.</p>
`

export const janestreetPushUpConnect: Problem = {
  slug: 'janestreet-push-up-connect',
  title: 'Push-Up Connect: the Board, Then the First Winner',
  difficulty: 'Medium',
  budgetMinutes: 50,
  companies: ['janestreet'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Simulation', 'Grid', 'Hash map', 'Game logic'],
  oopFocus: [
    'Store each column as its own stack so a push never touches the rest of the board',
    'After a move, check only the lines the move could have changed',
    'Key the columns by number so the same code runs on a board with no edges',
  ],
  summary:
    'A connect game where each disc enters at the bottom and lifts its column: return the final board, then the first move that gives a player k in a line, then the same on a board with no edges.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'The board',
      goal: 'Model a column so a push is cheap and the top can fall off',
      description: 'Play every move and return the final board.',
      statement: `
<p>Implement <code>finalBoard(rows, cols, players, columns)</code>. The
board has <code>rows</code> rows and <code>cols</code> columns, numbered
from 0. Play every move and return the final board.</p>
<ul>
  <li>If a column already holds <code>rows</code> discs, the push lifts its top disc off the board. That disc is gone.</li>
  <li>Return a list of <code>rows</code> strings, the <strong>top row first</strong>. Each string has <code>cols</code> characters: <code>'B'</code>, <code>'R'</code>, or <code>'.'</code> for an empty cell.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= rows, cols &lt;= 50</code></li>
  <li><code>0 &lt;= players.length == columns.length &lt;= 2000</code></li>
  <li><code>0 &lt;= columns[i] &lt; cols</code></li>
  <li><code>players</code> holds only <code>'B'</code> and <code>'R'</code>.</li>
</ul>
`,
    },
    {
      level: 2,
      minutes: 20,
      title: 'The first winner',
      goal: 'Recheck only what one push changed, and stop at the first win',
      description: 'Find the first move after which a player has k discs in a line.',
      statement: `
<p>Implement <code>firstWinner(rows, cols, k, players, columns)</code>. The
board and the push rule are the ones from level 1. A player
<strong>wins</strong> when <code>k</code> or more of their discs sit next to
each other in one row or in one column. Diagonals do not count.</p>
<ul>
  <li>Check after every move. The game stops at the first move after which at least one player has a win. Later moves are ignored.</li>
  <li>One push moves a whole column, so it can complete a line for either player, or for both at once.</li>
  <li>Return <code>[move, b, r]</code>: the 1-based number of that move, then <code>1</code> or <code>0</code> for whether B has a win, then the same for R.</li>
  <li>If nobody wins, return <code>[-1, 0, 0]</code>.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= rows, cols &lt;= 20</code></li>
  <li><code>1 &lt;= k &lt;= 50</code></li>
  <li><code>1 &lt;= players.length == columns.length &lt;= 1000</code></li>
  <li><code>0 &lt;= columns[i] &lt; cols</code></li>
</ul>
<p><strong>Follow-up:</strong> scanning the whole board after every move
passes here. Which cells can a single push change, and which lines run
through them?</p>
`,
    },
    {
      level: 3,
      minutes: 15,
      title: 'No edges',
      goal: 'Drop the grid: columns keyed by number, any height',
      description: 'The same question on a board with no sides and no ceiling.',
      statement: `
<p>Implement <code>firstWinnerUnbounded(k, players, columns)</code>. The
board now has no edges. A column number can be any integer, negative ones
included, and a column can grow to any height, so no disc is ever pushed
off.</p>
<ul>
  <li>The push rule, the win rule and the return value are the ones from level 2.</li>
  <li>Columns <code>c</code> and <code>c + 1</code> are next to each other, whatever their sign.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= k &lt;= 50</code></li>
  <li><code>1 &lt;= players.length == columns.length &lt;= 1000</code></li>
  <li><code>-10<sup>6</sup> &lt;= columns[i] &lt;= 10<sup>6</sup></code></li>
</ul>
<p><strong>Follow-up:</strong> the reported limit is 5,000 moves. One
column can then be 5,000 discs high, and every push into it changes 5,000
rows. What is the least work you can do per row?</p>
`,
    },
  ],
  hints: [
    'Level 1: do not store rows. Store each column as its own list of discs. A push adds one disc at the bottom end of that list and nothing else on the board moves.',
    'Keep the newest disc at the end of the list, so a push is an append. The disc in row r of a column with h discs is then at index h - 1 - r. A column longer than rows drops its first entry.',
    'To print the board, walk the rows from the top down and ask each column for its disc in that row, or a dot when the column is too short.',
    'Level 2: nobody had a win before this move, or the game would have stopped. So a new win must pass through the column that was just pushed.',
    'Every row that column reaches holds a different disc now. For each such row, count equal discs to the left and to the right of the column. Up the column, only the run that starts at the new disc can have grown.',
    'Collect the winners of one move in a set before you return. A push can lift a B into one row and put an R into another, and both can complete a line.',
    'Level 3: a dict from column number to its list replaces the grid. A missing key is an empty column, which also covers the neighbours of column -1000000.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Where does a disc land?</strong> At the bottom of its column, row 0. Everything above moves up one row. This is the whole twist, so say it back to the interviewer.</li>
  <li><strong>What if the column is full?</strong> In levels 1 and 2 the top disc leaves the board. In level 3 there is no top.</li>
  <li><strong>Do players alternate?</strong> Not here. Each move names its player.</li>
  <li><strong>Which lines count?</strong> Rows and columns. Ask about diagonals in the real round. One of the reports counts them.</li>
  <li><strong>Can both players win on one move?</strong> Yes. A push changes every row its column reaches.</li>
</ul>

<h3>Level 1: a column is a stack</h3>
<p>A grid of rows is the wrong shape for this game. A push would have to
move a disc in every row of one column. Store the columns instead. With the
newest disc at the end of the list, a push is one append.</p>
<pre><code>def push(stacks, player, column, rows):
    stack = stacks.setdefault(column, [])
    stack.append(player)
    if rows is not None and len(stack) &gt; rows:
        del stack[0]          # the top disc leaves the board

def disc_at(stacks, row, column):
    stack = stacks.get(column)
    if stack is None or row &gt;= len(stack):
        return ""
    return stack[len(stack) - 1 - row]</code></pre>
<p>The board is then built from the top row down, one <code>disc_at</code>
per cell. O(moves + rows * cols) time.</p>

<h3>Level 2: check only what the push changed</h3>
<p>The game stops at the first win, so before each move nobody has
<code>k</code> in a line. Any line that exists after the move must use a
cell that changed, and all of those are in one column.</p>
<ul>
  <li><strong>Up the column.</strong> The old discs moved up together, so their runs kept their length. Only the run that starts at the new disc can be longer. Count equal discs up from the bottom.</li>
  <li><strong>Along the rows.</strong> For each row the column reaches, take the disc now in that row and count equal discs to its left and right.</li>
</ul>
<pre><code>def winners_after(stacks, column, k):
    stack = stacks[column]
    won = set()
    bottom = 1
    while bottom &lt; k and bottom &lt; len(stack) and stack[-1 - bottom] == stack[-1]:
        bottom += 1
    if bottom &gt;= k:
        won.add(stack[-1])
    for row in range(len(stack)):
        if row_run(stacks, row, column, k) &gt;= k:
            won.add(disc_at(stacks, row, column))
    return won</code></pre>
<p><code>row_run</code> walks left and then right from the column while the
discs match, and stops counting at <code>k</code>. The winners go into a
set because one push can finish a line for each player. A disc that falls
off the top can only shorten a line, so it needs no check.</p>
<p>Each move costs O(h * k) for a column of height <code>h</code>. A full
board scan per move, O(rows * cols * k), also passes this level.</p>

<h3>Level 3: no grid at all</h3>
<p>If level 1 used a dict of columns, level 3 is the same code with the
ceiling turned off. A column that was never played is a missing key, and
<code>disc_at</code> already treats it as empty. That is why the reference
passes <code>rows = None</code> and shares everything else.</p>
<p>If level 2 used a 2D array, this is where it breaks: the columns span
two million numbers and the height has no bound. Offsetting the indices
does not rescue it. Switch to the dict.</p>

<h3>Complexity</h3>
<ul>
  <li>Level 1: O(moves + rows * cols) time. Dropping the top disc with <code>del stack[0]</code> costs O(rows), which is at most 50 here. A deque makes it O(1).</li>
  <li>Levels 2 and 3: O(h * k) per move in the worst case, usually far less, since a row stops at the first neighbour that does not match. Memory is one entry per disc on the board.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Checking only the row of the new disc. The push also lifted every other disc in the column into a new row.</li>
  <li>Returning the first winner found. Check every row before returning, or a move that wins for both reports one player.</li>
  <li>Putting the new disc on top, as in normal Connect Four. The samples with one column catch this.</li>
  <li>Forgetting the push off the top in levels 1 and 2, so a column grows past the board.</li>
  <li>Level 3: an array indexed by column. Column -1 then reads from the far end in Python and is <code>undefined</code> in JavaScript.</li>
  <li>In JavaScript, <code>stack[-1]</code> is not the last entry. Use <code>stack[stack.length - 1]</code>.</li>
</ul>

<h3>Follow-ups the interviewer may reach for</h3>
<ul>
  <li><strong>Count diagonals too.</strong> A push shifts the column against its neighbours, so both diagonals through every cell of the column have to be rechecked, the same way as the rows.</li>
  <li><strong>Undo and redo.</strong> The September 2025 write-up ends with this. Keep a stack of moves, each with the disc it pushed off, if any. Undo pops the bottom disc and puts the lost one back on top.</li>
  <li><strong>Who is credited when both win?</strong> Ask. Reporting both, as here, is the answer that loses no information.</li>
  <li><strong>5,000 moves in one column.</strong> Most rows of a tall column have no neighbour at that height. Track the height of each column and skip rows above both neighbours' heights.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./janestreet-push-up-connect.tests.json').then((module) => module.default as TestCase[]),
}
