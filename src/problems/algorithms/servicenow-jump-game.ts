import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './servicenow-jump-game.leetcode.json'
import referenceJavaScript from './servicenow-jump-game.reference.js?raw'
import referencePython from './servicenow-jump-game.reference.py?raw'
import starterJavaScript from './servicenow-jump-game.starter.js?raw'
import starterPython from './servicenow-jump-game.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>You are given an integer array <code>nums</code> and start at index
<code>0</code>. From index <code>i</code> you may move forward by any
distance from 0 up to <code>nums[i]</code>, as long as you stay inside the
array.</p>
<p>Implement the following methods in the provided <code>Solution</code>
class (top-level functions in JavaScript). Each level adds one method.
Level 2 is the reported question, and level 1 is a warm-up for it.</p>
`

const source = `
<p>Level 2 is LeetCode 45, Jump Game II. It is in PracHub's ServiceNow
question bank, but PracHub's
<a href="https://prachub.com/interview-questions/reach-the-last-index-in-the-fewest-jumps" target="_blank" rel="noreferrer">page for it</a>
is an Amazon report from 16 October 2026, and PracHub only lists ServiceNow
under "also asked at". The page gives the round as "Other" and the role as
Software Engineer, with no level. The limits are the page's.</p>
<p>Level 1 is a warm-up and not from the report: LeetCode 55, Jump Game,
which only asks whether the last index can be reached. The samples are this
site's own.</p>
`

export const servicenowJumpGame: Problem = {
  slug: 'servicenow-jump-game',
  title: 'Jump Game, Then Fewest Jumps',
  difficulty: 'Medium',
  budgetMinutes: 35,
  companies: ['servicenow'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Greedy', 'Arrays', 'Dynamic programming', 'BFS'],
  oopFocus: [
    'Keep one number, the farthest index reached, instead of a table over every index',
    'See the fewest jumps sweep as a breadth first search whose layers are ranges of indices',
    'Commit to a landing spot only after the whole current range has been seen',
  ],
  summary:
    'LeetCode 55 then 45 on one array of jump lengths: whether index 0 can reach the last index, then the fewest jumps that get there.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'Can you reach the end?',
      goal: 'Track the farthest reachable index',
      description: 'LeetCode 55, a warm-up: can you reach the last index at all?',
      statement: `
<p>Implement <code>canJump(nums)</code>. Return <code>true</code> if you can
reach the last index, and <code>false</code> otherwise.</p>
<ul>
  <li>A value of <code>0</code> means you cannot move forward from that index.</li>
  <li>With one element you start on the last index, so the answer is <code>true</code>.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= nums.length &lt;= 10<sup>4</sup></code></li>
  <li><code>0 &lt;= nums[i] &lt;= 10<sup>5</sup></code></li>
</ul>
<p><strong>Follow-up:</strong> marking every index you can land on, from every
index you reach, is O(n<sup>2</sup>) in the worst case. Can you answer in one
pass with O(1) extra space?</p>
`,
    },
    {
      level: 2,
      minutes: 20,
      title: 'Fewest jumps',
      goal: 'Count ranges, like the layers of a breadth first search',
      description: 'The reported question, LeetCode 45: the fewest jumps to the last index.',
      statement: `
<p>The jumping rules are the same, and every input now guarantees that the
last index can be reached.</p>
<p>Implement <code>jump(nums)</code>. Return the smallest number of jumps
that takes you from index <code>0</code> to the last index.</p>
<ul>
  <li>A jump can be shorter than <code>nums[i]</code>. It does not have to use the full length.</li>
  <li>With one element you are already on the last index, so return <code>0</code>.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= nums.length &lt;= 10<sup>4</sup></code></li>
  <li><code>0 &lt;= nums[i] &lt;= 1000</code></li>
  <li>The last index can be reached from index <code>0</code>.</li>
</ul>
<p><strong>Follow-up:</strong> a table of the fewest jumps to every index
costs O(n &times; the largest value). Can you do it in one O(n) pass?</p>
`,
    },
  ],
  hints: [
    'Level 1: you never need to know how you reached an index, only whether you can. Sweep left to right and keep the farthest index reachable so far.',
    'If the sweep arrives at an index past that farthest point, nothing can reach it or anything after it: return false. Otherwise push the farthest point out to i + nums[i].',
    'Level 2: think in rounds. With 0 jumps you are at index 0. The indices one jump can land on form a range, and so do the ones two jumps can land on, and so on.',
    'The range for one more jump ends at the largest i + nums[i] over the current range. So sweep once, keep the end of the current range and the farthest reach seen, and count a jump each time the sweep hits the end of the current range.',
    'Stop the sweep before the last index. Counting a jump while standing on the last index adds one too many.',
    'Taking the longest jump every time is the wrong greedy: it can land on a spot with a short reach. The range sweep is greedy too, but it only picks a landing spot after seeing every spot in the range.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Must a jump use its full length?</strong> No. Any distance from 0 up to <code>nums[i]</code> is allowed.</li>
  <li><strong>Level 2: can the end be out of reach?</strong> Not here, it is guaranteed. Ask what to return if it could be, usually -1.</li>
  <li><strong>One element?</strong> You are already on the last index: <code>true</code> in level 1, 0 jumps in level 2.</li>
  <li><strong>How big?</strong> 10<sup>4</sup> indices with values up to 10<sup>5</sup> in level 1 and 1,000 in level 2. Trying every landing spot from every index is up to 10<sup>8</sup> steps.</li>
</ul>

<h3>Level 1: the farthest reachable index</h3>
<pre><code>def canJump(self, nums):
    farthest = 0
    for i, step in enumerate(nums):
        if i &gt; farthest:
            return False
        farthest = max(farthest, i + step)
    return True</code></pre>
<p>The reachable indices always form one block starting at 0. If you can
reach index <code>i</code>, you can also stop anywhere before it, because a
jump can be shorter than its limit. So the only thing to track is where the
block ends. Once the sweep steps past that end, it has found an index nothing
reaches. Sweeping backwards works too: keep the leftmost index known to reach
the end, and move it to <code>i</code> whenever
<code>i + nums[i]</code> reaches it.</p>

<h3>Level 2: count ranges, like a breadth first search</h3>
<pre><code>def jump(self, nums):
    jumps = 0
    window_end = 0      # last index the jumps so far can land on
    farthest = 0        # farthest index one more jump can land on
    for i in range(len(nums) - 1):
        farthest = max(farthest, i + nums[i])
        if i == window_end:
            jumps += 1
            window_end = farthest
    return jumps</code></pre>
<p>Picture a breadth first search from index 0. Its first layer is every
index one jump can land on, which is one block of indices. The next layer is
again one block, ending at the largest <code>i + nums[i]</code> over the
current block. The sweep walks through each block while it computes where
the next one ends, and counts a jump each time it finishes a block. The loop
stops before the last index, so it never counts a jump away from the end.</p>
<p>A table of the fewest jumps to each index, filled by trying every landing
spot from every index, is the O(n &times; the largest value) answer to give
first. Jumping as far as possible every time is the wrong greedy: in
<code>[2,4,1,1,1,1]</code> it lands on index 2 and then needs single steps,
four jumps in all instead of two.</p>

<h3>Complexity</h3>
<ul>
  <li>Both levels: O(n) time and O(1) extra space.</li>
  <li>The table of every landing spot: O(n &times; the largest value) time and O(n) space.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Level 1: trying every jump length with plain recursion and no memo. It is exponential when every index stops just short of the end.</li>
  <li>Level 1: giving up at the first 0. A zero can be jumped over.</li>
  <li>Level 2: always taking the longest jump instead of the best landing spot.</li>
  <li>Level 2: sweeping through the last index and counting one jump too many.</li>
  <li>Level 2: moving the end of the range before the current index has updated the farthest reach.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Return the jumps themselves</strong>: remember which index set the farthest reach in each range, then follow those indices.</li>
  <li><strong>The end may be out of reach</strong>: if a range ends without the farthest reach moving past it, return -1.</li>
  <li><strong>Jump Game III</strong> (LeetCode 1306): jump exactly <code>nums[i]</code> left or right. The blocks are gone, so it is a plain search over a graph.</li>
  <li><strong>Jump Game VI</strong> (LeetCode 1696): every landing spot has a score. A table with a sliding window maximum (a monotonic deque) keeps it O(n).</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./servicenow-jump-game.tests.json').then((module) => module.default as TestCase[]),
}
