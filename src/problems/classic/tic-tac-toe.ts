import type { Problem, TestCase } from '../types'
import referencePython from './tic-tac-toe.reference.py?raw'
import runnerPython from './tic-tac-toe.runner.py?raw'
import starterPython from './tic-tac-toe.starter.py?raw'

const description = `
<h3>The idea</h3>
<p>Two players, X and O, take turns putting their mark on a square board. The
first one to fill a whole line with their mark wins. You build the board. It
knows whose turn it is and when the game ends, so the caller never has to.</p>

<p>This problem has two parts, like the real interview. Part 1 is the game
itself. Part 2 is the follow-up the interviewer asks next, and it opens once
Part 1 passes.</p>

<pre><code>class TicTacToe:
    def __init__(self, size)
    def play(self, row, col) -&gt; str
    def turn(self) -&gt; str
    def winner(self) -&gt; str
    def over(self) -&gt; bool
    def cell(self, row, col) -&gt; str
    def rows(self) -&gt; list[str]</code></pre>

<h3>The board</h3>
<ul>
  <li><code>TicTacToe(size)</code> is an empty <code>size</code> by <code>size</code> board. X moves first.</li>
  <li><code>row</code> and <code>col</code> start at 0. <code>(0, 0)</code> is the top left cell. A cell is on the board when both are from <code>0</code> to <code>size - 1</code>.</li>
  <li>A cell holds <code>"X"</code>, <code>"O"</code>, or <code>"."</code> when it is free. <code>"-"</code> means no player.</li>
  <li>A <strong>line</strong> is a full row, a full column, the main diagonal (the cells where <code>row == col</code>) or the anti diagonal (the cells where <code>row + col == size - 1</code>). On a board of size <code>n</code>, a line is <code>n</code> cells long.</li>
</ul>

<h3>Rules for every part</h3>
<ul>
  <li><code>size</code> is an integer from 1 to 500. On a 1 by 1 board the first move wins.</li>
  <li><code>row</code> and <code>col</code> are integers. They can be negative or too big.</li>
  <li>The tests check every return value and the exact <code>ValueError</code> messages.</li>
  <li>One test plays about 250,000 moves on a 500 by 500 board, so <code>play</code> has to take constant time. Looking at all <code>size</code> cells of a line on every move is too slow.</li>
</ul>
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
  topics: ['Modelling', 'Encapsulation', 'Grid', 'Incremental state', 'Stack'],
  oopFocus: [
    'Put the rules inside the object rather than in its caller',
    'Keep derived state in step with the move that changed it',
    'Make every change one you can reverse exactly',
  ],
  summary:
    'Model a square board that owns the turn order and settles each move without rescanning the grid, then let players take moves back.',
  source,
  description,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'Play a game',
      goal: 'play, turn, winner, over, cell and rows',
      description: 'Take turns, refuse bad moves, and spot a win or a draw.',
      statement: `
<h3>Part 1: play a game</h3>
<p>Build the board and its rules.</p>

<h3>play(row, col)</h3>
<p>Put the mark of the player on turn at <code>(row, col)</code>, and return
what the move did.</p>
<ul>
  <li>If the game is over, raise <code>ValueError("the game is over")</code>. Check this first, before the coordinates.</li>
  <li>If the cell is not on the board, raise <code>ValueError("coordinates must be on the board")</code>.</li>
  <li>If the cell is not free, raise <code>ValueError("cell is taken")</code>.</li>
  <li>If the move fills a line with one mark, that player wins. Return the mark, <code>"X"</code> or <code>"O"</code>.</li>
  <li>Otherwise, if the move fills the last free cell, the game is a draw. Return <code>"draw"</code>.</li>
  <li>Otherwise return <code>"ok"</code>. The other player is now on turn.</li>
  <li>A refused move changes nothing. The same player is still on turn.</li>
</ul>
<p>A win or a draw ends the game. A move that fills the last free cell and also
completes a line is a win, not a draw.</p>

<h3>Reading the game</h3>
<ul>
  <li><code>turn()</code> returns <code>"X"</code> or <code>"O"</code> for the player who moves next, or <code>"-"</code> once the game is over.</li>
  <li><code>winner()</code> returns the winning mark, or <code>"-"</code> while nobody has won. After a draw it is <code>"-"</code>.</li>
  <li><code>over()</code> returns <code>True</code> once the game is won or drawn, otherwise <code>False</code>.</li>
  <li><code>cell(row, col)</code> returns <code>"X"</code>, <code>"O"</code> or <code>"."</code>. If the cell is not on the board, raise <code>ValueError("coordinates must be on the board")</code>.</li>
  <li><code>rows()</code> returns one string per row, top row first. Each string has one character per cell, left to right. A row with X, a free cell, then O is <code>"X.O"</code>.</li>
</ul>

<h3>Example</h3>
<pre><code>game = TicTacToe(3)
game.play(0, 0)   # "ok"
game.turn()       # "O"
game.cell(0, 0)   # "X"
game.rows()       # ["X..", "...", "..."]
game.winner()     # "-"
game.over()       # False</code></pre>
`,
    },
    {
      level: 2,
      minutes: 10,
      title: 'Undo',
      goal: 'Take back the last move',
      description: 'The follow-up: one more method that takes moves back.',
      statement: `
<h3>Part 2: undo</h3>
<p>The interviewer's follow-up: "Players misclick. Add an undo button that
takes back the last move."</p>
<p>Add one method. Everything from Part 1 stays the same.</p>

<pre><code>def undo(self) -&gt; tuple[int, int]</code></pre>

<h3>What changes</h3>
<ul>
  <li><code>undo()</code> takes back the most recent move still on the board, and returns its cell as <code>(row, col)</code>.</li>
  <li>That cell is free again, and the player who made the move is on turn again.</li>
  <li>Calling <code>undo()</code> again takes back the move before that, and so on, back to an empty board.</li>
  <li>If the move taken back won or drew the game, the game is no longer over, and <code>winner()</code> is <code>"-"</code> again.</li>
  <li>Undo works after the game is over. It is the only call that can change a finished game.</li>
  <li>If the board is empty, raise <code>ValueError("nothing to undo")</code>.</li>
  <li>A refused move was never a move, so undo never takes one back.</li>
</ul>

<h3>Why this is harder</h3>
<p>In Part 1 nothing ever comes back. A line only fills up, and a won game
stays won. So a Part 1 board can forget the order of the moves. Undo needs that
order, so you need a stack of moves. And everything you keep about the board,
like line counts, the winner and the turn, has to step back exactly with the
move. Miss one and a later move wins on a line that is not really full.</p>

<h3>Example</h3>
<pre><code>game = TicTacToe(3)
game.play(0, 0)   # "ok"
game.play(1, 1)   # "ok"
game.play(0, 1)   # "ok"
game.undo()       # (0, 1)
game.turn()       # "X", X takes the move back
game.rows()       # ["X..", ".O.", "..."]
game.undo()       # (1, 1)
game.undo()       # (0, 0)
game.rows()       # ["...", "...", "..."]
game.undo()       # raises ValueError("nothing to undo")</code></pre>
`,
    },
  ],
  hints: [
    'Part 1: the board owns whose turn it is. If play took the mark as an argument, a caller could pass the wrong one and the class could promise nothing about turn order.',
    'A move can only complete a line that goes through its own cell. That is one row, one column, and at most the two diagonals.',
    'Count rather than scan. Give every row, every column and each diagonal a running total: add one for X, subtract one for O. A total of plus or minus the board size means that line is full of one mark.',
    'A draw is the last free cell being filled with no line completed. Test for it after the win, not before, or a winning last move reads as a draw.',
    'Part 2: keep a stack of the accepted moves. Undo pops the last one and reverses everything that move did.',
    'Part 2: with signed totals, taking a move back is the same update with the opposite sign. Nothing can be played after a win, so the move undone after a win is always the winning one.',
  ],
  editorial: `
<h3>Part 1: count, do not scan</h3>
<p>The board owns the turn. If <code>play</code> took the mark as an argument,
a caller could pass the wrong one, and the class could promise nothing about
turn order.</p>
<p>The simple win test looks at the row, the column and both diagonals after
every move. It is correct, and most people write it first, but it costs O(n)
per move. Saying that out loud, then giving the O(1) version, is most of what
the interviewer is listening for. The O(1) version keeps a running count per
line:</p>
<pre><code>step = 1 if mark == 'X' else -1
self._rows[row] += step
self._cols[col] += step
if row == col:
    self._diag += step
if row + col == size - 1:
    self._anti += step</code></pre>
<ul>
  <li>X adds 1 and O subtracts 1. A line whose count reaches <code>+n</code> holds n X marks, and one that reaches <code>-n</code> holds n O marks. A mixed line cancels out, so nothing else can reach either number.</li>
  <li>A move can only complete a line through its own cell. Only those four counts need a check, which makes <code>play</code> O(1).</li>
  <li>The centre of an odd board is on both diagonals. That is why they are two separate counts.</li>
</ul>
<p>Check for a win before you check for a draw. The last free cell can also
complete a line, and testing for a full board first reports that game as a
draw. A 1 by 1 board is the same bug: the first move fills the board and
completes a line at once.</p>
<p>Other traps: passing the turn before you know the move is legal, so a
refused move costs a player their go. Using one count for both diagonals.
Returning the internal grid from <code>rows()</code>, so a caller can change
the board behind the counts.</p>

<h3>Part 2: undo means every count goes back</h3>
<p>Part 1 can forget the order of the moves. Undo cannot. Push every accepted
move onto a stack. Undo pops the last one and reverses everything it did.</p>
<pre><code>def undo(self):
    if not self._history:
        raise ValueError('nothing to undo')
    row, col = self._history.pop()
    mark = self._cells[row][col]
    self._cells[row][col] = self.EMPTY
    self._count(row, col, -1 if mark == 'X' else 1)
    self._winner = self.NOBODY
    self._turn = mark
    return (row, col)</code></pre>
<ul>
  <li>The signed counts make this easy. Adding the opposite step takes the move back out, and every count is exactly what it was before.</li>
  <li>The winner can go back to <code>"-"</code> without a search. Nothing can be played after a win, so if the game was won, the move being undone is the winning one.</li>
  <li>The player on turn is simply the mark that was on the cell.</li>
</ul>
<p>The trap is forgetting one piece of state. Clear the cell but not the
counts, and a later move wins on a line that is not full. Clear the counts but
not the game over state, and the board refuses every move after an undo.</p>

<h3>Complexity</h3>
<ul>
  <li><code>play</code>, <code>undo</code>, <code>cell</code>, <code>turn</code>, <code>winner</code>, <code>over</code>: O(1).</li>
  <li><code>rows</code>: O(n squared), because it prints every cell.</li>
  <li>Memory: O(n squared) for the grid, O(n) for the counts, and one entry per move on the stack.</li>
</ul>

<h3>What else they might ask</h3>
<ul>
  <li><strong>k in a row.</strong> Win with k marks on a bigger board, like Connect Four. The count trick stops working when a line is shorter than the board, and the win test becomes a walk outward from the new cell, at most k steps each way.</li>
  <li><strong>Redo.</strong> A second stack. Undo pushes onto it, and any new move clears it.</li>
  <li><strong>More than two players.</strong> A signed count only tells two marks apart. Three players need a count per mark per line.</li>
  <li><strong>A huge, mostly empty board.</strong> Keep the grid and the counts in dicts, so memory follows the moves instead of the board.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () => import('./tic-tac-toe.tests.json').then((module) => module.default as TestCase[]),
}
