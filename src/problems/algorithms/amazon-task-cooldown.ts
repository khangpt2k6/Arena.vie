import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './amazon-task-cooldown.leetcode.json'
import referenceJavaScript from './amazon-task-cooldown.reference.js?raw'
import referencePython from './amazon-task-cooldown.reference.py?raw'
import starterJavaScript from './amazon-task-cooldown.starter.js?raw'
import starterPython from './amazon-task-cooldown.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>You are given tasks for a worker that runs one task per time slot. Two
runs of the same kind of task need a cooldown between them. Each level adds
one method to <code>class Solution</code> in Python, or one function in
JavaScript.</p>
<p>Level 1 counts the slots, idle ones included (LeetCode 621). Level 2
builds the actual order without idle slots (LeetCode 767 when the distance
is 2, LeetCode 358 in general), with a fixed tie rule so there is exactly
one correct answer.</p>
`

const source = `
<p>Two Amazon SDE intern reports on LeetCode Discuss, both from 2026, ask
for this family. A candidate who
<a href="https://leetcode.com/discuss/post/8565302/amazon-sde-internship-interview-experien-vzvo/" target="_blank" rel="noreferrer">interviewed about five months before posting in October 2026</a>
got, as the second problem of the technical round, a rearrangement with
equal letters at least <code>k</code> apart, gaps allowed, asking for the
shortest possible length. Its two examples are level
1's first two samples. Another intern candidate's
<a href="https://leetcode.com/discuss/post/8586447/amazon-sde-intern-round-2-full-interview-h0ao/" target="_blank" rel="noreferrer">second round in October 2026</a>
was LeetCode 767, Reorganize String, discussed together with LeetCode 358.
Neither post names a location.</p>
<p>LeetCode 767 accepts any valid arrangement, which this judge cannot check,
so level 2 fixes the greedy's tie rule and asks for the string it builds.
That rule is the usual heap solution, so the answer it gives is also a valid
answer on LeetCode. The constraints are this version's choice.</p>
`

export const amazonTaskCooldown: Problem = {
  slug: 'amazon-task-cooldown',
  title: 'Task Cooldown Scheduler',
  difficulty: 'Medium',
  budgetMinutes: 35,
  companies: ['amazon'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Greedy', 'Heap', 'Counting', 'Strings'],
  oopFocus: [
    'Let the most frequent task set the shape of the schedule',
    'Count the slots with a formula instead of filling them',
    'Build an order greedily: the most copies left among what is allowed now',
  ],
  summary:
    'Count the fewest slots to run tasks with a cooldown, then build the order with no idle slots, greedily, or report that none exists.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'Fewest slots',
      goal: 'The most frequent task sets the frame',
      description: 'LeetCode 621: tasks with a cooldown, idle slots allowed.',
      statement: `
<p>You are given <code>tasks</code> and an integer <code>n</code>.
<code>tasks[i]</code> is an uppercase letter naming the kind of task
<code>i</code>. Each slot runs one task or stays idle. Two tasks of the same
kind need at least <code>n</code> slots between them: if a task runs in slot
<code>t</code>, the next task of that kind runs in slot
<code>t + n + 1</code> or later.</p>
<p>Implement <code>leastInterval(tasks, n)</code>. Return the minimum number
of slots needed to run every task, idle slots included. Tasks may run in any
order.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= tasks.length &lt;= 10<sup>5</sup></code></li>
  <li><code>tasks[i]</code> is an uppercase English letter.</li>
  <li><code>0 &lt;= n &lt;= 100</code></li>
</ul>
<p><strong>Follow-up:</strong> a hidden case needs about 800,000 slots. Can
you compute the answer in O(tasks.length)?</p>
`,
    },
    {
      level: 2,
      minutes: 20,
      title: 'Build the order',
      goal: 'Greedy by copies left, among the letters allowed now',
      description: 'LeetCode 767 and 358: no idle slots, return the string or "".',
      statement: `
<p>There are no idle slots now. You are given a string <code>s</code> and
an integer <code>k</code>. Rearrange the letters of <code>s</code> so that
equal letters are at least <code>k</code> positions apart: if a letter is at
index <code>i</code>, its next copy is at index <code>i + k</code> or later.
If <code>k &lt;= 1</code>, there is no constraint.</p>
<p>Implement <code>rearrange(s, k)</code>. Build the string left to right
with the following rule, and return the result:</p>
<ul>
  <li>A letter is <strong>allowed</strong> at index <code>i</code> if it has copies left and none of its copies is in the previous <code>k - 1</code> positions.</li>
  <li>Place the allowed letter with the most copies left. On a tie, place the letter that comes first in the alphabet.</li>
  <li>If no letter is allowed while letters remain, stop and return <code>""</code>.</li>
</ul>
<p>This rule only gets stuck when no valid arrangement exists, so
<code>""</code> also means the rearrangement is impossible.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= s.length &lt;= 10<sup>5</sup></code></li>
  <li><code>s</code> holds lowercase English letters.</li>
  <li><code>0 &lt;= k &lt;= 26</code></li>
</ul>
<p><strong>Follow-up:</strong> how would your solution scale to an alphabet
of any size?</p>
`,
    },
  ],
  hints: [
    'Level 1: let m be the largest count, of task A say. The A tasks alone need (m - 1) * (n + 1) + 1 slots: A, then n slots, then A, and so on.',
    'Every other task kind tied with A for the count m adds one slot at the end. Every smaller kind fits into the gaps.',
    'If there are more tasks than that frame holds, the gaps fill up and no slot is idle: the answer is then simply the number of tasks. Take the max of the two.',
    'Level 2: keep counts[26] and last[26], the index where each letter was last placed. A letter is allowed at index i when counts[c] > 0 and i - last[c] >= k.',
    'Scan the 26 letters in order and keep the first one with the strictly highest count. That handles the tie rule for free.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>What does a cooldown of n mean?</strong> n slots between two runs of the same kind, so they are n + 1 apart. Level 2 states the distance directly, so <code>k = n + 1</code>.</li>
  <li><strong>Can tasks run in any order?</strong> Yes. Only the count of each kind matters at level 1.</li>
  <li><strong>Any valid answer, or a specific one?</strong> LeetCode 767 accepts any. Here the tie rule pins it down, which is also what an interviewer means by "walk me through what your code outputs".</li>
</ul>

<h3>Level 1: the frame of the most frequent task</h3>
<pre><code>def leastInterval(self, tasks, n):
    counts = Counter(tasks)
    most = max(counts.values())
    tied = sum(1 for c in counts.values() if c == most)
    return max(len(tasks), (most - 1) * (n + 1) + tied)</code></pre>
<p>Say A is the most frequent kind, with <code>m</code> copies. Lay them out
as early as the cooldown allows: <code>m - 1</code> blocks of
<code>n + 1</code> slots, each starting with A, then a last A. That is a
lower bound no schedule can beat. Kinds tied with A also need a copy after
the last block, so each adds one slot. Everything else fits into the idle
slots of the blocks.</p>
<p>If the other tasks overflow the idle slots, widen the blocks: then there
is no idle slot at all and the answer is the number of tasks, which is also
a lower bound. Hence the max.</p>
<p>On <code>A B A A A B</code> with <code>n = 3</code>: A appears 4 times,
B twice, so 3 blocks of 4 plus one A, which is 13. B fits in the first two
gaps.</p>

<h3>Level 2: greedy by copies left</h3>
<pre><code>def rearrange(self, s, k):
    counts = [0] * 26
    for ch in s:
        counts[ord(ch) - 97] += 1
    last = [-(10**9)] * 26
    out = []
    for i in range(len(s)):
        best = -1
        for c in range(26):
            if counts[c] and i - last[c] &gt;= k and (best &lt; 0 or counts[c] &gt; counts[best]):
                best = c
        if best &lt; 0:
            return ""
        out.append(chr(97 + best))
        counts[best] -= 1
        last[best] = i
    return "".join(out)</code></pre>
<p>Placing the letter with the most copies left is what keeps the
arrangement possible: the letter most likely to run out of room is the one
with the most copies, so it gets every slot it can. When the rule is stuck,
the letters left are all cooling down, and that only happens when one of
them was too frequent from the start.</p>
<p>The usual interview version keeps a max heap of (count, letter) and a
queue of letters cooling down. Each step pops the heap, places the letter,
and parks it in the queue for <code>k</code> steps. With 26 letters the
array scan above does the same job in O(26n) and has no tie rule to get
wrong.</p>

<h3>Complexity</h3>
<ul>
  <li>Level 1: O(t) time to count, O(1) space for 26 counters.</li>
  <li>Level 2: O(26 n) time, O(n) for the output. The heap version is O(n log 26).</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Level 1: dropping the tie term. <code>C C C D D D E E E</code> with <code>n = 3</code> is 11 slots (C D E _ C D E _ C D E), not 9.</li>
  <li>Level 1: forgetting the <code>max</code> with the task count, which gives too few slots when there are many kinds.</li>
  <li>Off by one in the cooldown. <code>n</code> is the gap, <code>n + 1</code> is the distance.</li>
  <li>Level 2: breaking ties by the most recently used letter, or by heap order without a letter in the key, so a different but valid string comes out.</li>
  <li>Level 2: treating <code>k = 0</code> or <code>k = 1</code> as special cases and getting them wrong. With <code>last</code> starting far negative, the general rule already allows everything.</li>
  <li>Building the output with string concatenation in a loop in a language where that copies the string each time.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Return the level 1 schedule itself.</strong> Run the level 2 rule with <code>k = n + 1</code>, and place an idle slot instead of stopping when nothing is allowed. Its length equals the level 1 formula.</li>
  <li><strong>Tasks must run in the given order</strong> (LeetCode 2365). Then there is no choice: keep the next allowed slot per kind and walk the list.</li>
  <li><strong>Many workers.</strong> The cooldown becomes per worker, and the question turns into load balancing with a heap of worker free times.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./amazon-task-cooldown.tests.json').then((module) => module.default as TestCase[]),
}
