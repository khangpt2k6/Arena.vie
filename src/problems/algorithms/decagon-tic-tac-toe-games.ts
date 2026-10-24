import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './decagon-tic-tac-toe-games.leetcode.json'
import referenceJavaScript from './decagon-tic-tac-toe-games.reference.js?raw'
import referencePython from './decagon-tic-tac-toe-games.reference.py?raw'
import starterJavaScript from './decagon-tic-tac-toe-games.starter.js?raw'
import starterPython from './decagon-tic-tac-toe-games.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>How many different games of tic-tac-toe are there? Count them by playing
every one: place a mark, see if it ends the game, go deeper, take the mark
back. First from a given 3 by 3 position, then split by who wins, then on
other board sizes and line lengths, where plain backtracking gets too slow.
Each level adds one method to <code>class Solution</code> in Python, or one
function in JavaScript.</p>
`

const source = `
<p>An AI Engineer candidate wrote up their first Decagon coding round (July
2026) on
<a href="https://prachub.com/interview-experiences/decagon-ai-engineer-interview-experience-a-tic-tac-toe-sequence-counting-problem-in-the-coding-round" target="_blank" rel="noreferrer">PracHub</a>:
X and O alternate on a 3 by 3 board, X first, the game ends at the first
three in a row or a full board, and different move orders count as
different games. The answer is 255168. The interviewer first asked for an
estimate of the order of magnitude, and 9! = 362880 is the bound. A Software
Engineer candidate got the same question as round 2 of a July 2026 technical
screen, also on
<a href="https://prachub.com/interview-experiences/decagon-software-engineer-interview-experience-shopping-cart-versioning-then-rejected-on-tic-tac-toe" target="_blank" rel="noreferrer">PracHub</a>,
got stuck on the backtracking for a while, finished, and was rejected. A
<a href="https://www.glassdoor.com/Interview/Decagon-Software-Engineer-Interview-Questions-EI_IE2972902.0,7_KO8,25.htm" target="_blank" rel="noreferrer">Glassdoor review</a>
of a 45 minute phone screen (June 2026) describes counting the possible
games, with the interviewer watching running time and memory.</p>
<p>The question has variants. PracHub lists
<a href="https://prachub.com/coding-questions/count-complete-tic-tac-toe-game-sequences" target="_blank" rel="noreferrer">counting from a reachable board</a>
(July 2026) and
<a href="https://prachub.com/interview-questions/enumerate-4x4-tic-tac-toe-games" target="_blank" rel="noreferrer">a 4 by 4 board with three in a row</a>
(onsite, March 2026). The
<a href="https://www.1point3acres.com/interview/company/decagon" target="_blank" rel="noreferrer">1point3acres Decagon list</a>
has two more threads, an
<a href="https://www.1point3acres.com/interview/thread/1183081" target="_blank" rel="noreferrer">AI Engineer phone screen</a>
(July 2026) and a
<a href="https://www.1point3acres.com/interview/thread/1192581" target="_blank" rel="noreferrer">Software Engineer phone screen</a>
(posted October 2026), and InterviewDB counts 6 reports of "Game Sequence",
the latest in August 2026. None of these is an intern loop.</p>
<p>Level 1 is the reported question, given a starting position so the
tests can vary. Level 2, the split by outcome, is not from a report. Level 3
follows the 4 by 4 variant and the Glassdoor note on running time: its
boards are sized so that only a search that remembers positions it has
already counted finishes in time.</p>
`

export const decagonTicTacToeGames: Problem = {
  slug: 'decagon-tic-tac-toe-games',
  title: 'Count Tic-Tac-Toe Games',
  difficulty: 'Medium',
  budgetMinutes: 45,
  companies: ['decagon'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Backtracking', 'Recursion', 'Memoization', 'Matrix'],
  oopFocus: [
    'Place, recurse, then take the mark back: that undo is the backtracking',
    'Check only the lines through the cell just played',
    'Cache by position, since the player to move follows from the board',
  ],
  summary:
    'Count every legal tic-tac-toe game from a position, then split the count by who wins, then on other board sizes and line lengths with memoization.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 20,
      title: 'Count the games',
      goal: 'Backtracking that stops at the first win',
      description: 'The number of distinct games from a 3 by 3 position.',
      statement: `
<p><code>board</code> is a 3 by 3 tic-tac-toe position, three strings of
<code>'X'</code>, <code>'O'</code> and <code>'.'</code> for an empty cell. It
was reached by legal play: X moved first and the players alternated, so X
is to move when both have the same number of marks, and O otherwise.</p>
<p>From this position, play on in every possible way. A game ends the
moment a player has three in a row (a row, a column or a diagonal), or when
the board is full. Return the number of different games, where a game is
the sequence of moves played from <code>board</code> to the end. Two games
that reach the same final board in a different order are different games.</p>
<ul>
  <li>If the game is already over on <code>board</code>, there is exactly one way to finish it, playing no moves. Return 1.</li>
  <li>From the empty board the answer is 255168.</li>
</ul>
<p>Write <code>countGames(board)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>board</code> is 3 strings of length 3, reachable by legal play.</li>
</ul>
<p><strong>Follow-up:</strong> before you write it, estimate the answer for
the empty board. What is an upper bound, and why is the real count lower?</p>
`,
    },
    {
      level: 2,
      minutes: 10,
      title: 'By outcome',
      goal: 'Three counters instead of one',
      description: 'Split the count into X wins, O wins and draws.',
      statement: `
<p>Same position and rules as level 1. Return
<code>[xWins, oWins, draws]</code>: how many of the games end with X
completing a line, with O completing a line, and with a full board and no
line.</p>
<ul>
  <li>The three numbers add up to the level 1 answer.</li>
  <li>A board that is already over counts as one game of its result: <code>[1, 0, 0]</code> if X has a line, <code>[0, 1, 0]</code> if O has one, <code>[0, 0, 1]</code> if it is full with no line.</li>
  <li>The last move can fill the board and complete a line at once. That is a win, not a draw.</li>
</ul>
<p>Write <code>countOutcomes(board)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The level 1 constraints hold.</li>
</ul>
`,
    },
    {
      level: 3,
      minutes: 15,
      title: 'Any board, any k',
      goal: 'The same search, remembering positions',
      description: 'Other board sizes and line lengths, fast enough to finish.',
      statement: `
<p>Now the board is <code>board.length</code> rows by
<code>board[0].length</code> columns, and a player wins with <code>k</code>
of their marks in a row: <code>k</code> consecutive cells in a row, a
column, or either diagonal direction. Everything else is as in level 2:
X moved first, the position is reachable, and the game ends at the first
line of <code>k</code> or a full board. Return
<code>[xWins, oWins, draws]</code>.</p>
<ul>
  <li>A line of <code>k</code> may not fit on the board at all. Then every game ends in a draw.</li>
  <li>On a 4 by 4 board with <code>k = 3</code>, each row holds two lines: columns 0 to 2 and columns 1 to 3.</li>
</ul>
<p>Write <code>countOutcomesK(board, k)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= rows, cols &lt;= 6</code> and <code>rows * cols &lt;= 16</code></li>
  <li>At most 10 cells are empty.</li>
  <li><code>1 &lt;= k &lt;= 5</code></li>
</ul>
<p><strong>Follow-up:</strong> hidden cases have 10 empty cells, with a 2
second limit. Backtracking over every move order visits millions of
sequences and runs past it. But many orders lead to the same position, and
the games that can follow depend only on the position. What can you
remember?</p>
`,
    },
  ],
  hints: [
    'Level 1: write count(board) that returns the number of games from board. Find whose turn it is from the counts of X and O.',
    'For each empty cell: place the mark, and if it completes a line, that is one finished game. If it was the last empty cell, that is one finished game too (a draw). Otherwise add count of the new board. Then remove the mark.',
    'Check only the lines that pass through the cell you just played. A line elsewhere cannot have changed, and the board was not over before the move.',
    'Do not forget the board that is already over before any move. It has exactly one game.',
    'Level 2: return three counts instead of one and add them up the same way.',
    'Level 3: build the list of lines once: for every cell and each of the four directions (right, down, down-right, down-left), the k cells starting there, if they fit.',
    'The games that can follow a position depend only on the position, because the player to move follows from the counts. Store the answer per position, keyed by the board as a string or as two bitmasks.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Do move orders count?</strong> Yes. Two games with the same final board but different orders are different. Counting final boards instead gives a much smaller number (958 for 3 by 3), so ask.</li>
  <li><strong>Does the game stop at the first win?</strong> Yes. Playing on after a win counts games that never happen.</li>
  <li><strong>Symmetry?</strong> Rotations and reflections are different games here.</li>
  <li><strong>Estimate first.</strong> The report's interviewer asked for one. Every game is at most 9 moves, and filling the board in every order gives 9! = 362880. Games that end early remove whole subtrees, so the real count is lower: 255168.</li>
</ul>

<h3>Level 1: place, recurse, undo</h3>
<pre><code>def count(cells):
    mark = "X" if cells.count("X") == cells.count("O") else "O"
    empty = [i for i, ch in enumerate(cells) if ch == "."]
    total = 0
    for i in empty:
        cells[i] = mark
        if wins(cells, i, mark) or len(empty) == 1:
            total += 1                  # the game ends here
        else:
            total += count(cells)
        cells[i] = "."                  # backtrack
    return total</code></pre>
<p>The tree from the empty board has about 550,000 nodes, so plain
backtracking is fast enough for 3 by 3. The win check only needs the lines
through cell <code>i</code>: at most 4 of them.</p>

<h3>Level 2: three counters</h3>
<p>Return <code>(x_wins, o_wins, draws)</code> from each call and add the
tuples. A move that wins counts for the player who made it, and a move that
fills the last cell without a line counts as a draw. Check the win before
the full board: the last move can do both.</p>

<h3>Level 3: memoize the position</h3>
<pre><code>@lru_cache(maxsize=None)
def count(state):                        # the board as one string
    mark = "X" if state.count("X") == state.count("O") else "O"
    x = o = d = 0
    empty = [i for i, ch in enumerate(state) if ch == "."]
    for i in empty:
        nxt = state[:i] + mark + state[i + 1:]
        if any(all(nxt[j] == mark for j in line) for line in through[i]):
            if mark == "X": x += 1
            else: o += 1
        elif len(empty) == 1:
            d += 1
        else:
            a, b, c = count(nxt)
            x += a; o += b; d += c
    return (x, o, d)</code></pre>
<p>With 10 empty cells there are 10! = 3,628,800 move orders but at most
3<sup>10</sup> = 59,049 positions, and far fewer that are reachable. Each
position is solved once. This is the running time and memory trade the
Glassdoor report hints at: the cache costs memory per position, and buys
back a factor of about the number of orders per position.</p>
<p>Bitmasks make it faster still: one integer for X's cells, one for O's,
each line as a mask, and a win is <code>(mine &amp; line) == line</code>.</p>

<h3>Complexity</h3>
<ul>
  <li>Level 1 and 2: O(number of game tree nodes), about 550,000 for the empty 3 by 3 board.</li>
  <li>Level 3: O(P x e) for P reachable positions with e empty cells each, and O(P) memory for the cache.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Recursing after a winning move, so games go on after they ended.</li>
  <li>Calling a full board a draw before checking whether the last move won.</li>
  <li>Passing the player down instead of deriving it, then getting it wrong for a board where O is to move.</li>
  <li>Forgetting to take the mark back, so the next branch starts from the wrong board.</li>
  <li>Treating a board that is already won as 0 games.</li>
  <li>Level 3: only checking lines that start at the played cell. A line of k can have the new cell in any of its k places.</li>
  <li>Keying the cache on the board and the player separately when the player already follows from the board. Harmless, but it shows you have not noticed.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Who wins with perfect play?</strong> Minimax over the same tree: X picks the child best for X, O the child best for O. From the empty 3 by 3 board it is a draw. PracHub lists that version too.</li>
  <li><strong>Return the games, not the count.</strong> 255,168 sequences of up to 9 moves fit in memory, but a 4 by 4 board does not. Stream them with a generator.</li>
  <li><strong>Use symmetry.</strong> Cache by the canonical form of the board (the smallest of its 8 rotations and reflections). For counting ordered games every symmetric position has the same count, so it is safe.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./decagon-tic-tac-toe-games.tests.json').then((module) => module.default as TestCase[]),
}
