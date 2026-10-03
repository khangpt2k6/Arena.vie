import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './gemini-string-compression.leetcode.json'
import referenceJavaScript from './gemini-string-compression.reference.js?raw'
import referencePython from './gemini-string-compression.reference.py?raw'
import starterJavaScript from './gemini-string-compression.starter.js?raw'
import starterPython from './gemini-string-compression.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Part of the Gemini online assessment set. Run-length compression of a
character array, written over the array itself, in LeetCode's format
(LeetCode 443). It is the inverse of the <code>a3b1</code> expansion Gemini
asked in a 2024 screen, with two twists: a block of one keeps no count, and
there is no second array to write into.</p>
`

export const geminiStringCompression: Problem = {
  slug: 'gemini-string-compression',
  title: 'Compress a Tape In Place',
  difficulty: 'Medium',
  budgetMinutes: 30,
  companies: ['gemini'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Strings', 'Two pointers', 'In place'],
  oopFocus: [
    'Keep a read index and a write index and prove the writer never passes the reader',
    'Return a length and let the caller read a prefix, the way LeetCode judges in place work',
    'Write multi-digit counts one digit per entry',
  ],
  summary:
    'Run-length compress a character array in place: a block of one stays a single character, longer blocks add their length digit by digit, and you return the new length.',
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      title: 'Compress in place',
      goal: 'Turn a a b c c c into a 2 b c 3 without a second array',
      description: 'Run-length compress a character array over itself and return the new length.',
      statement: `
<p>You get <code>chars</code>, an array where every entry is one character.
Compress it with run-length encoding and write the result over the front of
the same array.</p>
<p>Read the array as blocks of equal adjacent characters, left to right. Each
block becomes:</p>
<ul>
  <li>the character on its own, when the block has length 1</li>
  <li>the character followed by the block's length in decimal, when the block is longer, with each digit in its own entry. Twelve <code>"a"</code> become <code>"a"</code>, <code>"1"</code>, <code>"2"</code>.</li>
</ul>
<p>Return <code>k</code>, the length of the compressed form. The judge reads
the first <code>k</code> entries of <code>chars</code> after your call and
ignores everything past them, so you do not need to clear or shrink the
rest.</p>
<p>Write <code>compress(chars)</code>. Use only constant extra space: no
second array, no building a string and copying it back.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= chars.length &lt;= 2 * 10<sup>4</sup></code></li>
  <li>Each <code>chars[i]</code> is one printable ASCII character: a letter, a digit or a symbol. Digits in the input are characters like any other.</li>
  <li>Case matters. <code>"a"</code> and <code>"A"</code> are different characters.</li>
</ul>
<p><strong>Follow-up:</strong> can you show, before you code, that the write
index never overtakes the read index? That is the whole reason this works in
place.</p>
<p><strong>Where this comes from</strong></p>
<p>Reported: a 2024 Gemini hiring manager screen asked to expand a run-length
string such as <code>"a3b1"</code> (Expand a Compressed String on this site).
Prep-site lists for Gemini (TechPrep, Dataford) carry Decode String, LeetCode
394, but that problem is already level 3 of Expand a Compressed String, so this
set takes the other direction instead: LeetCode 443, compression in place.</p>
`,
    },
  ],
  hints: [
    'Use two indexes. read walks over the input to find each block, write marks where the next output entry goes.',
    'For a block from start to read (exclusive), write the character, then, only if read - start > 1, write the digits of read - start.',
    'A block of length L becomes at most 1 + digits(L) entries, and that is never more than L. So write never passes start, and you never overwrite something you still need to read.',
    'Get the digits from str(L) in Python or String(L) in JavaScript. Writing L itself into one entry gives 12 instead of "1", "2".',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>What does a block of one become?</strong> Just the character. <code>["a","b"]</code> stays <code>["a","b"]</code>. This is where it differs from the <code>a3b1</code> format, which always writes a count.</li>
  <li><strong>Can the input hold digits?</strong> Yes, and they are plain characters. <code>["7","7","7"]</code> becomes <code>["7","3"]</code>.</li>
  <li><strong>What does the judge look at?</strong> The returned length and the first <code>k</code> entries. What sits after them does not matter.</li>
</ul>

<h3>Approach: a reader and a writer</h3>
<pre><code>def compress(self, chars):
    write = read = 0
    n = len(chars)
    while read &lt; n:
        ch, start = chars[read], read
        while read &lt; n and chars[read] == ch:
            read += 1
        chars[write] = ch
        write += 1
        if read - start &gt; 1:
            for digit in str(read - start):
                chars[write] = digit
                write += 1
    return write</code></pre>
<p>The safety argument fits in one line: a block of length <code>L</code>
writes 1 entry when <code>L</code> is 1, and <code>1 + digits(L)</code>
entries otherwise, and <code>1 + digits(L) &lt;= L</code> for every
<code>L &gt;= 2</code>. So after a block the writer is at or behind where the
block ended, and the next block is still untouched.</p>

<h3>Complexity</h3>
<ul>
  <li>Time O(n). Every entry is read once and written at most once.</li>
  <li>Extra space O(1). <code>str(L)</code> is at most 5 characters for these sizes, which is a constant.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Writing the count for a block of one, which turns <code>["a","b"]</code> into four entries and breaks the in place guarantee.</li>
  <li>Writing the number 12 into one entry instead of <code>"1"</code> and <code>"2"</code>.</li>
  <li>Comparing each character to the previous output entry instead of the previous input entry. Once a count has been written, the output holds digits that may match the next input character.</li>
  <li>Forgetting the last block because the loop only flushes when the character changes.</li>
  <li>Building a new list and copying it back. It passes the judge but breaks the constant space rule, and an interviewer will ask.</li>
  <li>Deleting and inserting into the list as you go. Each of those shifts the tail, which makes the whole pass O(n<sup>2</sup>).</li>
</ul>

<h3>Follow-ups</h3>
<ul>
  <li><strong>Decompress in place.</strong> The expansion can be longer than the input, so it cannot be done front to back. Compute the final length first, then fill from the back.</li>
  <li><strong>A streaming tape.</strong> Characters arrive one at a time. Keep the current character and its count, and emit a block only when the character changes or the stream ends.</li>
  <li><strong>Always write the count.</strong> That is the <code>a3b1</code> format from Expand a Compressed String. It can be longer than the input (<code>"ab"</code> becomes <code>"a1b1"</code>), so it can no longer be done in place.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./gemini-string-compression.tests.json').then((module) => module.default as TestCase[]),
}
