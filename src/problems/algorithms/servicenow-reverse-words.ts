import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './servicenow-reverse-words.leetcode.json'
import referenceJavaScript from './servicenow-reverse-words.reference.js?raw'
import referencePython from './servicenow-reverse-words.reference.py?raw'
import starterJavaScript from './servicenow-reverse-words.starter.js?raw'
import starterPython from './servicenow-reverse-words.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>A migration script copies ticket titles out of an old help desk that
stored each title with its words in reverse order. Put the words back. Each
level adds one method to <code>class Solution</code> in Python, or one
function in JavaScript.</p>
<p>Level 1 is LeetCode 151 on a string. Level 2 is LeetCode 186: the same
thing on a character array, changed in place. Level 3 is LeetCode 151's own
follow-up, in place on a messy character array.</p>
`

const source = `
<p>An entry-level Software Engineer candidate in Santa Clara, interviewed in
March 2025, wrote on
<a href="https://www.glassdoor.com/Interview/ServiceNow-Interview-E403326-RVW97336608.htm" target="_blank" rel="noreferrer">Glassdoor</a>
that the round was a 45 minute technical interview on HackerRank, with one
LeetCode style array question: edit a character array in place. The report
does not name the problem, so the statement here is reconstructed.</p>
<p>The
<a href="https://raw.githubusercontent.com/snehasishroy/leetcode-companywise-interview-questions/master/servicenow/all.csv" target="_blank" rel="noreferrer">ServiceNow LeetCode company list</a>
(snapshot updated August 2026) has three questions that edit a character
array in place: LeetCode 443 String Compression, LeetCode 186 Reverse Words in
a String II and LeetCode 151 Reverse Words in a String, whose follow-up asks
for the in-place version. String Compression is already on Arena.vie as
Compress the Trade Tape. This problem covers the other two. Level 3 is
LeetCode 151's follow-up, not a reported question.</p>
`

export const servicenowReverseWords: Problem = {
  slug: 'servicenow-reverse-words',
  title: 'Reverse the Words, Then Do It in Place',
  difficulty: 'Medium',
  budgetMinutes: 35,
  companies: ['servicenow'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Strings', 'Two pointers', 'In place'],
  oopFocus: [
    'Reverse the whole array, then reverse each word back, instead of moving words around',
    'Keep a read index and a write index when squeezing out spaces in place',
    'Write one helper that reverses a range and call it for both passes',
  ],
  summary:
    'Reverse the order of the words in a title, then do it in place on a character array, then in place on one with extra spaces.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 10,
      title: 'On a string',
      goal: 'Split, reverse, join, and mind the spaces',
      description: 'LeetCode 151: reverse the word order and clean up the spaces.',
      statement: `
<p><code>s</code> is a title whose words came out back to front. Spaces
separate the words, and every character that is not a space belongs to some
word. Give back the same words with the last one first, and one space
between each pair of neighbours.</p>
<ul>
  <li><code>s</code> may start or end with spaces, and words may be separated by more than one space.</li>
  <li>The result has no leading or trailing space and exactly one space between words.</li>
  <li>The characters inside a word keep their order: <code>"P1 outage"</code> becomes <code>"outage P1"</code>.</li>
</ul>
<p>Write <code>reverseWords(s)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>s</code> is 1 to 10<sup>5</sup> characters long.</li>
  <li>It holds letters, digits, punctuation and spaces <code>' '</code>, and at least one word.</li>
</ul>
`,
    },
    {
      level: 2,
      minutes: 10,
      title: 'In place',
      goal: 'Reverse everything, then each word',
      description: 'LeetCode 186: the same, on a character array, in place.',
      statement: `
<p>Now the title arrives as a character array <code>chars</code>, one
character per entry. Words are separated by exactly one space, and there is
no space at either end. Reverse the order of the words <strong>in
place</strong>: change <code>chars</code> itself and return nothing.</p>
<ul>
  <li>The judge reads <code>chars</code> after your function returns.</li>
  <li>Aim for O(1) extra space: no second array, no string built from it.</li>
</ul>
<p>Write <code>reverseWordsInPlace(chars)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>chars</code> has 1 to 10<sup>5</sup> entries, each a letter, a digit, punctuation or a space <code>' '</code>.</li>
  <li>There is at least one word, no space at either end, and exactly one space between words.</li>
</ul>
<p><strong>Follow-up:</strong> the judge cannot see how much memory you
used, but an interviewer can. Building a new list and copying it back
passes here and fails the question.</p>
`,
    },
    {
      level: 3,
      minutes: 15,
      title: 'In place, with messy spaces',
      goal: 'Squeeze out spaces with two indices, then level 2',
      description: 'LeetCode 151 follow-up: clean and reverse a character array in place.',
      statement: `
<p>Same as level 2, except the old help desk was careless with spaces:
<code>chars</code> may start or end with spaces, and words may be separated
by several. In place, move the words into reverse order at the front of
<code>chars</code>, separated by exactly one space, and return
<code>k</code>, the length of that result.</p>
<ul>
  <li>The judge reads the first <code>k</code> entries of <code>chars</code>. What you leave after them does not matter.</li>
  <li>The result has no leading or trailing space.</li>
  <li>Aim for O(1) extra space again.</li>
</ul>
<p>Write <code>cleanAndReverse(chars)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>chars</code> has 1 to 10<sup>5</sup> entries, each a letter, a digit, punctuation or a space <code>' '</code>.</li>
  <li>There is at least one word.</li>
</ul>
<p><strong>Follow-up:</strong> do the cleanup in one left to right pass.
Why can the write index never overtake the read index?</p>
`,
    },
  ],
  hints: [
    'Level 1: in Python, s.split() with no argument already drops empty words. In JavaScript, trim first and split on / +/, or filter out empty strings.',
    'Level 2: reversing the whole array puts the words in the right order, but each word comes out backwards.',
    'So reverse the whole array once, then walk it and reverse each word back. Both passes swap from the two ends of a range toward the middle.',
    'Write one helper, reverse(lo, hi), and use it for the whole array and for every word.',
    'Level 3: first squeeze out the extra spaces. Keep a write index. For each word you read, write one space (unless it is the first word) and then the word.',
    'After the squeeze, the first k entries look exactly like a level 2 input. Run level 2 on that prefix and return k.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>What counts as a word?</strong> A run of non-space characters. Punctuation stays inside the word: <code>"down!"</code> is one word.</li>
  <li><strong>Can there be extra spaces?</strong> At levels 1 and 3, yes, at both ends and between words. At level 2, no.</li>
  <li><strong>In place means what, exactly?</strong> Change the array you were given, using O(1) extra memory. Ask whether a helper array is allowed. The report stresses in place, so plan for no.</li>
  <li><strong>Can the input be empty or all spaces?</strong> Not here. Say what you would return if it could (an empty string, k = 0).</li>
</ul>

<h3>Level 1: split, reverse, join</h3>
<pre><code>def reverseWords(self, s):
    return ' '.join(reversed(s.split()))</code></pre>
<p>One line in Python because <code>split()</code> with no separator
collapses runs of whitespace and ignores both ends. In JavaScript,
<code>s.split(' ')</code> keeps empty strings between double spaces, so trim
and split on <code>/ +/</code>. O(n) time and O(n) space. Expect the
interviewer to say "now without split", which is where the next two levels
go.</p>

<h3>Level 2: reverse twice</h3>
<pre><code>def reverse(chars, lo, hi):
    while lo &lt; hi:
        chars[lo], chars[hi] = chars[hi], chars[lo]
        lo += 1; hi -= 1

def reverseWordsInPlace(self, chars):
    reverse(chars, 0, len(chars) - 1)
    start = 0
    for i in range(len(chars) + 1):
        if i == len(chars) or chars[i] == ' ':
            reverse(chars, start, i - 1)
            start = i + 1</code></pre>
<p>Reversing the whole array puts the last word first, but spelled
backwards. Reversing each word again fixes the spelling without moving it.
Every character is swapped at most twice: O(n) time, O(1) extra space. The
<code>i == len(chars)</code> check handles the last word, which has no space
after it.</p>

<h3>Level 3: squeeze, then level 2</h3>
<pre><code>def cleanAndReverse(self, chars):
    write, i, n = 0, 0, len(chars)
    while i &lt; n:
        if chars[i] == ' ':
            i += 1
            continue
        if write &gt; 0:
            chars[write] = ' '; write += 1
        while i &lt; n and chars[i] != ' ':
            chars[write] = chars[i]; write += 1; i += 1
    # chars[:write] is now a level 2 input
    reverse(chars, 0, write - 1)
    ... reverse each word in chars[:write] ...
    return write</code></pre>
<p>The write index only advances when the read index does, and a space is
only written after at least one space has been read past, so
<code>write &lt;= i</code> holds the whole time and no unread character is
overwritten. The prefix of length <code>write</code> has single spaces and
none at the ends, which is exactly what level 2 expects. O(n) time, O(1)
extra space.</p>

<h3>Complexity</h3>
<ul>
  <li>Level 1: O(n) time, O(n) space for the words and the result.</li>
  <li>Levels 2 and 3: O(n) time, O(1) extra space.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>JavaScript <code>split(' ')</code> on double spaces, which leaves empty words and doubles the spaces in the output.</li>
  <li>Forgetting the last word at level 2 because the word loop only reverses when it sees a space.</li>
  <li>Off by one in the range: reversing <code>start</code> to <code>i</code> drags the space into the word.</li>
  <li>Level 2 in Python: <code>chars = chars[::-1]</code> rebinds the local name and leaves the caller's array untouched. Use slice assignment or swaps.</li>
  <li>Level 3: writing the space after each word instead of before the next one, which leaves a trailing space.</li>
  <li>Level 3: <code>del chars[i]</code> for each extra space. It works, but every delete shifts the rest of the array, so it is O(n<sup>2</sup>).</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Rotate an array by k</strong> (LeetCode 189): the same reverse-three-times trick.</li>
  <li><strong>Reverse each word but keep the order</strong> (LeetCode 557): only the second pass.</li>
  <li><strong>String Compression</strong> (LeetCode 443): the other in-place character array question on the ServiceNow list, with the same read and write indices. It is on Arena.vie as Compress the Trade Tape.</li>
  <li><strong>Immutable strings.</strong> Python and JavaScript strings cannot change, which is why the in-place versions take an array. Say so if asked to do level 3 on a string.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./servicenow-reverse-words.tests.json').then((module) => module.default as TestCase[]),
}
