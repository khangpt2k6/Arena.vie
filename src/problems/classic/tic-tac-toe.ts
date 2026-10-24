import type { Problem, TestCase } from '../types'
import referencePython from './tic-tac-toe.reference.py?raw'
import runnerPython from './tic-tac-toe.runner.py?raw'
import starterPython from './tic-tac-toe.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Implement a square tic tac toe board of any size. The board owns the turn
order, starts with X, and decides when the game is won or drawn.</p>

<p>Implement the following class:</p>

<pre><code>class TicTacToe:
    def __init__(self, size)
    def play(self, row, col) -&gt; str
    def turn(self) -&gt; str
    def winner(self) -&gt; str
    def over(self) -&gt; bool
    def cell(self, row, col) -&gt; str
    def rows(self) -&gt; list[str]
    def moves(self) -&gt; int
    def reset(self) -&gt; int</code></pre>

<h3>Board</h3>
<p><code>TicTacToe(size)</code> builds an empty <code>size</code> by
<code>size</code> board with X on turn.</p>
<p><code>row</code> and <code>col</code> are zero based. <code>(0, 0)</code>
is the top left cell. A coordinate is on the board when it is from
<code>0</code> to <code>size - 1</code>.</p>
<p>A cell holds <code>"X"</code>, <code>"O"</code>, or <code>"."</code> when
it is free. <code>"-"</code> means no player.</p>

<h3>Turns and the end of the game</h3>
<ul>
  <li>X moves first on a new board and after every <code>reset</code>. The players then alternate.</li>
  <li>The turn passes only when a move is accepted. A refused move leaves the board and the turn unchanged.</li>
  <li>A line is a full row, a full column, the main diagonal (<code>row == col</code>) or the anti diagonal (<code>row + col == size - 1</code>). On a board of size <code>n</code> a line is <code>n</code> cells long.</li>
  <li>The game is won the moment a move fills a line with one mark. That mark is the winner.</li>
  <li>The game is drawn when a move fills the last free cell without completing a line. A move that fills the last free cell and completes a line is a win, not a draw.</li>
  <li>Once the game is won or drawn it is over. Nobody is on turn and every <code>play</code> is refused until <code>reset</code>.</li>
</ul>

<h3>TicTacToe.play(row, col)</h3>
<p>Place the mark of the player on turn at <code>(row, col)</code> and return
what the move did.</p>
<p>Requirements:</p>
<ul>
  <li>If the game is over, raise <code>ValueError("the game is over")</code>. This check runs before the coordinates are checked.</li>
  <li>If <code>row</code> or <code>col</code> is not on the board, raise <code>ValueError("coordinates must be on the board")</code>.</li>
  <li>If the cell is not free, raise <code>ValueError("cell is taken")</code>.</li>
  <li>If the move completes a line, return the mark that was placed, <code>"X"</code> or <code>"O"</code>.</li>
  <li>Otherwise, if the move fills the last free cell, return <code>"draw"</code>.</li>
  <li>Otherwise return <code>"ok"</code> and pass the turn to the other player.</li>
</ul>

<h3>Game state</h3>
<ul>
  <li><code>turn()</code> returns <code>"X"</code> or <code>"O"</code> for the player who moves next, or <code>"-"</code> once the game is over.</li>
  <li><code>winner()</code> returns <code>"X"</code> or <code>"O"</code> once that player has completed a line, otherwise <code>"-"</code>. After a draw it returns <code>"-"</code>.</li>
  <li><code>over()</code> returns <code>True</code> once the game is won or drawn, otherwise <code>False</code>.</li>
  <li><code>moves()</code> returns the number of marks on the board.</li>
</ul>

<h3>TicTacToe.cell(row, col)</h3>
<p>Return <code>"X"</code>, <code>"O"</code> or <code>"."</code> for the cell
at <code>(row, col)</code>.</p>
<p>Requirements:</p>
<ul>
  <li>If <code>row</code> or <code>col</code> is not on the board, raise <code>ValueError("coordinates must be on the board")</code>.</li>
</ul>

<h3>TicTacToe.rows()</h3>
<p>Return one string per row, top row first. Each string has one character
per cell, left to right, with no separator. A row holding X, a free cell, then
O is <code>"X.O"</code>.</p>

<h3>TicTacToe.reset()</h3>
<p>Empty the board, put X on turn, clear the winner, and return the number of
marks that were removed.</p>

<h3>Constraints</h3>
<ul>
  <li><code>size</code> is an int from <code>1</code> to <code>500</code>. A board of size <code>1</code> is won by the first move.</li>
  <li><code>row</code> and <code>col</code> are ints. They can be negative or too large.</li>
  <li>A test plays up to 250,000 moves on one board.</li>
</ul>

<h3>Important</h3>
<p>The tests verify the return value of every call, the exact
<code>ValueError</code> messages, and the <code>rows()</code> strings.</p>
<p>The large case plays about 250,000 moves on a 500 by 500 board. Checking
for a win by rescanning the row, the column and the diagonals after each move
costs <code>size</code> steps per move and is too slow. <code>play</code> must
settle a move in constant time, for example by keeping a running count for
every row, column and diagonal.</p>

<h3>Example</h3>
<pre><code>game = TicTacToe(3)

game.play(0, 0)   # "ok"
game.turn()       # "O"
game.cell(0, 0)   # "X"
game.rows()       # ["X..", "...", "..."]
game.moves()      # 1
game.winner()     # "-"
game.over()       # False
game.reset()      # 1</code></pre>
`

const source = `
<p>Decagon: PracHub lists a locked
<a href="https://prachub.com/coding-questions/design-a-tic-tac-toe-engine" target="_blank" rel="noreferrer">Design a Tic-Tac-Toe Engine</a>
(Software Engineer, February 2026). Only the title and a one line overview
are public: board state, time and space trade-offs. Decagon's more common
tic-tac-toe question counts every game instead; see Count Tic-Tac-Toe Games.</p>
`

export const ticTacToe: Problem = {
  slug: 'tic-tac-toe',
  title: 'Tic Tac Toe',
  difficulty: 'Easy',
  companies: ['decagon'],
  budgetMinutes: 25,
  category: 'classic',
  group: 'modelling',
  topics: ['Modelling', 'Encapsulation', 'Grid', 'Incremental state'],
  oopFocus: [
    'Put the rules inside the object rather than in its caller',
    'Keep derived state in step with the move that changed it',
    'Decide what an operation returns, and stick to it',
  ],
  summary:
    'Model a square board that owns the turn order, knows when it is finished, and settles each move without rescanning the grid.',
  source,
  description,
  levels: [],
  hints: [
    'The board owns whose turn it is. A caller that has to pass the mark in can pass the wrong one, and then the class can promise nothing about turn order.',
    'A move can only complete a line running through the cell it landed on. That is one row, one column, and at most the two diagonals.',
    'Count rather than scan. Give every row, every column and each diagonal a running total: add one for X, subtract one for O.',
    'A total reaching plus or minus the board size means that line is full of one mark. That is the whole win test.',
    'A draw is the move count reaching size squared with no line completed. Test for it after the win, not before, or a winning last move reads as a draw.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Who tracks the turn, the board or the caller?</strong> Ask. If <code>play</code> took a mark argument the class could no longer promise that turns alternate, and every caller would have to get it right instead.</li>
  <li><strong>Is the board always three by three?</strong> Say <code>n</code> by <code>n</code> and the win test stops being four hard-coded triples. It is also the difference between a solution that survives the first follow-up and one that gets rewritten.</li>
  <li><strong>Is playing an occupied cell an error or a no-op?</strong> An error here. Unlike removing a sku that was never in a cart, there is no sensible thing to do with the move, and silently dropping it would desynchronise a caller counting turns.</li>
  <li><strong>What does the game do after it ends?</strong> Refusing further moves is the answer worth stating, because it forces a decision about what <code>turn()</code> reports when nobody is on turn.</li>
  <li><strong>Does a winning last move count as a win or a draw?</strong> Pin this down. It is the one case that separates the orderings of two checks, and it is a real bug in most first drafts.</li>
</ul>

<h3>What kind of problem is this</h3>
<ul>
  <li>Modelling with a small algorithm inside it. The object side is the contract: who owns the turn, what a move returns, what happens after the end. The algorithm side is the win test.</li>
  <li>The naive win test rescans a row, a column and both diagonals after each move. It is correct, and it is what most people write first. Saying out loud that it is O(n) per move, and that a counting version is O(1), is most of what an interviewer is listening for.</li>
  <li>Everything the board holds stays private. Handing out the grid would let a caller place a mark without the tallies ever hearing about it, and every derived answer would drift.</li>
</ul>

<h3>The counting trick</h3>
<pre><code>self._rows[row] += step
self._cols[col] += step
if row == col:
    self._diag += step
if row + col == size - 1:
    self._anti += step</code></pre>
<ul>
  <li><code>step</code> is <code>+1</code> for X and <code>-1</code> for O. A line whose total reaches <code>+n</code> holds <code>n</code> X marks, and one reaching <code>-n</code> holds <code>n</code> O marks. Nothing else can produce either total, because a mixed line cancels.</li>
  <li>Only the four lines through the new cell can have changed, so only those four are worth testing. That is the step from O(n) to O(1).</li>
  <li>A cell is on the main diagonal when <code>row == col</code>, and on the anti diagonal when <code>row + col == n - 1</code>. The centre of an odd board is on both, which is why they are two separate tallies and not one.</li>
  <li>This is the same shape as any incrementally maintained aggregate: it is fast because the write already knows what changed, and it is fragile for the same reason. One path that mutates the grid without folding the move in and the tallies are wrong forever.</li>
</ul>

<h3>Why the draw test comes second</h3>
<pre><code>if self._completes_line(row, col, step):
    ...
    return mark
if self._moves == self._size * self._size:
    ...
    return 'draw'</code></pre>
<ul>
  <li>The final move of a full board can also be the move that completes a line. Testing for a full board first reports that game as a draw and loses the winner.</li>
  <li>The win test has to run on every move anyway, so ordering it first costs nothing.</li>
  <li>A board of size one is the same bug seen from the other side: the first move both completes a line and fills the board.</li>
</ul>

<h3>Complexity</h3>
<ul>
  <li><code>play</code>, <code>cell</code>, <code>turn</code>, <code>winner</code>, <code>over</code>, <code>moves</code>: O(1).</li>
  <li><code>rows</code>: O(n squared), because it renders every cell. There is no way around that, and it is why a blanket claim about the whole class would be wrong.</li>
  <li><code>reset</code>: O(n squared), since it rebuilds the grid. Keeping a generation counter and lazily clearing would make it O(1), which is a real technique and overkill here.</li>
  <li>Memory is O(n squared) for the grid and O(n) for the tallies. A sparse board could drop the grid for a dict and pay only for occupied cells.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Testing for a draw before testing for a win, so a winning final move is reported as a draw.</li>
  <li>Rescanning the whole board after each move, which is correct but O(n) per move and shows up the moment the board is large.</li>
  <li>Advancing the turn before the move is known to be legal, so a rejected move still costs the player their go.</li>
  <li>Folding a move into the tallies inside a method that can still raise afterwards, leaving the tallies ahead of the grid.</li>
  <li>Using one diagonal tally for both diagonals, which is only ever right on a board of size one.</li>
  <li>Returning the internal grid from <code>rows()</code>, so a caller can edit the board behind the tallies.</li>
  <li>Letting the game continue after it is won, because nothing checks.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Connect four, or k in a row.</strong> The tally trick stops working once a line is shorter than the board, and the win test becomes a scan outward from the placed cell. This is the most common follow-up and the one worth having an answer ready for.</li>
  <li><strong>More than two players.</strong> A signed total only separates two marks. Three players needs a count per mark per line, which is the moment the tallies want to be their own class.</li>
  <li><strong>Undo.</strong> Every field is incrementally maintained, so undo means folding the move back out with the opposite step and restoring the previous winner. Doable, and a good argument for a small <code>Move</code> record.</li>
  <li><strong>A very large sparse board.</strong> The grid becomes a dict keyed by coordinate, and the tallies become dicts too, so memory follows the moves rather than the board.</li>
  <li><strong>Two players over a network.</strong> The class stops being the whole system: it needs an identity, a serialised form, and a decision about who is allowed to call <code>play</code>.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () => import('./tic-tac-toe.tests.json').then((module) => module.default as TestCase[]),
}
