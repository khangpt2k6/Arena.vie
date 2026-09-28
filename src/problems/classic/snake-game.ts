import type { Problem, TestCase } from '../types'
import referencePython from './snake-game.reference.py?raw'
import runnerPython from './snake-game.runner.py?raw'
import starterPython from './snake-game.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Implement the snake game. A snake moves around a grid, eats food that appears one piece at a time, grows by one cell for each piece it eats, and the game ends when the snake leaves the grid or runs into its own body.</p>

<p>Implement the following class:</p>

<pre><code>class SnakeGame:
    def __init__(self, width, height, food)
    def move(self, direction) -&gt; int
    def score(self) -&gt; int
    def length(self) -&gt; int</code></pre>

<h3>Grid</h3>
<ul>
  <li>The grid has <code>height</code> rows and <code>width</code> columns.</li>
  <li>A cell is written <code>[row, col]</code>. Both are zero based. <code>[0, 0]</code> is the top left cell.</li>
  <li>A cell is inside the grid when <code>0 &lt;= row &lt; height</code> and <code>0 &lt;= col &lt; width</code>.</li>
  <li>From <code>[row, col]</code>, <code>"U"</code> goes to <code>[row - 1, col]</code>, <code>"D"</code> to <code>[row + 1, col]</code>, <code>"L"</code> to <code>[row, col - 1]</code> and <code>"R"</code> to <code>[row, col + 1]</code>.</li>
</ul>

<h3>Snake</h3>
<ul>
  <li>The snake is a chain of cells from its head to its tail.</li>
  <li>It starts as one cell at <code>[0, 0]</code>. That cell is both the head and the tail.</li>
  <li>On every move the head enters the next cell in the given direction.</li>
  <li>On a move that does not eat, the tail leaves its cell. The length stays the same.</li>
  <li>On a move that eats, the tail stays where it is. The length grows by 1.</li>
</ul>

<h3>Food</h3>
<ul>
  <li><code>food</code> is a list of cells. Only one piece of food is on the grid at a time.</li>
  <li><code>food[0]</code> is on the grid when the game starts. When the snake eats <code>food[i]</code>, <code>food[i + 1]</code> appears.</li>
  <li>The snake eats the piece on the grid when its head enters that cell.</li>
  <li>A cell listed later in <code>food</code> holds nothing until its piece appears. An eaten piece is gone.</li>
  <li>After the last piece is eaten, no more food appears and the game goes on.</li>
  <li>The score is the number of pieces eaten.</li>
</ul>

<h3>Game over</h3>
<ul>
  <li>The game is over when a move would take the head outside the grid.</li>
  <li>The game is over when a move would take the head into a cell of the body.</li>
  <li>On a move that does not eat, the cell the tail is leaving does not count as body, because the tail leaves it on that same move. The head may enter that cell.</li>
  <li>The move that ends the game does not move the snake. The score and the length stay as they were before that move.</li>
  <li>Once the game is over, it stays over.</li>
</ul>

<h3>SnakeGame(width, height, food)</h3>
<p>Create a game on a grid of <code>height</code> rows and <code>width</code> columns, with the snake at <code>[0, 0]</code>, length 1, score 0, and <code>food[0]</code> on the grid if <code>food</code> is not empty.</p>

<h3>SnakeGame.move(direction)</h3>
<p>Move the snake one cell in <code>direction</code>. Return the score after the move, or <code>-1</code> if the game is over.</p>
<p>Requirements:</p>
<ul>
  <li>If the game is already over, return <code>-1</code> and change nothing.</li>
  <li>If the new head cell is outside the grid, the game is over. Return <code>-1</code>.</li>
  <li>If the new head cell is part of the body, the game is over. Return <code>-1</code>. The cell the tail is leaving on this move is not part of the body.</li>
  <li>If the new head cell holds the piece of food on the grid, the snake eats it: the score goes up by 1, the tail stays, and the next piece appears.</li>
  <li>Otherwise the tail leaves its cell.</li>
  <li>Return the score after the move.</li>
</ul>

<h3>SnakeGame.score(), SnakeGame.length()</h3>
<ul>
  <li><code>score()</code> returns the number of pieces eaten. After the game is over it returns the number eaten before the game ended, not <code>-1</code>.</li>
  <li><code>length()</code> returns the number of cells in the snake, head and tail included. It starts at 1.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li><code>width</code> and <code>height</code> are ints from 1 to 10,000.</li>
  <li><code>direction</code> is always one of <code>"U"</code>, <code>"D"</code>, <code>"L"</code> or <code>"R"</code>.</li>
  <li><code>food</code> holds up to 10,000 cells, each inside the grid.</li>
  <li>A piece of food never appears on a cell the snake is on at that moment. <code>food[0]</code> is never <code>[0, 0]</code>.</li>
  <li><code>move</code>, <code>score</code> and <code>length</code> run in O(1) time.</li>
</ul>

<h3>Important</h3>
<p>The tests check the return value of every <code>move</code>, <code>score</code> and <code>length</code> call.</p>
<p>The tail rule decides several cases. A snake that checks for a collision before its tail has left treats the tail cell as body, and ends the game on a move that is legal. A snake of length 2 can turn straight back onto its tail. A snake of length 3 that turns back runs into its own body.</p>
<p>Finding out whether a cell is part of the body by scanning a list of cells makes <code>move</code> O(L) for a snake of length L.</p>

<h3>Example</h3>
<pre><code>game = SnakeGame(3, 2, [[1, 2], [0, 1]])

game.move("R")   # 0
game.move("D")   # 0
game.move("R")   # 1, eats [1, 2]
game.length()    # 2
game.move("U")   # 1
game.move("L")   # 2, eats [0, 1]
game.move("U")   # -1, the head would leave the grid
game.score()     # 2
game.length()    # 3
game.move("R")   # -1, the game is over</code></pre>
`

export const snakeGame: Problem = {
  slug: 'snake-game',
  title: 'Snake Game',
  difficulty: 'Medium',
  budgetMinutes: 40,
  category: 'classic',
  group: 'state',
  topics: ['Simulation', 'Deque', 'Hash set', 'Grid'],
  oopFocus: [
    'Keep two views of the same body in step',
    'Decide a move completely before changing any state',
    'Make the end of the game a state the object owns',
  ],
  summary:
    'Run a snake on a grid with a deque for the body and a set for constant time collision checks, and get the tail rule exactly right.',
  description,
  levels: [],
  hints: [
    'The head is added at one end on every move and the tail is dropped from the other end on most moves. A deque does both in O(1).',
    'Asking whether a cell is in the deque means scanning it. Keep a set of the same cells beside it, and ask the set.',
    'Work out whether the move eats before you check for a collision. On a move that does not eat, the cell the tail is leaving is free.',
    'Check every way the move can end the game before you change anything. Then a losing move leaves the snake exactly as it was.',
    'The deque and the set must always hold the same cells. Touch them in exactly two places: adding the head and dropping the tail.',
  ],
  editorial: `
<h3>Two structures for one body</h3>
<p>A move needs three things fast: the head cell, the tail cell, and whether a given cell is part of the body. A deque ordered from head to tail gives the first two in O(1). A set of the same cells gives the third in O(1). Neither gives all three, so the reference keeps both and treats them as one invariant: they always hold exactly the same cells.</p>
<p>The invariant is easy to keep because only two things ever change the body. A new head goes into both structures. A dropped tail leaves both. There is no other write.</p>

<h3>The tail rule</h3>
<pre><code>def _hits_body(self, target, grows):
    if target not in self._cells:
        return False
    return grows or target != self._body[-1]</code></pre>
<p>On a move that does not eat, the tail leaves its cell on the same move the head arrives. So the tail cell is free for the head. On a move that eats, the tail stays, so its cell is still body. Food never appears on the snake, so in practice only the first case comes up, but writing the rule this way states it exactly.</p>
<p>The common bug is to add the new head, then check the set, then drop the tail. By then the set still contains the tail, so a legal move ends the game. The opposite bug drops the tail even when the snake eats, so the snake never grows.</p>

<h3>Decide, then commit</h3>
<p><code>move</code> computes the target and whether it eats, checks both ways to lose, and only then changes the deque, the set and the score. A losing move therefore never leaves the snake half moved, and <code>score()</code> and <code>length()</code> after the end report the last real position.</p>

<h3>Complexity</h3>
<ul>
  <li><code>move</code>: O(1). A few set and deque operations.</li>
  <li><code>score</code> and <code>length</code>: O(1).</li>
  <li>Memory: O(L + N) for a snake of length L and N food cells. A grid of <code>width * height</code> cells is never built, which matters when the grid is large and the snake is short.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Treating the tail cell as body on a move that does not eat, which ends the game one move early.</li>
  <li>Dropping the tail on a move that eats, so the length never grows.</li>
  <li>Swapping width and height. The grid has <code>height</code> rows and <code>width</code> columns.</li>
  <li>Letting any piece of food be eaten, instead of only the one currently on the grid.</li>
  <li>Keeping the body only in a list and scanning it on every move, which is O(L) per move.</li>
  <li>Continuing after the game is over. Every later move must return <code>-1</code>.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./snake-game.tests.json').then((module) => module.default as TestCase[]),
}
