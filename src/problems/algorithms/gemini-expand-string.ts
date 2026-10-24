import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './gemini-expand-string.leetcode.json'
import referenceJavaScript from './gemini-expand-string.reference.js?raw'
import referencePython from './gemini-expand-string.reference.py?raw'
import starterJavaScript from './gemini-expand-string.starter.js?raw'
import starterPython from './gemini-expand-string.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>A Gemini screen question in LeetCode's format, in three levels. Each level
adds one method to <code>class Solution</code> in Python, or one function in
JavaScript, and each method takes a string and returns a string.</p>

<p>Level 1 had to pass on the first run in the real screen. Treat Submit the
same way: say the edge cases out loud, trace one example by hand, then submit
once.</p>
`

const source = `
<p>A 2024 Gemini full-time loop, reported on LeetCode Discuss (post 5040574),
asked level 1 in the hiring manager screen, and the code had to pass on the
first run. Level 3 is LeetCode 394, Decode String, which prep guides list for
Gemini's online assessment.</p>
`

export const geminiExpandString: Problem = {
  slug: 'gemini-expand-string',
  title: 'Expand a Compressed String',
  difficulty: 'Easy',
  budgetMinutes: 25,
  companies: ['gemini'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Strings', 'Parsing', 'Stack'],
  oopFocus: [
    'Parse with an index you control instead of splitting on patterns',
    'Handle the last token without a special case after the loop',
    'Build long results with a list and one join',
  ],
  summary:
    'A Gemini screen question in three levels, in LeetCode format: expand a run-length string, write the inverse, then expand nested repeat brackets.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 5,
      title: 'Expand',
      goal: 'Turn a3b1 into aaab',
      description: 'The hiring manager screen question, which had to pass on the first run.',
      statement: `
<p>Given a run-length encoded string <code>s</code>, return the text it stands for.</p>
<p><code>s</code> is a sequence of runs. Each run is one letter followed by a
count written in decimal. In the answer each letter is repeated count times,
and the runs keep their order.</p>
<ul>
  <li>A count can have several digits. <code>"a12"</code> is twelve <code>a</code>.</li>
  <li>A count can be <code>0</code>, and that letter does not appear in the answer.</li>
  <li>A count can have leading zeros. <code>"a03"</code> is three <code>a</code>.</li>
  <li>The same letter can appear in more than one run. <code>"a2b1a2"</code> gives <code>"aabaa"</code>.</li>
</ul>
<p>Write <code>expand(s)</code>: a method of <code>class Solution</code> in Python, a function in JavaScript.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>0 &lt;= s.length &lt;= 10<sup>5</sup></code></li>
  <li><code>s</code> is empty, or it starts with a letter and every letter is followed by at least one digit.</li>
  <li>Letters are <code>a-z</code> and <code>A-Z</code>. Case matters.</li>
  <li>The answer is at most <code>2 * 10<sup>5</sup></code> characters long.</li>
</ul>
<p><strong>Follow-up:</strong> some hidden cases expand to about 200,000
characters. Can you build the answer in time linear in its length?</p>
`,
    },
    {
      level: 2,
      minutes: 5,
      title: 'Compress',
      goal: 'Turn aaab into a3b1',
      description: 'The inverse, the follow-up an interviewer adds when you finish early.',
      statement: `
<p>Given a string <code>s</code> of letters, return its run-length encoding,
the inverse of <code>expand</code>.</p>
<p>Replace each block of equal adjacent letters with the letter followed by
the length of the block, written in decimal.</p>
<ul>
  <li>Always write the count, even when it is 1. <code>"abc"</code> gives <code>"a1b1c1"</code>.</li>
  <li>A block can be longer than 9. Twelve <code>a</code> give <code>"a12"</code>.</li>
  <li>Case matters. <code>"aA"</code> is two blocks and gives <code>"a1A1"</code>.</li>
  <li>A letter that comes back later starts a new block. <code>"aabbaa"</code> gives <code>"a2b2a2"</code>.</li>
</ul>
<p>Write <code>compress(s)</code>. For any text <code>t</code>,
<code>expand(compress(t))</code> is <code>t</code> again.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>0 &lt;= s.length &lt;= 10<sup>5</sup></code></li>
  <li><code>s</code> holds only the letters <code>a-z</code> and <code>A-Z</code>.</li>
</ul>
`,
    },
    {
      level: 3,
      minutes: 15,
      title: 'Nested repeats',
      goal: 'Turn 2[ab3[c]] into abcccabccc',
      description: 'LeetCode 394, which prep guides list for Gemini.',
      statement: `
<p>This time <code>s</code> is built from letters and repeat groups. Expand
every group and return the text that results.</p>
<p>A group is a count followed by square brackets, <code>k[...]</code>, and
it stands for whatever is inside the brackets written <code>k</code> times in
a row. Letters outside any bracket appear once. Brackets can nest to any
depth, and groups and plain letters can sit side by side in any order.</p>
<p>Write <code>decode(s)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>s</code> has between 1 and 10<sup>5</sup> characters.</li>
  <li><code>s</code> is well formed. Brackets are balanced and every <code>[</code> follows a count.</li>
  <li>Digits only appear right before <code>[</code>, and every count <code>k</code> is in <code>[1, 300]</code>.</li>
  <li>The answer is at most <code>2 * 10<sup>5</sup></code> characters long.</li>
</ul>
<p><strong>Follow-up:</strong> hidden cases nest seventeen levels deep and
others place 10,000 groups side by side. Avoid rebuilding the whole answer
on every bracket.</p>
`,
    },
  ],
  hints: [
    'Walk the string with an index. Take the letter, then move a second index forward over every digit that follows it.',
    'int("03") in Python and Number("03") in JavaScript are both 3, so once you have every digit of a count, leading zeros and a zero count need no special handling.',
    'For compress, use two indexes: one at the start of a block, one that walks while the letter stays the same. Append the letter and the distance between them.',
    'For decode, keep a stack of (text built so far, repeat count). Push and reset on "[", pop and repeat on "]".',
    'Append pieces to a list or an array and join once at the end. Adding to a string in a loop can turn a 200,000 character answer quadratic.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Can a count have more than one digit?</strong> Yes. This is the question the screen is really about.</li>
  <li><strong>Can a count be 0, or start with 0?</strong> Yes to both. <code>"a0b2"</code> is <code>"bb"</code> and <code>"a03"</code> is <code>"aaa"</code>.</li>
  <li><strong>What does empty input return?</strong> An empty string.</li>
  <li><strong>Does case matter?</strong> Yes. <code>"aA"</code> is two different letters.</li>
  <li><strong>How long can the output be?</strong> 200,000 characters, which rules out building it one concatenation at a time in some languages.</li>
</ul>
<p>The interviewer in the 2024 report wanted the first run to pass. Saying
these out loud before coding is how you earn that.</p>

<h3>Why Solution has no state</h3>
<p>None of the three methods keeps anything between calls. LeetCode wraps
them in <code>class Solution</code> only so the judge has one place to call
them, so a constructor or a field would be dead weight.</p>

<h3>Level 1: one index, two loops</h3>
<pre><code>def expand(self, s):
    out = []
    i, n = 0, len(s)
    while i &lt; n:
        letter = s[i]
        j = i + 1
        while j &lt; n and s[j].isdigit():
            j += 1
        out.append(letter * int(s[i + 1:j]))
        i = j
    return "".join(out)</code></pre>
<ul>
  <li>The inner loop consumes every digit, so <code>a12</code> and <code>a03</code> both work, and the last run ends naturally when <code>j</code> reaches <code>n</code>.</li>
  <li>There is no "flush after the loop" step, which is where most first attempts drop the last run.</li>
  <li>In JavaScript the same loop uses <code>letter.repeat(Number(s.slice(i + 1, j)))</code> and an array joined with <code>out.join('')</code>.</li>
</ul>

<h3>Level 2: two pointers</h3>
<p><code>i</code> marks the start of a block and <code>j</code> walks while
<code>s[j] == s[i]</code>. Append <code>s[i]</code> and <code>j - i</code>,
then set <code>i = j</code>. The count is written even when it is 1, which
keeps the output a valid input for level 1.</p>

<h3>Level 3: a stack of frames</h3>
<pre><code>def decode(self, s):
    stack = []
    current, count = [], 0
    for ch in s:
        if ch.isdigit():
            count = count * 10 + int(ch)
        elif ch == "[":
            stack.append((current, count))
            current, count = [], 0
        elif ch == "]":
            before, times = stack.pop()
            before.append("".join(current) * times)
            current = before
        else:
            current.append(ch)
    return "".join(current)</code></pre>
<ul>
  <li>A frame is the text built before the bracket and the count that applies to the bracket. That is all the state a nested group needs.</li>
  <li>Recursion with a shared index also works. Mention the recursion limit if you choose it, since Python stops at about 1,000 frames.</li>
</ul>

<h3>Complexity</h3>
<ul>
  <li><code>expand</code>: O(n + m) for an input of n characters and an answer of m.</li>
  <li><code>compress</code>: O(n).</li>
  <li><code>decode</code>: O(m x d) in the worst case for an answer of m characters nested d deep, because the text inside a bracket is copied again at every level that contains it. Interviewers ask about this, so say it.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Reading only one digit of a count.</li>
  <li>Finding runs with a regular expression or <code>isalpha</code> and losing the last run because it is only written when the next letter arrives.</li>
  <li>Treating a zero count as an error, or as one letter.</li>
  <li>Skipping the count of 1 in <code>compress</code>, which produces <code>"a3b"</code>, a string <code>expand</code> cannot read.</li>
  <li>Merging <code>a</code> and <code>A</code> into one block.</li>
  <li>Building the answer with <code>+=</code> in a loop. CPython and V8 often get away with it, Java's <code>String</code> and many other languages do not.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Counts up to 10^9.</strong> The answer no longer fits in memory. Return an iterator of (letter, count) pairs, or a generator of characters, and let the consumer stream it.</li>
  <li><strong>Invalid input.</strong> A letter with no count or unbalanced brackets. Decide between raising and skipping, and say which before you code it.</li>
  <li><strong>Random access.</strong> Return the k-th character of the expanded text without building it. Store each run's end offset and binary search, or for level 3 compute lengths bottom up and walk down.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./gemini-expand-string.tests.json').then((module) => module.default as TestCase[]),
}
