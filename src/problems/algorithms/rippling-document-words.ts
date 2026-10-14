import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './rippling-document-words.leetcode.json'
import referenceJavaScript from './rippling-document-words.reference.js?raw'
import referencePython from './rippling-document-words.reference.py?raw'
import starterJavaScript from './rippling-document-words.starter.js?raw'
import starterPython from './rippling-document-words.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>A document is one string that holds words, delimiter characters, spaces,
tabs and line breaks. Each question also gives you <code>delimiters</code>, a
string whose characters separate words. Throughout this problem:</p>
<ul>
  <li>A <strong>separator</strong> is a space, a tab (<code>\\t</code>), a newline (<code>\\n</code>), a carriage return (<code>\\r</code>), or any character that appears in <code>delimiters</code>.</li>
  <li>A <strong>word</strong> is a maximal run of characters that are not separators. Separators in a row, or at either end of the document, never make an empty word.</li>
  <li>Delimiters match exactly as given. With <code>delimiters = "x"</code>, a lowercase <code>x</code> separates words and an uppercase <code>X</code> does not.</li>
</ul>
<p>Each level adds one method to <code>class Solution</code> in Python, or one
function in JavaScript. All of them read the document the same way.</p>
`

const source = `
<p>Reported by a candidate in an on-campus SWE internship drive in India, in a
<a href="https://leetcode.com/discuss/post/8485774/rippling-swe-internship-expon-campus-by-t8k25/" target="_blank" rel="noreferrer">LeetCode Discuss post</a>
dated August 27, 2026. The round ran on HackerRank as three build-up questions
on the same document: count the words, then find the word that occurs most
often, then the top k frequent words. In the poster's words: "you are given a
document which consist of words in strings form, delimiters, newline,
whitespaces. so you have to tell length of document taking in account only
words". The interviewer had sample tests to run, wanted every edge case
handled with full working code, and asked for more than one way to count
(split, store the words then take the length, a counter).</p>
<p>The report does not give the exact separator rules or the tie-break. The
ones here (words compared without case, ties broken alphabetically as in
LeetCode 692) are the usual answers to those clarifying questions.</p>
`

export const ripplingDocumentWords: Problem = {
  slug: 'rippling-document-words',
  title: 'Words in a Document',
  difficulty: 'Medium',
  budgetMinutes: 30,
  companies: ['rippling'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Strings', 'Hashing', 'Sorting', 'Heap'],
  oopFocus: [
    'Write the split once and reuse it at every level',
    'Name every edge case before coding: empty, only separators, separators at the ends',
    'Put the whole ranking rule in one sort key instead of patching ties afterwards',
  ],
  summary:
    'A Rippling internship round in three build-up levels: count the words in a document with custom delimiters, find the most frequent word, then the top k.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 10,
      title: 'Count the words',
      goal: 'Count words, never separators',
      description: 'How many words the document holds.',
      statement: `
<p>Given a string <code>document</code> and a string <code>delimiters</code>,
return the number of words in <code>document</code>.</p>
<ul>
  <li>Only words count. A separator is never part of the answer, however many of them there are.</li>
  <li>Return <code>0</code> when the document holds no words, including when it is empty.</li>
  <li><code>delimiters</code> may be empty, and then only whitespace separates words. Punctuation that is not a delimiter stays inside its word: with no delimiters, <code>"well-known"</code> is one word.</li>
</ul>
<p>Write <code>countWords(document, delimiters)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>0 &lt;= document.length &lt;= 10<sup>5</sup></code></li>
  <li><code>document</code> holds printable ASCII characters (codes 32 to 126), tabs, newlines and carriage returns.</li>
  <li><code>0 &lt;= delimiters.length &lt;= 20</code>, and <code>delimiters</code> holds printable ASCII characters other than the space. A character may appear in it more than once, and letters and digits are allowed.</li>
</ul>
<p><strong>Follow-up:</strong> the interviewer asked for more than one way to
count. Split and take the length is one. Can you count in a single pass
without building a list of the words?</p>
`,
    },
    {
      level: 2,
      minutes: 10,
      title: 'The most frequent word',
      goal: 'Count each word, ignoring case',
      description: 'The word that occurs most often.',
      statement: `
<p>Given <code>document</code> and <code>delimiters</code>, return the word
that occurs most often.</p>
<ul>
  <li>Split the document into words exactly as in level 1.</li>
  <li>Words are compared without case: <code>"Apple"</code>, <code>"apple"</code> and <code>"APPLE"</code> are the same word. Only the letters <code>A</code> to <code>Z</code> have a case; digits and punctuation inside a word stay as they are.</li>
  <li>Split first, then ignore case. With <code>delimiters = "x"</code>, <code>"boXes"</code> is one word, <code>boxes</code>, because the uppercase <code>X</code> is not a delimiter.</li>
  <li>Return the word in lowercase.</li>
  <li>When several words share the highest count, return the one that comes first alphabetically. Compare the lowercase words character by character by character code, the way <code>&lt;</code> compares strings in Python and JavaScript. A word comes before any longer word it is a prefix of.</li>
  <li>Return <code>""</code> when the document holds no words.</li>
</ul>
<p>Write <code>mostFrequentWord(document, delimiters)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The same as level 1.</li>
</ul>
<p><strong>Follow-up:</strong> can you find the answer in one pass over the
counts, without sorting them?</p>
`,
    },
    {
      level: 3,
      minutes: 10,
      title: 'The top k',
      goal: 'Rank every word by count, then alphabetically',
      description: 'The k most frequent words, in order.',
      statement: `
<p>Given <code>document</code>, <code>delimiters</code> and an integer
<code>k</code>, return the <code>k</code> most frequent words.</p>
<ul>
  <li>Words and case work exactly as in level 2, and every word comes back in lowercase.</li>
  <li>A higher count comes first. Words with equal counts come in alphabetical order, compared the same way as in level 2.</li>
  <li>If there are fewer than <code>k</code> distinct words, return all of them in that order.</li>
  <li>Return an empty list when <code>k</code> is 0 or the document holds no words.</li>
  <li>When <code>k</code> is at least 1, the first entry is always <code>mostFrequentWord(document, delimiters)</code>.</li>
</ul>
<p>Write <code>topKFrequentWords(document, delimiters, k)</code>. The order of
the list is judged.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The same as level 1 for <code>document</code> and <code>delimiters</code>.</li>
  <li><code>0 &lt;= k &lt;= 10<sup>5</sup></code></li>
</ul>
<p><strong>Follow-up:</strong> sorting every distinct word is
O(m log m) for m distinct words. Can you do it in O(m log k) with a heap that
never holds more than k words?</p>
`,
    },
  ],
  hints: [
    'Every level starts the same way: turn the document into a list of words. Write that once as a helper. A set of separator characters makes each check O(1).',
    'Walk the string and remember where the current word started. A separator ends the word if one is open. Do not forget the word still open when the string ends.',
    'Another way: replace every delimiter with a space, then split on whitespace. In Python, str.split() with no argument already drops the empty pieces; in JavaScript, split on /\\s+/ and filter out empty strings.',
    'For the most frequent word, lowercase each word after splitting and count with a dict or a Map. Then scan the counts once, keeping the best so far: a higher count wins, an equal count wins only if the word is alphabetically smaller.',
    'For the top k, sort the distinct words by a key of (minus the count, the word). That one key does both the count order and the tie-break.',
    'To keep a heap at size k, the heap has to pop the word that ranks worst, so a lower count, or on equal counts the alphabetically larger word, must sit at the top. Pop everything at the end and reverse.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>What separates words?</strong> Whitespace of every kind (spaces, tabs, <code>\\n</code>, <code>\\r</code>) and every character in <code>delimiters</code>.</li>
  <li><strong>What about several separators in a row, or at the ends?</strong> They make no empty words. This is where a plain <code>split(" ")</code> goes wrong.</li>
  <li><strong>Is an apostrophe or a hyphen part of a word?</strong> Only if it is not a delimiter. Saying this out loud shows you thought about <code>"it's"</code> and <code>"well-known"</code>.</li>
  <li><strong>Does case matter when counting?</strong> No from level 2 on, and the answer is lowercase.</li>
  <li><strong>How are ties broken?</strong> Alphabetically. Without this the answer is not unique and cannot be judged.</li>
  <li><strong>Is the text ASCII?</strong> Here yes. With Unicode, lowercasing and what counts as a letter both get harder; ask before assuming.</li>
</ul>
<p>The report says the interviewer wanted all the edge cases and full working
code against sample tests. Listing these first is most of that.</p>

<h3>Level 1: split, or count word starts</h3>
<pre><code>WHITESPACE = " \\t\\n\\r"

def _words(document, delimiters):
    table = str.maketrans({ch: " " for ch in WHITESPACE + delimiters})
    return document.translate(table).split()

def countWords(self, document, delimiters):
    return len(_words(document, delimiters))</code></pre>
<p>Turning every separator into a space and calling <code>split()</code> with
no argument drops the empty pieces for you. The interviewer asked for other
ways too, so have them ready:</p>
<ul>
  <li><strong>A single pass.</strong> Walk the string with a flag <code>in_word</code>. A character that is not a separator while <code>in_word</code> is false starts a word: add one and set the flag. A separator clears it. O(n) time, O(1) extra space, no list of words.</li>
  <li><strong>A regular expression.</strong> <code>re.findall(r"[^" + re.escape(seps) + "]+", document)</code>. Escaping matters, since <code>delimiters</code> may contain <code>]</code>, <code>^</code> or <code>-</code>.</li>
  <li><strong>Store, then measure.</strong> Build the list with the helper and take its length. It costs O(n) memory, and pays off at levels 2 and 3, which need the words anyway.</li>
</ul>
<p>In JavaScript the same walk keeps the index where the current word started
and slices it out at the next separator, or at the end of the string.</p>

<h3>Level 2: count, then one scan</h3>
<pre><code>def mostFrequentWord(self, document, delimiters):
    counts = Counter(word.lower() for word in _words(document, delimiters))
    return min(counts, key=lambda word: (-counts[word], word), default="")</code></pre>
<p>The key <code>(-count, word)</code> says "higher count, then earlier in the
alphabet" in one tuple, so <code>min</code> finds it in a single pass. Split
before lowercasing: lowercasing first would turn an uppercase <code>X</code>
into a delimiter when <code>delimiters</code> holds <code>"x"</code>.</p>

<h3>Level 3: the same key, sorted</h3>
<pre><code>def topKFrequentWords(self, document, delimiters, k):
    counts = Counter(word.lower() for word in _words(document, delimiters))
    ranked = sorted(counts, key=lambda word: (-counts[word], word))
    return ranked[:k]</code></pre>
<p>This is LeetCode 692 with a custom split in front. Slicing handles
<code>k = 0</code> and a <code>k</code> larger than the number of distinct
words without a special case.</p>

<h3>Complexity</h3>
<ul>
  <li>Splitting and counting: O(n) for a document of n characters.</li>
  <li>Level 2: O(m) more for m distinct words.</li>
  <li>Level 3: O(m log m) with a sort, O(m log k) with a heap of size k, O(n + m) with a bucket per count (then sort only inside the buckets you need).</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li><code>document.split(" ")</code>, which keeps empty strings for double spaces and ignores tabs and newlines.</li>
  <li>Splitting on whitespace and forgetting the delimiters, or replacing delimiters but not <code>\\r</code>, so a Windows line ending sticks to the last word of each line.</li>
  <li>Losing the last word because it is only saved when the next separator arrives.</li>
  <li>Lowercasing the whole document before splitting.</li>
  <li>Breaking ties by first appearance in the document instead of alphabetically.</li>
  <li>Building a regular expression from <code>delimiters</code> without escaping it.</li>
  <li>A heap that keeps the best k but pops in the wrong order, so equal counts come out reversed.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>A huge file.</strong> Read it in chunks and keep only the counts. A word can be cut at a chunk boundary, so carry the unfinished tail of each chunk into the next one.</li>
  <li><strong>Too many distinct words for memory.</strong> Hash each word to one of several files, count each file on its own, keep the top k of each and merge. Or use a Count-Min Sketch with a small heap when an approximate answer is fine.</li>
  <li><strong>Top k in a sliding window of the last N words.</strong> Keep counts for the window and update them as words enter and leave; an ordered structure keyed on (count, word) gives the top k.</li>
  <li><strong>Unicode and apostrophes.</strong> Is <code>"don't"</code> one word? Does <code>"Straße"</code> equal <code>"STRASSE"</code>? <code>casefold()</code> answers the second in Python; the first is a product decision.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./rippling-document-words.tests.json').then((module) => module.default as TestCase[]),
}
