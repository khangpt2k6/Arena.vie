import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './meta-word-abbreviation.leetcode.json'
import referenceJavaScript from './meta-word-abbreviation.reference.js?raw'
import referencePython from './meta-word-abbreviation.reference.py?raw'
import starterJavaScript from './meta-word-abbreviation.starter.js?raw'
import starterPython from './meta-word-abbreviation.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Two short string scans that are mostly edge cases, as one Meta intern
interview paired them: LeetCode 408, Valid Word Abbreviation, then
LeetCode 8, String to Integer (atoi). Each level adds one method to
<code>class Solution</code> in Python, or one function in JavaScript.</p>
<p>A Meta round is two questions in 45 minutes. These two are short enough
that the interviewer is grading speed and the edge cases you name before
you are asked, so try both in under 25 minutes, saying each case out
loud.</p>
`

const source = `
<p>A candidate for Meta's Summer 2025 SWE internship wrote on LeetCode
Discuss twice about the same interview, held on 2 December 2024: the two
questions were LeetCode 8 and LeetCode 408
(<a href="https://leetcode.com/discuss/post/6140109/facebookmeta-intern-summer-2025-sde-by-v-8u0d/" target="_blank" rel="noreferrer">first post</a>,
<a href="https://leetcode.com/discuss/post/6130989/metafacebook-intern-interview-please-hel-0uiy/" target="_blank" rel="noreferrer">second post</a>).
They solved both bug free in 33 minutes, covered edge cases and
complexity, and missed one pruning the interviewer asked about. The posts
do not say which question came first or whether either was changed; this
problem uses the LeetCode statements as they are.</p>
<p>Valid Word Abbreviation is also second on LeetCode's all-time Meta list
(as mirrored in the
<a href="https://github.com/liquidslr/leetcode-company-wise-problems/tree/main/Meta" target="_blank" rel="noreferrer">liquidslr company-wise lists</a>,
updated 21 October 2026).</p>
`

export const metaWordAbbreviation: Problem = {
  slug: 'meta-word-abbreviation',
  title: 'Word Abbreviation, Then atoi',
  difficulty: 'Easy',
  budgetMinutes: 25,
  companies: ['meta'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Strings', 'Two pointers', 'Parsing'],
  oopFocus: [
    'Walk two strings with two indexes and build numbers digit by digit as you go',
    'List the edge cases before coding: leading zeros, running past the end, empty input, overflow',
    'Clamp while reading, so the number never needs more than 32 bits of room',
  ],
  summary:
    'LeetCode 408 and LeetCode 8, the pair one Meta intern got in December 2024: check an abbreviation like "k8s" against a word, then parse an integer with whitespace, a sign, junk and 32 bit clamping.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 10,
      title: 'Valid word abbreviation',
      goal: 'Two indexes, one of them jumping',
      description: 'LeetCode 408: does the abbreviation match the word?',
      statement: `
<p>One way to shorten a word is to swap some stretches of its letters for
how many letters they hold, the way <code>"kubernetes"</code> becomes
<code>"k8s"</code>. The stretches must be non-empty and must not touch each
other. <code>"database"</code> can be shortened to <code>"d6e"</code>,
<code>"data4"</code>, <code>"2t1b3"</code> or <code>"8"</code>, or left
as it is.</p>
<p>Write <code>validWordAbbreviation(word, abbr)</code>, which returns
<code>true</code> when <code>abbr</code> is a correct shortening of
<code>word</code> and <code>false</code> when it is not.</p>
<ul>
  <li>Consecutive digits in <code>abbr</code> are read as one number: <code>"d33e"</code> means skip 33 letters, not 3 and then 3.</li>
  <li>A number never starts with 0, and a skip of 0 letters is not allowed: <code>"d06e"</code> and <code>"d0atabase"</code> are both wrong.</li>
  <li>Each letter in <code>abbr</code> must be the letter at that spot in <code>word</code>, and the two must end at the same time.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>word</code> is 1 to 20 lowercase letters.</li>
  <li><code>abbr</code> is 1 to 10 characters, each a lowercase letter or a digit, and every number in it fits in 32 bits.</li>
</ul>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'String to integer',
      goal: 'Four phases, each with its own edge cases',
      description: 'LeetCode 8: read a 32 bit integer out of a messy string.',
      statement: `
<p>Write <code>myAtoi(s)</code>, which pulls a signed 32 bit integer off
the front of <code>s</code> in four steps:</p>
<ol>
  <li>Step over any spaces at the start. Only the space character counts, not tabs or newlines.</li>
  <li>If the next character is <code>+</code> or <code>-</code>, it sets the sign. Without one, the number is positive.</li>
  <li>Take digits for as long as they last. Zeros at the front are fine. If not a single digit is found, return 0.</li>
  <li>If the value falls outside -2<sup>31</sup> to 2<sup>31</sup> - 1, return the nearer end of that range.</li>
</ol>
<ul>
  <li>Whatever follows the digits is ignored: <code>"-12.5e3"</code> gives -12, and <code>"5-3"</code> gives 5.</li>
  <li>If anything other than spaces comes before the sign or digits, there is no number: <code>"page 42"</code> gives 0, and so does <code>"-+7"</code>.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>s</code> has 0 to 200 characters: letters, digits, spaces, <code>+</code>, <code>-</code> and <code>.</code>.</li>
</ul>
<p><strong>Follow-up:</strong> in a language with fixed width integers,
how do you see an overflow coming before it happens?</p>
`,
    },
  ],
  hints: [
    'Level 1: keep one index into the word and one into the abbreviation. A letter must match and moves both; a number moves only the word index, by that many letters.',
    'Check for a 0 at the start of a number before reading it. That one test rejects both a leading zero and a skip of zero letters.',
    'Return true only if both indexes reach the end together. A skip that jumps past the end of the word is a false, not an error.',
    'Level 2: write the four phases as four short loops or ifs, in order: spaces, sign, digits, clamp. Do not trim, split or use a regex; the rules are about the exact prefix.',
    'Clamp inside the digit loop: once the value passes 2^31 - 1 (or 2^31 for a negative), return the bound. Then a 200 digit input never builds a 200 digit number.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Level 1: is <code>"0"</code> a valid skip?</strong> No, and neither is a leading zero. Say it before you code; it is the edge case the question exists for.</li>
  <li><strong>Level 1: can two numbers be adjacent?</strong> No. Digits next to each other are one number.</li>
  <li><strong>Level 2: what counts as whitespace?</strong> Only <code>' '</code>, in LeetCode's version. Ask.</li>
  <li><strong>Level 2: what happens after the digits?</strong> Ignored. <code>"731xyz"</code> is 731, not an error.</li>
  <li><strong>Level 2: overflow?</strong> Clamp, do not wrap and do not throw.</li>
</ul>

<h3>Level 1: two indexes</h3>
<pre><code>def validWordAbbreviation(self, word, abbr):
    i = j = 0
    while i &lt; len(word) and j &lt; len(abbr):
        if abbr[j].isdigit():
            if abbr[j] == "0":
                return False
            skip = 0
            while j &lt; len(abbr) and abbr[j].isdigit():
                skip = skip * 10 + int(abbr[j])
                j += 1
            i += skip
        else:
            if word[i] != abbr[j]:
                return False
            i += 1
            j += 1
    return i == len(word) and j == len(abbr)</code></pre>
<p>Every character of <code>abbr</code> is read once, and the word index
jumps over skipped letters without touching them: O(len(abbr)) time, O(1)
space. The final check covers three endings at once: a skip that overshot
the word (<code>i</code> too big), an abbreviation that stopped early
(<code>i</code> too small), and letters left over in the abbreviation
(<code>j</code> too small).</p>
<p>The December 2024 post does not say which pruning the intern missed.
One worth naming here is the early exit: the moment a skip carries
<code>i</code> past the end of the word, the answer is false and there is
no need to read on. The loop condition does that for you.</p>

<h3>Level 2: four phases</h3>
<pre><code>def myAtoi(self, s):
    i, n = 0, len(s)
    while i &lt; n and s[i] == " ":
        i += 1
    sign = 1
    if i &lt; n and s[i] in "+-":
        sign = -1 if s[i] == "-" else 1
        i += 1
    value = 0
    while i &lt; n and s[i].isdigit():
        value = value * 10 + int(s[i])
        if sign * value &gt; 2**31 - 1:
            return 2**31 - 1
        if sign * value &lt; -2**31:
            return -2**31
        i += 1
    return sign * value</code></pre>
<p>Each phase only moves forward, so the whole thing is one pass: O(n)
time, O(1) space. Python's integers never overflow, so clamping inside the
loop is about keeping the number small and about showing the interviewer
you know where overflow would happen.</p>
<p>In Java or C++, check before multiplying:
<code>value &gt; (INT_MAX - digit) / 10</code> means the next step would
overflow. That is the follow-up answer. In JavaScript every number is a
double, exact up to 2<sup>53</sup>, so clamping inside the loop also keeps
the arithmetic exact.</p>

<h3>Complexity</h3>
<ul>
  <li>Level 1: O(len(abbr)) time, O(1) space.</li>
  <li>Level 2: O(n) time, O(1) space.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Level 1: reading each digit as its own skip, so <code>"d33e"</code> skips 3 then 3.</li>
  <li>Level 1: checking for leading zeros only when the number has more than one digit, which lets <code>"0"</code> through.</li>
  <li>Level 1: returning <code>true</code> when the loop ends because the word ran out, with abbreviation characters still unread.</li>
  <li>Level 2: <code>s.strip()</code>, which also drops trailing spaces (harmless) and tabs and newlines (wrong by LeetCode's rule).</li>
  <li>Level 2: accepting a second sign, or a space between the sign and the digits.</li>
  <li>Level 2: <code>int(s)</code> on a cleaned slice, which throws on an empty slice and hides the four phases the interviewer wants to see.</li>
  <li>Level 2: the clamp for negatives. The lowest value is -2<sup>31</sup>, one further from zero than the highest.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Generate every abbreviation of a word</strong> (LeetCode 320): backtracking, keep or skip each letter, 2<sup>n</sup> results.</li>
  <li><strong>Shortest unique abbreviation against a dictionary</strong> (LeetCode 411): the hard version, with bitmasks.</li>
  <li><strong>Valid number</strong> (LeetCode 65): atoi grown to decimals and exponents; a small state machine is the clean answer.</li>
  <li><strong>Reverse integer</strong> (LeetCode 7): the same overflow check, on the way out.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./meta-word-abbreviation.tests.json').then((module) => module.default as TestCase[]),
}
