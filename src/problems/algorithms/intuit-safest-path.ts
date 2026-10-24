import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './intuit-safest-path.leetcode.json'
import referenceJavaScript from './intuit-safest-path.reference.js?raw'
import referencePython from './intuit-safest-path.reference.py?raw'
import starterJavaScript from './intuit-safest-path.starter.js?raw'
import starterPython from './intuit-safest-path.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>A square map has <code>n</code> rows and <code>n</code> columns. A cell
with <code>grid[r][c] = 1</code> has a thief in it, and a cell with
<code>0</code> is empty. You walk from the top-left cell
<code>(0, 0)</code> to the bottom-right cell <code>(n - 1, n - 1)</code>,
one step up, down, left or right at a time, and any cell may be crossed,
even one with a thief.</p>
<p>Judge a route by its closest call: the smallest Manhattan distance
<code>|r1 - r2| + |c1 - c2|</code> from a cell you stand on (the first and
last included) to any thief anywhere on the map. Return the best closest
call any route can achieve.</p>
<p>Write <code>maximumSafenessFactor(grid)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The map is square, from 1 x 1 up to 400 x 400.</li>
  <li>Every cell is 0 or 1, and at least one cell holds a thief.</li>
</ul>
<p><strong>Follow-up:</strong> measuring each cell against every thief is
O(n<sup>2</sup> &middot; thieves), and a hidden case is 160 x 160 with
about 2,500 thieves. Can you get every cell's distance in O(n<sup>2</sup>),
then find the best path without trying paths one by one?</p>
`

const source = `
<p>LeetCode 2812, Find the Safest Path in a Grid. The
<a href="https://www.1point3acres.com/interview/company/intuit" target="_blank" rel="noreferrer">1point3acres Intuit page</a>
lists a post titled "Intuit Fulltime Software Engineer Online Assessment
Overview", new grad, October to December 2025 season, posted 17 March 2026.
The
<a href="https://www.1point3acres.com/interview/thread/1169055" target="_blank" rel="noreferrer">post's public summary</a>
says the 90 minute OA covered SQL, Bash and LeetCode 2812. The body is
behind a login, so the exact wording, the constraints and the language
rules are not known; the statement here is LeetCode's task in our own
words.</p>
<p>This is a new grad report, not an intern one. It is here because the
closest US intern report, a
<a href="https://www.glassdoor.ca/Interview/Intuit-Software-Engineering-Intern-Interview-Questions-EI_IE2293.0,6_KO7,34.htm" target="_blank" rel="noreferrer">Glassdoor review</a>
from 11 October 2026 (offer accepted), says the intern OA had two BFS/DFS
graph questions without naming them, and this is the one BFS grid
question a 2025 to 2026 Intuit OA report names.</p>
`

export const intuitSafestPath: Problem = {
  slug: 'intuit-safest-path',
  title: 'Safest Path Past the Thieves',
  difficulty: 'Medium',
  budgetMinutes: 40,
  companies: ['intuit'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Graphs', 'BFS', 'Grid', 'Binary search'],
  oopFocus: [
    'Start one BFS from every thief at once instead of one per thief',
    'Turn "best smallest value on a path" into a search that takes the best cell first, or a binary search on the answer',
    'Count the start and end cells as part of the path',
  ],
  summary:
    'Walk across a grid while staying as far as possible from the nearest thief: multi-source BFS, then the path with the best bottleneck.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [],
  hints: [
    'Split it in two: first the distance from every cell to its nearest thief, then the path.',
    'For the distances, put every thief in one BFS queue at distance 0 and expand all of them together. Each cell is reached first by its nearest thief, so one BFS gives every distance in O(n^2).',
    'For the path, you want the largest k such that you can get from (0, 0) to (n-1, n-1) using only cells with distance >= k. That check is a plain BFS, and if k works so does every smaller k.',
    'So binary search k between 0 and dist[0][0], checking each k with a BFS: O(n^2 log n).',
    'Or skip the binary search: always expand the reachable cell with the largest distance next (a max-heap, like Dijkstra). The value of a path is the smallest distance seen so far, and the first time you pop the target, that value is the answer.',
    'Distances are at most 2n, so a list of buckets indexed by distance can replace the heap.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Can I walk through a thief?</strong> Yes, but its distance is 0, so it ruins the path.</li>
  <li><strong>Do the start and end count?</strong> Yes. A thief on either one makes the answer 0.</li>
  <li><strong>Which distance?</strong> Manhattan. With four-way moves it is also the BFS distance on an empty grid, which is why BFS works.</li>
  <li><strong>How many thieves?</strong> At least one. Ask what to return with none; here it cannot happen.</li>
</ul>

<h3>Step 1: every cell's distance with one BFS</h3>
<p>Running a BFS from each thief, or measuring each cell against each thief,
is O(n<sup>2</sup> &middot; thieves). Put every thief into the queue at
distance 0 and run one BFS. A cell is first reached from its nearest thief,
so the first distance written is the right one, and every cell is written
once: O(n<sup>2</sup>).</p>

<h3>Step 2a: binary search on the answer</h3>
<p>"Can I get across using only cells with distance at least k?" is a BFS
over those cells. If it works for k, it works for any smaller k. Binary
search k in <code>[0, dist[0][0]]</code>: O(n<sup>2</sup> log n). This is
the easiest version to get right in an OA.</p>

<h3>Step 2b: best cell first</h3>
<p>The value of a path is the smallest distance on it. Expand cells in
order of the best value you can reach them with, highest first, the way
Dijkstra expands the lowest cost first. A neighbour of a cell reached with
value <code>v</code> is reached with <code>min(v, dist[neighbour])</code>.
The first time the target comes out, that value is the answer.</p>
<pre><code>def maximumSafenessFactor(self, grid):
    n = len(grid)
    dist = multi_source_bfs(grid)             # step 1
    heap = [(-dist[0][0], 0, 0)]
    done = set()
    while heap:
        neg, r, c = heapq.heappop(heap)
        if (r, c) in done:
            continue
        done.add((r, c))
        if (r, c) == (n - 1, n - 1):
            return -neg
        for nr, nc in neighbours(r, c):
            if (nr, nc) not in done:
                heapq.heappush(heap, (-min(-neg, dist[nr][nc]), nr, nc))</code></pre>
<p>O(n<sup>2</sup> log n). The reference swaps the heap for an array of
buckets indexed by value, because values are integers no larger than
2n: drain the highest bucket first and push each neighbour into bucket
<code>min(level, dist)</code>, which is never above the current one. That
makes it O(n<sup>2</sup>).</p>

<h3>Step 2c: union find</h3>
<p>Add cells from the largest distance down, joining each one with its
already added neighbours. The moment (0, 0) and (n-1, n-1) share a set, the
distance being added is the answer. Same bound, different tool, worth
mentioning.</p>

<h3>Complexity</h3>
<ul>
  <li>Distances: O(n<sup>2</sup>) time and space.</li>
  <li>Path: O(n<sup>2</sup> log n) with binary search or a heap, O(n<sup>2</sup>) with buckets.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>One BFS per thief. Fine for three thieves, too slow for thousands.</li>
  <li>A DFS that tries paths. The number of paths is exponential.</li>
  <li>Marking a cell done when it is pushed rather than when it is popped, in the heap version. A later, better route to it gets thrown away.</li>
  <li>Forgetting <code>dist[0][0]</code> itself: the path value starts there, not at infinity.</li>
  <li>Binary searching up to n instead of up to <code>dist[0][0]</code> and then not checking that the start passes.</li>
</ul>

<h3>Follow-ups</h3>
<ul>
  <li><strong>Return the path.</strong> Store the parent of each cell when it is finalised and walk back from the target.</li>
  <li><strong>Path with minimum effort</strong> (LeetCode 1631) and <strong>swim in rising water</strong> (LeetCode 778) are the same bottleneck search with a different value per cell.</li>
  <li><strong>Thieves move.</strong> Then the distance field changes over time, and the question becomes a BFS over (cell, time).</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./intuit-safest-path.tests.json').then((module) => module.default as TestCase[]),
}
