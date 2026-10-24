import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './mongodb-valid-sudoku.leetcode.json'
import referenceJavaScript from './mongodb-valid-sudoku.reference.js?raw'
import referencePython from './mongodb-valid-sudoku.reference.py?raw'
import starterJavaScript from './mongodb-valid-sudoku.starter.js?raw'
import starterPython from './mongodb-valid-sudoku.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Check a Sudoku board for repeats, then report every cell that breaks a
rule on a board of any size, then fill a board in. Level 1 is LeetCode 36,
level 3 is LeetCode 37. Each level adds one method to
<code>class Solution</code> in Python, or one function in JavaScript.</p>
<p>The rules are the usual ones. A board of side <code>n = k &times; k</code>
is split into <code>n</code> rows, <code>n</code> columns and
<code>n</code> boxes of <code>k &times; k</code> cells. A value may appear
at most once in each row, each column and each box.</p>
`

const source = `
<p>A MongoDB SWE intern candidate in New York wrote on
<a href="https://www.glassdoor.com/Interview/MongoDB-Interview-E433703-RVW97050876.htm" target="_blank" rel="noreferrer">Glassdoor</a>
(review posted April 2025) that the coding interview, run on the Karat
platform, had two questions. One was checking a Sudoku board, with its time
complexity; the candidate did not recall the other. That is LeetCode 36,
level 1 here.</p>
<p>Another US intern who got an offer
(<a href="https://www.glassdoor.com/Interview/MongoDB-Interview-E433703-RVW95360983.htm" target="_blank" rel="noreferrer">Glassdoor</a>,
February 2025) describes the same screen: a Karat technical interview with
two LeetCode questions, easy then medium, and time complexity analysis. So
expect to finish level 1 in about 20 minutes and still have time to state
the complexity.</p>
<p>Levels 2 and 3 are not from a report. Level 2 is the kind of follow-up a
Karat second part uses (report every bad cell, not just whether one exists,
on any board size). Level 3 is LeetCode 37, marked as a stretch.</p>
`

export const mongodbValidSudoku: Problem = {
  slug: 'mongodb-valid-sudoku',
  title: 'Valid Sudoku, Then Find Every Clash',
  difficulty: 'Medium',
  budgetMinutes: 30,
  companies: ['mongodb'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Hash set', 'Matrix', 'Counting', 'Backtracking'],
  oopFocus: [
    'Map a cell to its box with integer division once, and reuse it everywhere',
    'Count per unit first, then decide per cell, instead of comparing cells pairwise',
    'Keep the row, column and box sets in step with the board while backtracking',
  ],
  summary:
    'Check a 9 x 9 Sudoku board for repeats in any row, column or box, list every clashing cell on an n x n board, then solve a board by backtracking.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 10,
      title: 'Valid Sudoku',
      goal: 'One pass, three sets',
      description: 'LeetCode 36: is a partly filled 9 x 9 board free of repeats?',
      statement: `
<p><code>board</code> is a 9 &times; 9 grid of one character strings: a
digit from <code>"1"</code> to <code>"9"</code>, or <code>"."</code> for a
blank. Decide whether the digits written so far break a Sudoku rule. Return
<code>false</code> if some digit shows up twice in one row, one column or
one of the nine 3 &times; 3 boxes, and <code>true</code> if none does.</p>
<ul>
  <li>Blanks are ignored.</li>
  <li>Whether the blanks can be filled in is not your problem here. A grid with no repeats is valid even if it has no way to finish.</li>
</ul>
<p>Write <code>isValidSudoku(board)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>board</code> is 9 &times; 9, and each cell is a digit <code>"1"</code> to <code>"9"</code> or <code>"."</code>.</li>
</ul>
<p><strong>Follow-up:</strong> the Karat interviewer asks for the time
complexity. What is it for a 9 &times; 9 board, and for an
n &times; n one?</p>
`,
    },
    {
      level: 2,
      minutes: 20,
      title: 'Every clash, any size',
      goal: 'Count per unit, then judge each cell',
      description: 'List every cell that repeats a value in its row, column or box, on an n x n board.',
      statement: `
<p>Now the board is a square of numbers. Its side is
<code>n = k &times; k</code> for some <code>k &gt;= 1</code>, so it splits
into <code>n</code> boxes of <code>k &times; k</code> cells. A cell holds
<code>0</code> when it is empty, or a value from <code>1</code> to
<code>n</code>.</p>
<p>A filled cell <strong>clashes</strong> when some other filled cell in the
same row, the same column or the same box holds the same value. Return the
position <code>[row, col]</code> of every clashing cell, sorted by row and
then by column. Return an empty list when nothing clashes.</p>
<ul>
  <li>Both cells of a clash are reported, and a cell is reported once even if it clashes in more than one way.</li>
  <li>Rows and columns are numbered from 0.</li>
</ul>
<p>Write <code>findConflicts(board)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>n</code> is 1, 4, 9, 16 or 25.</li>
  <li><code>0 &lt;= board[r][c] &lt;= n</code></li>
</ul>
<p><strong>Follow-up:</strong> comparing every cell with every other cell
in its row, column and box costs O(n<sup>3</sup>). Can you do it in
O(n<sup>2</sup>), one look at each cell?</p>
`,
    },
    {
      level: 3,
      minutes: 25,
      stretch: true,
      title: 'Solve it',
      goal: 'Backtrack over the empty cells',
      description: 'LeetCode 37: fill in a 9 x 9 board in place.',
      statement: `
<p>Now finish the puzzle. <code>board</code> has the level 1 format. Write a
digit into every blank so that no row, column or 3 &times; 3 box holds a
digit twice. Once every blank is filled, each row, column and box holds all
nine digits.</p>
<ul>
  <li>Change <code>board</code> in place and return nothing. The judge prints the board after the call.</li>
  <li>Each board here can be finished in exactly one way.</li>
</ul>
<p>Write <code>solveSudoku(board)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>board</code> is 9 &times; 9, and each cell is a digit or <code>"."</code>.</li>
  <li>There is exactly one way to finish the board.</li>
</ul>
<p><strong>Follow-up:</strong> plain backtracking in row order is fast on
these boards. On a hard one, filling the empty cell with the fewest options
first prunes far more. Why?</p>
`,
    },
  ],
  hints: [
    'Level 1: walk the 81 cells once. For each digit, ask three questions: seen in this row, this column, this box?',
    'Box number for cell (r, c): (r // 3) * 3 + c // 3. Or use the pair (r // 3, c // 3) as the key.',
    'One set of strings like "row 4 has 7", "col 2 has 7", "box 1,0 has 7" does the job of 27 separate sets.',
    'Level 2: you cannot stop at the first repeat any more. Count how many times each value appears in each row, column and box. Then a cell clashes if any of its three counts is above 1.',
    'With n = k * k, the box of (r, c) is (r // k, c // k). Find k as the integer square root of n.',
    'Level 3: list the empty cells. Try each digit the row, column and box still allow, recurse to the next empty cell, and undo the digit if the recursion fails.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Valid or solvable?</strong> Valid only: no repeats among the filled cells. A board with no repeats can still have no solution. Saying this out loud is part of what the question checks.</li>
  <li><strong>What is in a cell?</strong> Digits as strings and <code>"."</code> at level 1, as on LeetCode. Ask if you are unsure.</li>
  <li><strong>Is the board always 9 &times; 9?</strong> At level 1, yes. Level 2 asks for any <code>k &times; k</code> box size.</li>
</ul>

<h3>Level 1: three questions per cell</h3>
<pre><code>def isValidSudoku(self, board):
    seen = set()
    for r in range(9):
        for c in range(9):
            d = board[r][c]
            if d == ".":
                continue
            keys = (("row", r, d), ("col", c, d), ("box", r // 3, c // 3, d))
            if any(key in seen for key in keys):
                return False
            seen.update(keys)
    return True</code></pre>
<p>Nine sets per kind (<code>rows[9]</code>, <code>cols[9]</code>,
<code>boxes[9]</code>) work just as well and read a little more plainly in
Java or C++. A third way is a 9 bit mask per row, column and box.</p>
<p><strong>Complexity.</strong> A 9 &times; 9 board is a fixed size, so
strictly speaking it is O(1). Say that, then give the useful answer: for an
n &times; n board it is O(n<sup>2</sup>) time, one look at each cell, and
O(n<sup>2</sup>) space for the sets in the worst case.</p>

<h3>Level 2: count first, decide after</h3>
<p>Level 1 can stop at the first repeat. Here every clashing cell is
needed, including the first copy of a value, which looked fine when you
reached it. So make two passes: count each value per row, per column and per
box, then report each cell whose value has a count above 1 in any of its
three units.</p>
<pre><code>k = isqrt(n)
for r, c with value v != 0:
    rows[r, v] += 1; cols[c, v] += 1; boxes[r // k, c // k, v] += 1
for r in range(n):
    for c in range(n):
        v = board[r][c]
        if v and (rows[r, v] &gt; 1 or cols[c, v] &gt; 1 or boxes[r // k, c // k, v] &gt; 1):
            out.append([r, c])</code></pre>
<p>The second pass goes row by row, so the output is sorted with no sort.
O(n<sup>2</sup>) time and space. Taking the square root as a float and
truncating is fine for these sizes; <code>math.isqrt</code> is exact.</p>

<h3>Level 3: backtracking</h3>
<p>Collect the empty cells. For the next empty cell, try every digit its
row, column and box do not have yet, place it, update the three sets, and
recurse. If the recursion fails, take the digit back out and try the next.
When no empty cell is left, the board is solved.</p>
<p>Keeping the sets in step with the board is what makes each check O(1).
Rescanning the row, column and box for every try works too, at nine times
the cost. In the worst case backtracking is exponential, but a board with
one solution and a reasonable number of clues collapses quickly. Choosing
the empty cell with the fewest options first (the "most constrained
variable" rule) is the standard speed-up, and it is what makes hard
puzzles finish in milliseconds.</p>

<h3>Common traps</h3>
<ul>
  <li>Wrong box index: <code>r // 3 + c // 3</code> gives 5 values, not 9. It must be <code>(r // 3) * 3 + c // 3</code>, or the pair.</li>
  <li>Checking empty cells: <code>"."</code> repeats on almost every board.</li>
  <li>Level 2: reporting only the second copy of a value, or reporting a cell twice when it clashes in its row and its box.</li>
  <li>Level 2: hard coding 3 for the box size.</li>
  <li>Level 3: returning the board instead of changing it in place, or forgetting to reset a cell to <code>"."</code> when backtracking out of it.</li>
</ul>

<h3>A related check</h3>
<p>Given an n &times; n matrix, does every row and every column contain
each number from 1 to n exactly once? Level 2's counting answers it with the
boxes left out, plus a check that every value is between 1 and n.</p>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./mongodb-valid-sudoku.tests.json').then((module) => module.default as TestCase[]),
}
