import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './rippling-robot-smallest-string.leetcode.json'
import referenceJavaScript from './rippling-robot-smallest-string.reference.js?raw'
import referencePython from './rippling-robot-smallest-string.reference.py?raw'
import starterJavaScript from './rippling-robot-smallest-string.starter.js?raw'
import starterPython from './rippling-robot-smallest-string.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>You are given a string <code>s</code> and a robot that currently holds an
empty string <code>t</code>. Apply one of the following operations until
<code>s</code> and <code>t</code> are both empty:</p>
<ul>
  <li>Remove the <strong>first</strong> character of <code>s</code> and give it to the robot. The robot appends it to the end of <code>t</code>.</li>
  <li>Remove the <strong>last</strong> character of <code>t</code> and give it to the robot. The robot writes it on paper.</li>
</ul>
<p>Return the lexicographically smallest string that can be written on the
paper.</p>
<p>Write <code>robotWithString(s)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= s.length &lt;= 10<sup>5</sup></code></li>
  <li><code>s</code> consists of only English lowercase letters.</li>
</ul>
<p><strong>Follow-up:</strong> trying every order of the two operations is
exponential, and looking through the rest of <code>s</code> for its smallest
letter before every write is O(n<sup>2</sup>). Hidden cases have 100,000
letters. Can you do it in O(n)?</p>
`

const source = `
<p>LeetCode 2434, Using a Robot to Print the Lexicographically Smallest
String, word for word.</p>
<p>A candidate posted it on
<a href="https://leetcode.com/discuss/post/6331580/rippling-oa-question-need-advice-by-anon-jara/" target="_blank" rel="noreferrer">LeetCode Discuss</a>
in January 2025 as a question from a Rippling online assessment, with the
examples <code>"dby"</code> and <code>"vgxgpu"</code> used here. The post does
not say which role the assessment was for; the poster described themselves as
an SDE2. It is one report, so treat it as a known OA question rather than a
regular in the live rounds.</p>
`

export const ripplingRobotSmallestString: Problem = {
  slug: 'rippling-robot-smallest-string',
  title: 'Smallest String Through a Stack',
  difficulty: 'Medium',
  budgetMinutes: 30,
  companies: ['rippling'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Strings', 'Stack', 'Greedy', 'Prefix and suffix'],
  oopFocus: [
    'See that t only ever changes at one end, so it is a stack',
    'Precompute the suffix minimum instead of searching the rest of s each time',
    'Argue why the greedy choice is safe, ties included',
  ],
  summary:
    'Feed the letters of s through a stack and write from its top so the written string is as small as possible: a greedy with a suffix minimum.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [],
  hints: [
    'Characters only enter t at its end and only leave from its end. t is a stack.',
    'The first letter written should be the smallest letter in all of s. Push letters until that one arrives, then write it.',
    'After that, look at the top of the stack. If some letter still unread in s is smaller, you want that one first, so keep pushing. Otherwise write the top now.',
    'You need the smallest letter of s[i:] for every i. Fill an array from the right in one pass, so each look is O(1).',
    'Write while the top is less than or equal to the smallest letter left. On a tie, writing now is never worse than waiting.',
    'When s runs out, write everything left in the stack. A sentinel larger than "z" past the end of the suffix array does that with no extra loop.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Can the robot write from the front of <code>t</code>?</strong> No, only from the end. That makes <code>t</code> a stack, and the problem is about what a stack can reorder.</li>
  <li><strong>Must every letter be written?</strong> Yes. Both strings end empty, so the answer is always a rearrangement of <code>s</code>.</li>
  <li><strong>What alphabet?</strong> Lowercase letters only, so a count per letter is an option too.</li>
</ul>

<h3>The greedy</h3>
<p>Compare two candidate answers letter by letter: the first difference
decides. So the first letter written must be as small as possible, and so on.
At each step there are two moves. Writing the top of the stack is right
exactly when no letter still in <code>s</code> is smaller than it. If a
smaller one is coming, pushing until it arrives puts that smaller letter
first. If none is coming, waiting can only bury the top under more letters
and write something no better in its place.</p>
<p>A tie writes too. When the top equals the smallest letter left, writing
now gives that letter, and so would waiting for the copy in <code>s</code>,
but waiting buries the top under everything pushed in between.</p>

<h3>Approach: suffix minimum, then one pass</h3>
<pre><code>def robotWithString(self, s):
    n = len(s)
    smallest = ["{"] * (n + 1)     # "{" sorts after "z"
    for i in range(n - 1, -1, -1):
        smallest[i] = min(s[i], smallest[i + 1])
    stack, paper = [], []
    for i, ch in enumerate(s):
        stack.append(ch)
        while stack and stack[-1] &lt;= smallest[i + 1]:
            paper.append(stack.pop())
    return "".join(paper)</code></pre>
<p><code>smallest[i + 1]</code> is the smallest letter not yet given to the
robot. The sentinel past the end is larger than every letter, so after the
last push the loop writes out the whole stack and no cleanup step is
needed.</p>
<p>Trace <code>"vgxgpu"</code>: <code>v</code> waits because a
<code>g</code> is coming. Each <code>g</code> is written as it arrives, then
<code>p</code>, then <code>u</code> is pushed and <code>s</code> is empty, so
<code>u</code>, <code>x</code> and <code>v</code> come out from the top. The
answer is <code>"ggpuxv"</code>.</p>

<h3>Another way: counts instead of the suffix array</h3>
<p>Keep a count of each letter still in <code>s</code> and a pointer to the
smallest letter whose count is above zero. Decrement as you push and move the
pointer up while its count is zero. The pointer only moves forward, so this is
O(n + 26) time with 26 counters instead of an array of <code>n</code>.</p>

<h3>Complexity</h3>
<ul>
  <li>Time O(n): every letter is pushed once and popped once.</li>
  <li>Space O(n) for the suffix array and the stack, or O(26) plus the stack with counts.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Writing only on a strictly smaller top (<code>&lt;</code> instead of <code>&lt;=</code>). On <code>"vgxgpu"</code> the first <code>g</code> waits for the second, gets buried under <code>x</code>, and the answer comes out as <code>"gpuxgv"</code> instead of <code>"ggpuxv"</code>.</li>
  <li>Sorting <code>s</code>. A stack cannot produce every order, so the sorted string is often not reachable: <code>"bdda"</code> gives <code>"addb"</code>, not <code>"abdd"</code>.</li>
  <li>Searching the rest of <code>s</code> for its minimum before every write, which is O(n<sup>2</sup>) and times out at 100,000 letters.</li>
  <li>Forgetting to empty the stack at the end, which loses the letters still in <code>t</code>.</li>
  <li>Building the answer with <code>+=</code> in a loop instead of a list and one join.</li>
</ul>

<h3>Follow-ups</h3>
<ul>
  <li><strong>Return the operations, not the string.</strong> Record a push or a write at each step of the same loop.</li>
  <li><strong>The largest string instead.</strong> Use a suffix maximum and write while the top is at least the largest letter left.</li>
  <li><strong>A queue instead of a stack.</strong> Then the order never changes and the answer is <code>s</code> itself, which is a quick way to show you see why the stack matters.</li>
  <li><strong>Related.</strong> LeetCode 316, Remove Duplicate Letters, is the same idea of a stack driven by what is still to come.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./rippling-robot-smallest-string.tests.json').then((module) => module.default as TestCase[]),
}
