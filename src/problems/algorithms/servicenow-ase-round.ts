import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './servicenow-ase-round.leetcode.json'
import referenceJavaScript from './servicenow-ase-round.reference.js?raw'
import referencePython from './servicenow-ase-round.reference.py?raw'
import starterJavaScript from './servicenow-ase-round.starter.js?raw'
import starterPython from './servicenow-ase-round.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Four short questions from one technical round, easiest first. Two of them
hide the same trick, so watch for it. Implement the following methods in the
provided <code>Solution</code> class (top-level functions in JavaScript). Each
level adds one method.</p>
`

const source = `
<p>A candidate with about ten months of experience posted their ServiceNow
Associate Software Engineer loop on
<a href="https://www.reddit.com/r/leetcode/comments/1ofkkpz/" target="_blank" rel="noreferrer">Reddit</a>
in October 2025. Technical round 1 had four problems: Find the Duplicate
Number, to be solved with Floyd's slow and fast pointers without changing the
array and in constant extra space; Single Number, in O(n) time and O(1) space;
finding where a linked list's cycle begins, in O(1) extra space; and a zombie
grid, where zombies spread every year and the question is whether every human
is infected within k years.</p>
<p>Find the Duplicate Number also came up in round 1 for a ServiceNow
Associate Machine Learning Engineer intern in January 2026
(<a href="https://leetcode.com/discuss/post/7484229/" target="_blank" rel="noreferrer">LeetCode Discuss</a>).</p>
<p>The levels keep the report's four tasks and rules, easiest first. This
judge has no linked list type, so level 3 hands you the list as an array of
next pointers. The limits and examples are this site's own.</p>
`

export const servicenowAseRound: Problem = {
  slug: 'servicenow-ase-round',
  title: 'One ASE Round: Single, Duplicate, Loop, Zombies',
  difficulty: 'Medium',
  budgetMinutes: 50,
  companies: ['servicenow'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Bit manipulation', 'Two pointers', 'Linked list', 'BFS'],
  oopFocus: [
    'Cancel the pairs with XOR instead of counting them',
    'Read an array of indices as a linked list and find its loop with slow and fast walkers',
    'Spread from every source at once, one breadth-first layer per year',
  ],
  summary:
    'One ServiceNow ASE round, four questions: the value without a pair, the repeated value without extra space, where a linked list loops, and whether zombies take a town within k years.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 5,
      title: 'Single number',
      goal: 'Pairs cancel out',
      description: 'LeetCode 136: the one value without a partner.',
      statement: `
<p>Every value in <code>nums</code> appears exactly twice, except one value
that appears once.</p>
<p>Implement <code>singleNumber(nums)</code>. Return the value that appears
once.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= nums.length &lt;= 3 * 10<sup>4</sup></code></li>
  <li><code>-3 * 10<sup>4</sup> &lt;= nums[i] &lt;= 3 * 10<sup>4</sup></code></li>
  <li>Every value appears twice, except one that appears once.</li>
</ul>
<p><strong>Follow-up:</strong> the interviewer asked for O(n) time and O(1)
extra space. A hash map of counts is O(n) space. What property of XOR gets you
there?</p>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'Find the duplicate',
      goal: 'Read the array as a linked list',
      description: 'LeetCode 287: the repeated value, without changing the array or using extra space.',
      statement: `
<p><code>nums</code> holds <code>n + 1</code> integers, each from
<code>1</code> to <code>n</code>, so some value must repeat. Exactly one
value repeats, and it may appear more than twice.</p>
<p>Implement <code>findDuplicate(nums)</code>. Return the repeated value.</p>
<ul>
  <li>Do not change <code>nums</code>: no sorting it, no marking values in it.</li>
  <li>Use only constant extra space.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= n &lt;= 10<sup>5</sup></code></li>
  <li><code>nums.length == n + 1</code></li>
  <li><code>1 &lt;= nums[i] &lt;= n</code></li>
  <li>Only one value repeats.</li>
</ul>
<p><strong>Follow-up:</strong> a binary search on the value range also uses
O(1) space, in O(n log n) time. The interviewer wanted Floyd's O(n) walk.
Why does index 0 make a safe starting point for it?</p>
`,
    },
    {
      level: 3,
      minutes: 15,
      title: 'Where the loop begins',
      goal: 'Slow and fast walkers again',
      description: 'LeetCode 142 with the list given as next pointers.',
      statement: `
<p>A singly linked list has nodes labelled <code>0</code> to
<code>n - 1</code>, in no particular order. <code>head</code> is the first
node, and <code>nxt[i]</code> is the label of the node after node
<code>i</code>, or <code>-1</code> when node <code>i</code> is the last one.
Every node is on the list.</p>
<p>The list either ends, or its last node points back to an earlier node,
possibly itself, and the walk loops forever.</p>
<p>Implement <code>detectCycle(head, nxt)</code>. Return the label of the
node where the loop begins, or <code>-1</code> if the list ends.</p>
<ul>
  <li>Move through the list only by following <code>nxt</code>, the way you would follow <code>next</code> pointers.</li>
  <li>Aim for O(1) extra space.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= n &lt;= 10<sup>4</sup></code></li>
  <li><code>nxt.length == n</code> and <code>-1 &lt;= nxt[i] &lt;= n - 1</code></li>
  <li><code>0 &lt;= head &lt;= n - 1</code>, and every node can be reached from <code>head</code>.</li>
</ul>
<p><strong>Follow-up:</strong> in the interview this was a real linked list,
and the answer was the node itself. What changes in your code?</p>
`,
    },
    {
      level: 4,
      minutes: 15,
      title: 'Zombie town',
      goal: 'One breadth-first layer per year',
      description: 'Do the zombies infect every human within k years?',
      statement: `
<p><code>grid</code> is a town. <code>0</code> is a wall, <code>1</code> a
human and <code>2</code> a zombie. Each year, every zombie bites the humans
directly above, below, left and right of it, and they become zombies too.
Walls never change, and nothing passes through them.</p>
<p>Implement <code>zombiesWin(grid, k)</code>. Return <code>true</code> if
every human has become a zombie after at most <code>k</code> years (the
zombies win), and <code>false</code> otherwise (the humans win).</p>
<ul>
  <li>A town with no humans is already won by the zombies, even when <code>k</code> is 0.</li>
  <li>A human that no zombie can ever reach keeps the humans winning, whatever <code>k</code> is.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The town has 1 to 200 rows and 1 to 200 columns.</li>
  <li>Every <code>grid[r][c]</code> is <code>0</code>, <code>1</code> or <code>2</code>.</li>
  <li><code>0 &lt;= k &lt;= 10<sup>5</sup></code></li>
</ul>
<p><strong>Follow-up:</strong> return how many years the zombies need, or
<code>-1</code> if they never win. That is LeetCode 994, Rotting Oranges.</p>
`,
    },
  ],
  hints: [
    'Level 1: XOR every value together. A value XORed with itself is 0, and 0 XOR x is x, so the pairs cancel and the single value is what is left.',
    'Level 2: treat index i as a node whose next pointer is nums[i]. No value is 0, so nothing points to index 0: start the walk there. Two indices point at the repeated value, which makes it the entrance of a loop.',
    "Floyd's walk: move slow one step and fast two steps until they meet inside the loop. Then put one walker back at the start and move both one step at a time. They meet at the entrance.",
    'Level 3: the same two phases with nxt as the pointers. Stop as soon as fast, or the node after it, is -1: the list ends and there is no loop.',
    'Level 4: start a breadth-first search from every zombie at once. Each layer of the search is one year. Keep a count of humans left, and stop after k layers or when a layer bites nobody.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Level 1:</strong> is extra space allowed? The interviewer said O(1), which rules out a set or a counter.</li>
  <li><strong>Level 2:</strong> can I sort the array, or mark visited values by negating them? No: the array must not change. That leaves Floyd, or a binary search on the value range.</li>
  <li><strong>Level 3:</strong> can the loop start at the head, or be a single node pointing to itself? Yes to both.</li>
  <li><strong>Level 4:</strong> do all zombies spread at the same time, and does a new zombie bite in the year it was bitten? Same time, and no: it starts biting the next year.</li>
</ul>

<h3>Level 1: XOR cancels pairs</h3>
<pre><code>def singleNumber(self, nums):
    result = 0
    for value in nums:
        result ^= value
    return result</code></pre>
<p>XOR is its own inverse and the order does not matter, so every pair
cancels out wherever its two copies sit. O(n) time, O(1) space. Negative
values work the same way.</p>

<h3>Level 2: the array is a linked list</h3>
<pre><code>def findDuplicate(self, nums):
    slow = fast = 0
    while True:
        slow = nums[slow]
        fast = nums[nums[fast]]
        if slow == fast:
            break
    slow = 0
    while slow != fast:
        slow = nums[slow]
        fast = nums[fast]
    return slow</code></pre>
<p>Draw an arrow from every index <code>i</code> to <code>nums[i]</code>.
There are n + 1 indices and only n possible targets, so the walk from index 0
must eventually revisit something and loop. The node where the walk enters the
loop has two arrows pointing at it, one from the path and one from inside the
loop, and two arrows mean two indices hold that value: the duplicate. Index 0
is a safe start because no value is 0, so no arrow points back to it and it is
never inside the loop.</p>

<h3>Level 3: the same walk with real pointers</h3>
<pre><code>def detectCycle(self, head, nxt):
    slow = fast = head
    while fast != -1 and nxt[fast] != -1:
        slow = nxt[slow]
        fast = nxt[nxt[fast]]
        if slow == fast:
            a, b = head, slow
            while a != b:
                a, b = nxt[a], nxt[b]
            return a
    return -1</code></pre>
<p>Why the second phase works: say the loop starts <code>F</code> steps from
the head and the walkers meet <code>a</code> steps into the loop, whose length
is <code>C</code>. Fast walked twice as far as slow, so
<code>2(F + a) = F + a + mC</code>, which gives <code>F = mC - a</code>.
Walking <code>F</code> steps from the meeting point lands on the loop start,
and so does walking <code>F</code> steps from the head. A set of visited
labels also works, in O(n) space, and is a fine first answer to say out loud
before you improve it.</p>

<h3>Level 4: multi-source breadth-first search</h3>
<pre><code>def zombiesWin(self, grid, k):
    humans = sum(row.count(1) for row in grid)
    frontier = [(r, c) for r, row in enumerate(grid)
                for c, cell in enumerate(row) if cell == 2]
    bitten, years = set(), 0
    while humans and frontier and years &lt; k:
        years += 1
        frontier = [cell for z in frontier for cell in self.bite(grid, z, bitten)]
        humans -= len(frontier)
    return humans == 0</code></pre>
<p>Put every zombie in the first layer, so they all spread together. Each
layer is one year, and a human joins the next layer the first time a zombie
reaches it, so nobody is bitten twice. Stop when the humans are gone, when a
year bites nobody (the rest are walled off), or when k years have passed.
Running a separate search from each zombie gets the timing wrong and costs
O(zombies &times; cells).</p>

<h3>Complexity</h3>
<ul>
  <li>Level 1: O(n) time, O(1) space.</li>
  <li>Level 2: O(n) time, O(1) space.</li>
  <li>Level 3: O(n) time, O(1) space.</li>
  <li>Level 4: O(rows &times; cols) time and space.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Level 1: a sum trick (twice the sum of distinct values minus the sum) needs a set, so it is not O(1) space.</li>
  <li>Level 2: sorting or negating values changes the array. A set is O(n) space. Both break the rules the interviewer set.</li>
  <li>Level 2: starting phase one at index 0 and phase two at <code>nums[0]</code>, or the other way round. Both phases must start from the same node.</li>
  <li>Level 3: checking only <code>fast != -1</code> and then reading <code>nxt[nxt[fast]]</code> past the end.</li>
  <li>Level 4: updating the grid while scanning it, so a fresh zombie bites again in the same year.</li>
  <li>Level 4: forgetting that a town with no humans is a zombie win, and that a town with no zombies but some humans never is.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Single Number II</strong> (LeetCode 137): every other value appears three times. Count each bit modulo 3.</li>
  <li><strong>Linked List Cycle</strong> (LeetCode 141): only say whether there is a loop.</li>
  <li><strong>Happy Number</strong> (LeetCode 202): the same slow and fast walk on a sequence of numbers.</li>
  <li><strong>Rotting Oranges</strong> (LeetCode 994): the number of years, or -1.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./servicenow-ase-round.tests.json').then((module) => module.default as TestCase[]),
}
