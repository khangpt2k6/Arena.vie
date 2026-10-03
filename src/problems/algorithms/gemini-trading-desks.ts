import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './gemini-trading-desks.leetcode.json'
import referenceJavaScript from './gemini-trading-desks.reference.js?raw'
import referencePython from './gemini-trading-desks.reference.py?raw'
import starterJavaScript from './gemini-trading-desks.starter.js?raw'
import starterPython from './gemini-trading-desks.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Part of the Gemini online assessment set. Count connected groups of
trading desks on a floor plan, in LeetCode's format. It is LeetCode 200,
Number of Islands, with hidden cases large enough that a recursive flood fill
runs out of stack.</p>
`

export const geminiTradingDesks: Problem = {
  slug: 'gemini-trading-desks',
  title: 'Connected Trading Desks',
  difficulty: 'Medium',
  budgetMinutes: 30,
  companies: ['gemini'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Graphs', 'Grid', 'DFS', 'BFS', 'Union-find'],
  oopFocus: [
    'Treat a grid as a graph whose edges are the four neighbours',
    'Flood fill with an explicit stack or queue, not recursion',
    'Mark a cell when it is pushed, not when it is popped',
  ],
  summary:
    'Count the pods on a trading floor: groups of desks that touch up, down, left or right. Grids are big enough that the flood fill has to be iterative.',
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      title: 'Count the pods',
      goal: 'Count groups of edge-connected desks on a grid',
      description: 'Count connected groups of desks on a floor plan.',
      statement: `
<p>A trading floor is drawn as a grid. <code>grid[r][c]</code> is
<code>"1"</code> when there is a desk in that cell and <code>"0"</code> when
the cell is empty.</p>
<p>Two desks are in the same pod when you can walk from one to the other
through desks, moving one cell up, down, left or right at a time. Diagonal
neighbours do not connect. Return the number of pods on the floor.</p>
<p>Write <code>countPods(grid)</code>. You may change <code>grid</code> while
you work; the judge only reads the number you return.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= grid.length, grid[r].length &lt;= 150</code>, and every row has the same length.</li>
  <li>Each <code>grid[r][c]</code> is <code>"0"</code> or <code>"1"</code>, a one character string.</li>
</ul>
<p><strong>Follow-up:</strong> one hidden floor is a single pod that snakes
through more than 11,000 desks. A recursive flood fill goes that many calls
deep, past Python's limit of about 1,000 and close to a browser's stack. Can
you flood fill with a stack or queue you manage yourself?</p>
<p><strong>Where this comes from</strong></p>
<p>From prep-site lists (TechPrep, Dataford) that collect questions for
Gemini's online assessment. No round report quotes this exact prompt, so treat
it as likely practice rather than a known question.</p>
`,
    },
  ],
  hints: [
    'Scan every cell. A desk you have not visited yet starts a new pod, so add one to the count.',
    'Then visit every desk in that pod so the scan never counts it again. Push the start cell on a stack and loop: pop a cell, push each unvisited desk neighbour.',
    'Mark a cell as visited when you push it. Marking when you pop lets the same cell be pushed several times.',
    'The cells hold the strings "1" and "0", not numbers. grid[r][c] == 1 is never true.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Do diagonals connect?</strong> No. Only the four edge neighbours.</li>
  <li><strong>Strings or numbers?</strong> One character strings, <code>"1"</code> and <code>"0"</code>, as on LeetCode. Comparing with the number 1 counts nothing.</li>
  <li><strong>May I edit the grid?</strong> Yes here. Say it out loud anyway, since in production code overwriting the caller's data is a side effect.</li>
</ul>

<h3>Approach: scan plus an iterative flood fill</h3>
<pre><code>pods = 0
for r in range(rows):
    for c in range(cols):
        if grid[r][c] == "1" and not seen[r][c]:
            pods += 1
            seen[r][c] = True
            stack = [(r, c)]
            while stack:
                y, x = stack.pop()
                for ny, nx in ((y+1, x), (y-1, x), (y, x+1), (y, x-1)):
                    if in_bounds(ny, nx) and grid[ny][nx] == "1" and not seen[ny][nx]:
                        seen[ny][nx] = True
                        stack.append((ny, nx))</code></pre>
<p>A <code>deque</code> with <code>popleft</code> turns it into BFS. The
count is the same. Writing <code>"0"</code> over each visited desk works
instead of a <code>seen</code> grid when editing the input is allowed.</p>

<h3>Approach 2: union-find</h3>
<p>Start with one set per desk and union each desk with its right and lower
neighbour. The answer is the number of sets left. More code, but it extends
to the follow-up where desks are added one at a time.</p>

<h3>Complexity</h3>
<ul>
  <li>Time O(R x C). Each cell is pushed at most once and looks at four neighbours.</li>
  <li>Space O(R x C) for <code>seen</code> and, in the worst case, the stack.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Recursive DFS. It is the textbook answer and it fails here: Python raises <code>RecursionError</code> at about 1,000 frames, and the 11,000 desk snake goes far deeper. Raising the limit with <code>sys.setrecursionlimit</code> moves the problem into the interpreter's C stack, which can crash outright.</li>
  <li>Marking visited on pop instead of on push, which can push a cell many times and blow up the stack's size.</li>
  <li>Comparing with the number <code>1</code> instead of the string <code>"1"</code>.</li>
  <li>Assuming the grid is square. Use <code>len(grid[0])</code> for the width.</li>
</ul>

<h3>Follow-ups</h3>
<ul>
  <li><strong>Desks added one at a time.</strong> Return the pod count after each addition (LeetCode 305). Union-find does each in near constant time; a flood fill per addition does not.</li>
  <li><strong>The largest pod.</strong> Count cells during each flood fill and keep the maximum.</li>
  <li><strong>Distinct pod shapes.</strong> Record each pod's cells relative to its first cell and put that signature in a set (LeetCode 694).</li>
  <li><strong>A floor too big for memory.</strong> Process it a row band at a time with union-find over the boundary rows.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./gemini-trading-desks.tests.json').then((module) => module.default as TestCase[]),
}
