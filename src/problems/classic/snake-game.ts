import type { Problem, TestCase } from '../types'
import referencePython from './snake-game.reference.py?raw'
import runnerPython from './snake-game.runner.py?raw'
import starterPython from './snake-game.starter.py?raw'

const description = `
<h3>The idea</h3>
<p>The old phone game. A snake moves around a grid, one cell per move. Food
appears one piece at a time, and every piece the snake eats makes it longer.
The game ends when the snake hits a wall or bites its own body.</p>

<p>This problem has two parts, like the real interview. Part 1 is the classic
game. Part 2 is the follow-up the interviewer asks next, and it opens once
Part 1 passes.</p>

<pre><code>class SnakeGame:
    def __init__(self, width, height, food)
    def move(self, direction) -&gt; int
    def score(self) -&gt; int
    def length(self) -&gt; int</code></pre>

<h3>The grid</h3>
<ul>
  <li>The grid has <code>height</code> rows and <code>width</code> columns. Watch the order: <code>width</code> comes first in the constructor.</li>
  <li>A cell is <code>[row, col]</code>, starting at 0. <code>[0, 0]</code> is the top left cell. A cell is inside the grid when <code>0 &lt;= row &lt; height</code> and <code>0 &lt;= col &lt; width</code>.</li>
  <li><code>"U"</code> moves to <code>[row - 1, col]</code>, <code>"D"</code> to <code>[row + 1, col]</code>, <code>"L"</code> to <code>[row, col - 1]</code> and <code>"R"</code> to <code>[row, col + 1]</code>.</li>
</ul>

<h3>The snake</h3>
<ul>
  <li>The snake is a chain of cells from its head to its tail. It starts as one cell at <code>[0, 0]</code>, which is both the head and the tail.</li>
  <li>On every move the head steps into the next cell. Usually the tail leaves its cell at the same time, so the length stays the same.</li>
  <li>When the snake grows, the tail stays where it is instead. That is the only way the snake gets longer.</li>
</ul>

<h3>Rules for every part</h3>
<ul>
  <li><code>width</code> and <code>height</code> are integers from 1 to 10,000.</li>
  <li><code>direction</code> is always <code>"U"</code>, <code>"D"</code>, <code>"L"</code> or <code>"R"</code>.</li>
  <li><code>food</code> holds up to 10,000 pieces, each inside the grid. A piece never appears on a cell the snake is on at that moment, so the first piece is never at <code>[0, 0]</code>.</li>
  <li>The tests check the value every <code>move</code>, <code>score</code> and <code>length</code> call returns.</li>
  <li>Aim for O(1) per call. Searching the whole body on every move gets slow for a long snake.</li>
</ul>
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
    'Store the state a rule really depends on, not a shortcut for it',
  ],
  summary:
    'Run a snake on a grid with a deque for the body and a set for fast collision checks, get the tail rule exactly right, then let big food grow it by several cells.',
  description,
  levels: [
    {
      level: 1,
      minutes: 25,
      title: 'Move and eat',
      goal: 'move, score and length',
      description: 'The classic game: walls, food in order, and the tail rule.',
      statement: `
<h3>Part 1: move and eat</h3>
<p>Build the classic game. Every piece of food makes the snake one cell longer.</p>

<h3>SnakeGame(width, height, food)</h3>
<p>Start the snake at <code>[0, 0]</code> with length 1 and score 0.
<code>food</code> is a list of cells, like <code>[[1, 2], [0, 1]]</code>.</p>
<ul>
  <li>Only one piece of food is on the grid at a time. <code>food[0]</code> is there from the start. When the snake eats <code>food[i]</code>, <code>food[i + 1]</code> appears.</li>
  <li>A cell listed later holds nothing until its piece appears. An eaten piece is gone.</li>
  <li>After the last piece is eaten, no more food appears. The game goes on.</li>
</ul>

<h3>move(direction)</h3>
<p>Move the snake one cell. Return the score after the move, or <code>-1</code>
if the game is over.</p>
<ul>
  <li>If the game is already over, return <code>-1</code> and change nothing.</li>
  <li>If the head would leave the grid, the game is over. Return <code>-1</code>.</li>
  <li>If the head would land on the snake's body, the game is over. Return <code>-1</code>.</li>
  <li>If the head lands on the food on the grid, the snake eats it. The score goes up by 1, the tail stays where it is, and the next piece appears.</li>
  <li>Otherwise the tail leaves its cell.</li>
</ul>
<p>The move that ends the game does not move the snake, so the score and the
length stay what they were. Once the game is over, it stays over.</p>

<h3>The tail rule</h3>
<p>On a move that does not eat, the tail leaves its cell at the same moment
the head moves. That cell is not body any more, so the head may move into it.</p>
<p>So a snake of length 2 can turn straight back onto its tail. A snake of
length 3 that turns back hits its own body.</p>

<h3>score() and length()</h3>
<ul>
  <li><code>score()</code> returns how many pieces have been eaten. After the game is over it still returns that number, not <code>-1</code>.</li>
  <li><code>length()</code> returns how many cells the snake has, head and tail included. It starts at 1.</li>
</ul>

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
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'Bigger food',
      goal: 'Food that grows the snake by several cells',
      description: 'The follow-up: the same methods, with food that can grow the snake by more than one cell.',
      statement: `
<h3>Part 2: bigger food</h3>
<p>The interviewer's follow-up: "In the real game some food is bigger. A big
piece makes the snake grow by several cells, one cell per move. What changes
in your code?"</p>
<p>The methods stay the same. There is one new rule.</p>

<h3>What changes</h3>
<ul>
  <li>A piece of food can carry a size: <code>[row, col, size]</code>. <code>size</code> is an integer, 1 or more. A plain <code>[row, col]</code> still means size 1.</li>
  <li>The snake keeps a count of the cells it still has to grow. Eating a piece adds its size to that count.</li>
  <li>On every move, if the count is above 0, the tail stays and the count goes down by 1. Otherwise the tail leaves.</li>
  <li>So a piece of size 3 keeps the tail in place on the move that eats it and on the next 2 moves. Growth from several pieces adds up.</li>
  <li>The tail rule now follows the count, not the food. The head may move into the tail's cell only on a move where the tail really leaves. While the snake is still growing, the tail's cell is body.</li>
  <li>The score still goes up by 1 per piece, whatever its size.</li>
</ul>

<h3>Why this is harder</h3>
<p>In Part 1, "the tail stays" and "this move eats" are the same thing, so a
Part 1 snake can decide everything from the current move. Now the tail can stay
on a move that eats nothing, because the snake is still growing from an earlier
piece. The snake has to remember how much growth it still owes, and the tail
rule has to ask that instead of asking whether this move eats.</p>

<h3>Example</h3>
<pre><code>game = SnakeGame(2, 2, [[0, 1, 4]])
game.move("R")    # 1, eats a piece of size 4
game.move("D")    # 1, still growing, so the tail stays
game.move("L")    # 1
game.length()     # 4
game.move("U")    # -1, [0, 0] is the tail, and it is not leaving yet
game.score()      # 1
game.length()     # 4</code></pre>
`,
    },
  ],
  hints: [
    'Part 1: the head is added at one end on every move, and the tail is dropped from the other end on most moves. A deque does both in O(1).',
    'Asking whether a cell is in the deque means scanning it. Keep a set of the same cells beside it, and ask the set.',
    'Work out whether the move eats before you check for a collision. On a move that does not eat, the cell the tail is leaving is free.',
    'Check every way the move can end the game before you change anything. Then a losing move leaves the snake exactly as it was.',
    'Part 2: keep one number, the growth the snake still owes. Eating adds the piece size. On each move, if it is above 0 the tail stays and the number goes down by 1.',
    'Part 2: the tail cell is free only when the tail really leaves on this move. That is when the growth owed, after adding this move\'s food, is 0.',
  ],
  editorial: `
<h3>Part 1: two structures for one body</h3>
<p>A move needs three things fast: the head cell, the tail cell, and whether
some cell is part of the body. A deque ordered from head to tail gives the
first two in O(1). A set of the same cells gives the third in O(1). Neither
gives all three, so keep both, and treat them as one rule: they always hold
exactly the same cells.</p>
<p>That rule is easy to keep, because only two things ever change the body. A
new head goes into both. A dropped tail leaves both. There is no other write.</p>

<pre><code>def _hits_body(self, target, keeps_tail):
    if target not in self._cells:
        return False
    return keeps_tail or target != self._body[-1]</code></pre>
<p>On a move where the tail leaves, its cell is free for the head. The common
bug is to add the new head, then check the set, then drop the tail. By then
the set still holds the tail, and a legal move ends the game. The opposite bug
drops the tail even when the snake eats, so the snake never grows.</p>
<p>Decide, then commit. Work out the target, whether it eats, and both ways to
lose, and only then touch the deque, the set and the score. A losing move then
never leaves the snake half moved.</p>

<h3>Part 2: remember the growth, not the meal</h3>
<p>A Part 1 snake usually computes <code>grows = target == food</code> and
uses it twice: to keep the tail, and to decide whether the tail cell is free.
Big food breaks that. The tail now stays on moves that eat nothing, so
<code>grows</code> has to become state that lives across moves.</p>
<pre><code>owed = self._owed + (size if eats else 0)
keeps_tail = owed &gt; 0
if not self._inside(target) or self._hits_body(target, keeps_tail):
    ...
if keeps_tail:
    owed -= 1
else:
    self._cells.discard(self._body.pop())
self._owed = owed</code></pre>
<ul>
  <li>One counter covers every case. Size 1 food is the Part 1 behaviour, and pieces eaten close together just add up.</li>
  <li>The collision check takes <code>keeps_tail</code>, the same value that decides whether the tail moves. Asking one question in both places is what keeps the two from disagreeing.</li>
  <li>The counter is only saved after the move is known to be legal, so a losing move still changes nothing.</li>
</ul>

<h3>Complexity</h3>
<ul>
  <li><code>move</code>, <code>score</code>, <code>length</code>: O(1).</li>
  <li>Memory: O(L + N) for a snake of length L and N pieces of food. The grid itself is never built, which matters when it is large and the snake is short.</li>
</ul>

<h3>What else they might ask</h3>
<ul>
  <li><strong>Walls inside the grid.</strong> A set of blocked cells, checked next to the body set.</li>
  <li><strong>Open edges.</strong> Leaving one side brings the snake back on the other. The target wraps with <code>% height</code> and <code>% width</code>, and only the body can end the game.</li>
  <li><strong>Random food.</strong> The next piece must land on a free cell. Picking at random and retrying gets slow on a full grid. Keeping a list of free cells, with swap and pop removal, makes each pick O(1).</li>
  <li><strong>Two snakes.</strong> Each snake becomes its own object, and the game checks one body against the other.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./snake-game.tests.json').then((module) => module.default as TestCase[]),
}
