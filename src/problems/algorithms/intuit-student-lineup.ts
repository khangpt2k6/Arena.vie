import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './intuit-student-lineup.leetcode.json'
import referenceJavaScript from './intuit-student-lineup.reference.js?raw'
import referencePython from './intuit-student-lineup.reference.py?raw'
import starterJavaScript from './intuit-student-lineup.starter.js?raw'
import starterPython from './intuit-student-lineup.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>You are given an array <code>parent</code> for students numbered
<code>0</code> to <code>n - 1</code> who are lining up.
<code>parent[i]</code> is the student who must stand somewhere ahead of
student <code>i</code> (not necessarily directly in front), or
<code>-1</code> if student <code>i</code> waits for nobody.</p>
<p>The rules form one or more family trees: following <code>parent</code>
from any student always ends at a student with <code>-1</code> and never
loops.</p>
<p>Implement <code>studentLineup(parent)</code>. Return the lineup, as a list
of student numbers from front to back, that obeys every rule and is the
smallest in lexicographic order: the smallest possible first student, then
among those the smallest possible second student, and so on.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= n &lt;= 10<sup>5</sup></code></li>
  <li><code>parent[i]</code> is <code>-1</code> or a student number other than <code>i</code>, at least one entry is <code>-1</code>, and there are no cycles.</li>
</ul>
<p><strong>Follow-up:</strong> scanning every student to find the smallest
one who may join next is O(n<sup>2</sup>), and hidden cases have 15,000
students. Can you do it in O(n log n)?</p>
`

const source = `
<p>Reconstructed from thin reports. PracHub lists
<a href="https://prachub.com/interview-questions/produce-valid-student-lineup-from-parent-array" target="_blank" rel="noreferrer">"Produce valid student lineup from parent array"</a>
as an Intuit Software Engineer online assessment question dated 11 February
2026. The full statement is locked. The public overview only says it is
about a rooted tree, putting parents before their children, and finding the
lexicographically smallest valid order.</p>
<p>The
<a href="https://www.1point3acres.com/interview/thread/1163280" target="_blank" rel="noreferrer">1point3acres summary</a>
of a US new grad Intuit OA posted 30 January 2026 mentions a question it
calls Student Arrangement next to a SQL string-to-number task and a
Bash file task. The body is behind a login, so it is a guess, not a
confirmation, that the two are the same question.</p>
<p>So the input shape (a parent array with <code>-1</code> for roots,
students numbered from 0), the forest instead of a single tree, and every
example on this page are ours, built only from that overview. Both reports
are full time (new grad) OAs, not intern ones. Ask in the real OA whether
students are numbered from 0 or 1 and what to return if the input has a
cycle.</p>
`

export const intuitStudentLineup: Problem = {
  slug: 'intuit-student-lineup',
  title: 'Student Lineup from a Parent Array',
  difficulty: 'Medium',
  budgetMinutes: 30,
  companies: ['intuit'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Graphs', 'Topological sort', 'Heap', 'Trees'],
  oopFocus: [
    'Turn the parent array into child lists once instead of searching it',
    'Keep the students who may join next in a min-heap',
    'Argue why taking the smallest ready student is always safe',
  ],
  summary:
    'Order students so that each one stands behind their parent, and make the order the smallest possible: a topological sort with a min-heap.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [],
  hints: [
    'At any moment, which students may join the back of the line? Exactly the ones whose parent is already in it, plus the ones with no parent.',
    'To make the line as small as possible at this position, take the smallest of those. Could that ever hurt a later position? Adding a student only frees more students, it never blocks one.',
    'So the answer is a topological sort that always takes the smallest ready student. A min-heap holds the ready students.',
    'Build child lists from the parent array first, so that placing a student frees their children in time proportional to how many there are.',
    'A plain BFS queue gives a valid lineup but not the smallest one: in [2, -1, 1, 1] it puts 3 ahead of 0.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Ahead means anywhere ahead?</strong> Yes, not directly in front. Directly in front would make most inputs impossible.</li>
  <li><strong>Numbered from 0 or 1?</strong> From 0 here, with <code>-1</code> for no parent. Ask; a 1-based version often uses 0 for no parent.</li>
  <li><strong>One tree or several?</strong> Any number of roots here.</li>
  <li><strong>Cycles?</strong> Not here. If they were possible, the heap would run dry before everyone joined, and you would return whatever the task says for "impossible".</li>
</ul>

<h3>Greedy is safe</h3>
<p>Call a student <em>ready</em> when their parent already stands in the
line (or they have none). Whatever lineup you build, the student at the
next position must be ready. Taking the smallest ready student makes this
position as small as it can be. It also never costs a later position:
placing a student only adds to the ready set, so every student who was
ready stays ready and can still be placed later.</p>

<h3>Min-heap topological sort</h3>
<pre><code>def studentLineup(self, parent):
    n = len(parent)
    children = [[] for _ in range(n)]
    ready = []
    for s, p in enumerate(parent):
        if p == -1:
            ready.append(s)
        else:
            children[p].append(s)
    heapq.heapify(ready)
    line = []
    while ready:
        s = heapq.heappop(ready)
        line.append(s)
        for c in children[s]:
            heapq.heappush(ready, c)
    return line</code></pre>
<p>Every student is pushed and popped once: O(n log n) time, O(n) space.
Because each student has one parent, there is no in-degree count to keep:
a child becomes ready the moment its only parent is placed. With several
prerequisites per student (LeetCode 210) you would count them down.</p>
<p>JavaScript has no built-in heap. A small binary heap of numbers is about
30 lines; write it once before the OA so you are not inventing it under the
clock.</p>

<h3>Complexity</h3>
<ul>
  <li>Time O(n log n).</li>
  <li>Space O(n) for the child lists and the heap.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>A FIFO queue (plain BFS). Valid, not smallest.</li>
  <li>DFS from each root, children in order. On <code>[-1, 0, 0, 1]</code> it gives 0, 1, 3, 2, but 2 is ready as soon as 0 stands and is smaller than 3: the answer is 0, 1, 2, 3.</li>
  <li>Scanning all students for the smallest ready one each step: O(n<sup>2</sup>).</li>
  <li>Searching the parent array for children each time a student is placed, also O(n<sup>2</sup>).</li>
  <li>Recursion on a 10,000 long chain, past Python's default recursion limit.</li>
</ul>

<h3>Follow-ups</h3>
<ul>
  <li><strong>Several prerequisites per student.</strong> In-degree counts, same heap: LeetCode 210 with the smallest order.</li>
  <li><strong>Count the valid lineups.</strong> For a forest, n! divided by the product of subtree sizes (LeetCode 1916).</li>
  <li><strong>Largest lineup instead.</strong> A max-heap, same argument.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./intuit-student-lineup.tests.json').then((module) => module.default as TestCase[]),
}
