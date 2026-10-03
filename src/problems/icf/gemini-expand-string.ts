import type { Problem, TestCase } from '../types'
import referenceJavaScript from './gemini-expand-string.reference.js?raw'
import referencePython from './gemini-expand-string.reference.py?raw'
import runnerJavaScript from './gemini-expand-string.runner.js?raw'
import runnerPython from './gemini-expand-string.runner.py?raw'
import starterJavaScript from './gemini-expand-string.starter.js?raw'
import starterPython from './gemini-expand-string.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Write plain functions that work with run-length strings, the way the
interviewer asks for them. There is no class to build. The requirements come
in three levels, and each level adds one function.</p>

<p>Each level lists the function it adds, in Python and in JavaScript. Write
whichever language you picked in the editor.</p>

<h3>Where this comes from</h3>
<p>A 2024 Gemini full-time loop, reported on LeetCode Discuss (post 5040574), asked level 1
in the hiring manager screen. The code had to pass on the first run. Treat
Submit the same way: say the edge cases out loud, trace one example by hand,
then submit once.</p>

<h3>Return values</h3>
<p>Every function takes a string and returns a string. No function throws on
valid input.</p>
<p>The judge shows an empty result as <code>(empty)</code>. Your function
returns <code>""</code>, not the text <code>"(empty)"</code>.</p>

<h3>Constraints</h3>
<ul>
  <li>Letters are <code>a-z</code> and <code>A-Z</code>. Case matters, so <code>a</code> and <code>A</code> are different letters.</li>
  <li>Inputs never contain spaces.</li>
  <li>Every result is at most 200,000 characters long.</li>
</ul>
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
    'A Gemini screen question in three levels, written as plain functions: expand a run-length string, write the inverse, then expand nested repeat brackets.',
  description,
  functional: true,
  levels: [
    {
      level: 1,
      title: 'Expand',
      goal: 'Turn a3b1 into aaab',
      description: 'The hiring manager screen question, which had to pass on the first run.',
      statement: `
<h3>Objective</h3>
<p>Expand a run-length string into the text it stands for.</p>

<p>This level adds:</p>

<pre><code># Python
def expand(s: str) -&gt; str

// JavaScript
function expand(s)   // returns a string</code></pre>

<h3>expand(s)</h3>
<p><code>s</code> is a sequence of runs. Each run is one letter followed by a
count written in decimal. Return the text where each letter is repeated
count times, with the runs kept in order.</p>
<p>Requirements:</p>
<ul>
  <li>Every letter has a count, and a count can have several digits. <code>"a12"</code> is twelve <code>a</code>.</li>
  <li>A count can be <code>0</code>. That letter does not appear in the result.</li>
  <li>A count can have leading zeros. <code>"a03"</code> means 3.</li>
  <li>The same letter can appear in more than one run. <code>"a2b1a2"</code> gives <code>"aabaa"</code>.</li>
  <li>An empty <code>s</code> returns an empty string.</li>
</ul>

<table>
  <tr><th>s</th><th>returns</th></tr>
  <tr><td><code>"a3b1"</code></td><td><code>"aaab"</code></td></tr>
  <tr><td><code>"x2y2z2"</code></td><td><code>"xxyyzz"</code></td></tr>
  <tr><td><code>"a0b2"</code></td><td><code>"bb"</code></td></tr>
  <tr><td><code>""</code></td><td><code>""</code></td></tr>
</table>

<h3>Constraints</h3>
<ul>
  <li><code>s</code> is well formed: it is empty, or it starts with a letter and every letter is followed by at least one digit.</li>
  <li>The result is at most 200,000 characters.</li>
</ul>

<h3>Important</h3>
<p>The tests check every return value.</p>
<p>The count is every digit after the letter, not just the first one. Reading
one digit turns <code>"a12"</code> into one <code>a</code> and a stray
<code>2</code>.</p>
<p>The last count ends at the end of the string. A loop that only finishes a
run when it meets the next letter drops the last run.</p>
<p>Some hidden cases expand to about 200,000 characters. Collect the pieces in
a list or an array and join them once.</p>

<h3>Example</h3>
<pre><code>expand("a3b1")      # "aaab"
expand("x2y2z2")    # "xxyyzz"
expand("c1")        # "c"</code></pre>
`,
    },
    {
      level: 2,
      title: 'Compress',
      goal: 'Turn aaab into a3b1',
      description: 'The inverse, the follow-up an interviewer adds when you finish early.',
      statement: `
<h3>Objective</h3>
<p>Write the inverse of <code>expand</code>.</p>

<p>This level adds:</p>

<pre><code># Python
def compress(s: str) -&gt; str

// JavaScript
function compress(s)   // returns a string</code></pre>

<h3>compress(s)</h3>
<p>Replace each block of equal adjacent letters with the letter followed by
the length of the block, written in decimal.</p>
<p>Requirements:</p>
<ul>
  <li>Always write the count, even when it is 1. <code>"abc"</code> gives <code>"a1b1c1"</code>.</li>
  <li>A block can be longer than 9. Twelve <code>a</code> give <code>"a12"</code>.</li>
  <li>Case matters. <code>"aA"</code> is two blocks and gives <code>"a1A1"</code>.</li>
  <li>A letter that comes back later starts a new block. <code>"aabbaa"</code> gives <code>"a2b2a2"</code>.</li>
  <li>An empty <code>s</code> returns an empty string.</li>
</ul>

<table>
  <tr><th>s</th><th>returns</th></tr>
  <tr><td><code>"aaab"</code></td><td><code>"a3b1"</code></td></tr>
  <tr><td><code>"abc"</code></td><td><code>"a1b1c1"</code></td></tr>
  <tr><td><code>"aaaaaaaaaaaa"</code></td><td><code>"a12"</code></td></tr>
  <tr><td><code>"aA"</code></td><td><code>"a1A1"</code></td></tr>
</table>

<h3>Constraints</h3>
<ul>
  <li><code>s</code> holds only letters and is at most 200,000 characters long.</li>
</ul>

<h3>Important</h3>
<p>The tests check every return value. For any text <code>t</code>,
<code>expand(compress(t))</code> is <code>t</code> again.</p>
<p>The last block ends at the end of the string, the same trap as level 1 in
the other direction.</p>

<h3>Example</h3>
<pre><code>compress("aaab")    # "a3b1"
compress("abc")     # "a1b1c1"
compress("zzzz")    # "z4"</code></pre>
`,
    },
    {
      level: 3,
      title: 'Nested repeats',
      goal: 'Turn 3[a2[c]] into accaccacc',
      description: 'LeetCode 394, which prep guides list for Gemini.',
      statement: `
<h3>Objective</h3>
<p>Expand a string where repeats can nest. This is LeetCode 394, Decode
String, which prep guides list for Gemini's online assessment.</p>

<p>This level adds:</p>

<pre><code># Python
def decode(s: str) -&gt; str

// JavaScript
function decode(s)   // returns a string</code></pre>

<h3>decode(s)</h3>
<p><code>s</code> uses a different format from <code>expand</code>.
<code>k[...]</code> means the bracketed part repeated <code>k</code> times.
Letters outside any bracket appear once. Return the expanded text.</p>
<p>Requirements:</p>
<ul>
  <li>Brackets can nest to any depth. Expand the inner part first, then repeat it.</li>
  <li>A repeat count can have several digits. <code>"10[a]"</code> is ten <code>a</code>.</li>
  <li>Groups and plain letters can sit side by side, in any order.</li>
  <li>A string with no brackets returns itself.</li>
</ul>

<table>
  <tr><th>s</th><th>returns</th></tr>
  <tr><td><code>"3[a2[c]]"</code></td><td><code>"accaccacc"</code></td></tr>
  <tr><td><code>"2[abc]3[cd]ef"</code></td><td><code>"abcabccdcdcdef"</code></td></tr>
  <tr><td><code>"abc"</code></td><td><code>"abc"</code></td></tr>
</table>

<h3>Constraints</h3>
<ul>
  <li><code>s</code> is always well formed. Brackets are balanced, and every <code>[</code> follows a count.</li>
  <li>Digits only appear right before <code>[</code>.</li>
  <li>Every count <code>k</code> is between 1 and 300.</li>
  <li>The result is at most 200,000 characters.</li>
</ul>

<h3>Important</h3>
<p>The tests check every return value.</p>
<p>A count is every digit before the <code>[</code>, the same rule as level 1.
Some hidden cases nest seventeen levels deep and others place 20,000 groups
side by side, so avoid rebuilding the whole result on every bracket.</p>

<h3>Example</h3>
<pre><code>decode("3[a2[c]]")         # "accaccacc"
decode("2[abc]3[cd]ef")    # "abcabccdcdcdef"
decode("abc")              # "abc"</code></pre>
`,
    },
  ],
  hints: [
    'Walk the string with an index. Take the letter, then move a second index forward over every digit that follows it.',
    'int("03") in Python and Number("03") in JavaScript are both 3, so once you have every digit of a count, leading zeros and a zero count need no special handling.',
    'For compress, use two indexes: one at the start of a block, one that walks while the letter stays the same. Append the letter and the distance between them.',
    'For decode, keep a stack of (text built so far, repeat count). Push and reset on "[", pop and repeat on "]".',
    'Append pieces to a list or an array and join once at the end. Adding to a string in a loop can turn a 200,000 character result quadratic.',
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

<h3>Why plain functions</h3>
<p>None of the three keeps anything between calls, so a class would only be a
namespace. The interview asks for functions, and that is what the judge calls.
Wrapping them in a class costs a constructor nobody needs and makes every
call site longer.</p>

<h3>Level 1: one index, two loops</h3>
<pre><code>def expand(s):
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
<pre><code>def decode(s):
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
  <li><code>expand</code>: O(n + m) for an input of n characters and a result of m.</li>
  <li><code>compress</code>: O(n).</li>
  <li><code>decode</code>: O(m x d) in the worst case for a result of m characters nested d deep, because the text inside a bracket is copied again at every level that contains it. Interviewers ask about this, so say it.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Reading only one digit of a count.</li>
  <li>Finding runs with a regular expression or <code>isalpha</code> and losing the last run because it is only written when the next letter arrives.</li>
  <li>Treating a zero count as an error, or as one letter.</li>
  <li>Skipping the count of 1 in <code>compress</code>, which produces <code>"a3b"</code>, a string <code>expand</code> cannot read.</li>
  <li>Merging <code>a</code> and <code>A</code> into one block.</li>
  <li>Building the result with <code>+=</code> in a loop. CPython and V8 often get away with it, Java's <code>String</code> and many other languages do not.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Counts up to 10^9.</strong> The result no longer fits in memory. Return an iterator of (letter, count) pairs, or a generator of characters, and let the consumer stream it.</li>
  <li><strong>Invalid input.</strong> A letter with no count or unbalanced brackets. Decide between raising and skipping, and say which before you code it.</li>
  <li><strong>Random access.</strong> Return the k-th character of the expanded text without building it. Store each run's end offset and binary search, or for level 3 compute lengths bottom up and walk down.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: { python: runnerPython, javascript: runnerJavaScript },
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./gemini-expand-string.tests.json').then((module) => module.default as TestCase[]),
}
