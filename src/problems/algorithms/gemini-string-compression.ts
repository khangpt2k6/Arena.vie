import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './gemini-string-compression.leetcode.json'
import referenceJavaScript from './gemini-string-compression.reference.js?raw'
import referencePython from './gemini-string-compression.reference.py?raw'
import starterJavaScript from './gemini-string-compression.starter.js?raw'
import starterPython from './gemini-string-compression.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Gemini's market data feed ships each trade tape as an array of characters,
<code>chars</code>, one character per tick. Before a tape goes out it is
compressed with run-length encoding, written over the same array.</p>
<p>Cut the tape into blocks, where a block is a maximal stretch of equal
neighbouring characters. Each block is encoded as its character and then,
only when the block is longer than one character, its length in decimal, one
digit per array entry. A block of twelve <code>"a"</code> becomes
<code>"a"</code>, <code>"1"</code>, <code>"2"</code>, and a lone
<code>"b"</code> stays <code>"b"</code>.</p>
<p>Write the encoded tape over the front of <code>chars</code> and return the
number of entries it takes, <code>k</code>. The judge reads
<code>chars[0]</code> to <code>chars[k - 1]</code> and nothing after them, so
leftovers past that point can be anything.</p>
<p>Work in place with O(1) extra memory: no second array.</p>
<p>Write <code>compress(chars)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>chars</code> has between 1 and 2 * 10<sup>4</sup> entries.</li>
  <li>Every entry is one character: a letter in either case, a digit or a symbol. A digit in the input is a character like any other.</li>
  <li>Case matters. <code>"a"</code> and <code>"A"</code> are different characters.</li>
</ul>
<p><strong>Follow-up:</strong> before you code, can you show that the write
index never overtakes the read index? That is why this can be done in
place.</p>
`

const source = `
<p>LeetCode 443, String Compression, with a trade tape as the framing.</p>
<p>A 2024 Gemini hiring manager screen asked to expand a run-length string
such as <code>"a3b1"</code> (Expand a Compressed String on this site). Prep-site
lists for Gemini (TechPrep, Dataford) carry Decode String, LeetCode 394, which
is already level 3 of Expand a Compressed String. This problem takes the other
direction: compression, in place.</p>
<p>LeetCode 443 is also on MongoDB's all-time LeetCode company list (the
<a href="https://github.com/snehasishroy/leetcode-companywise-interview-questions/tree/master/mongodb" target="_blank" rel="noreferrer">GitHub snapshot</a>
updated in August 2026), with no dated report or level.</p>
<p>ServiceNow: an entry level candidate in Santa Clara (March 2025) wrote on
<a href="https://www.glassdoor.com/Interview/ServiceNow-Interview-E403326-RVW97336608.htm" target="_blank" rel="noreferrer">Glassdoor</a>
that their 45 minute HackerRank round was one question that edits a
character array in place, without naming it. LeetCode 443 is at 87.5% on the
<a href="https://raw.githubusercontent.com/snehasishroy/leetcode-companywise-interview-questions/master/servicenow/all.csv" target="_blank" rel="noreferrer">ServiceNow LeetCode list</a>,
and an IC2 candidate got a String Compression III variant in July 2025
(<a href="https://leetcode.com/discuss/post/6956018/" target="_blank" rel="noreferrer">LeetCode Discuss</a>).</p>
`

export const geminiStringCompression: Problem = {
  slug: 'gemini-string-compression',
  title: 'Compress the Trade Tape',
  difficulty: 'Medium',
  budgetMinutes: 30,
  companies: ['gemini', 'mongodb', 'servicenow'],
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
  source,
  description,
  functional: true,
  leetcode,
  levels: [],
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
