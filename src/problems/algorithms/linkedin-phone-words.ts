import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './linkedin-phone-words.leetcode.json'
import referenceJavaScript from './linkedin-phone-words.reference.js?raw'
import referencePython from './linkedin-phone-words.reference.py?raw'
import starterJavaScript from './linkedin-phone-words.starter.js?raw'
import starterPython from './linkedin-phone-words.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>A phone keypad puts three or four letters on each of the keys 2 to 9:</p>
<pre><code>2 abc   3 def   4 ghi   5 jkl
6 mno   7 pqrs  8 tuv   9 wxyz</code></pre>
<p>Keys 1 and 0 carry no letters. Given a list of known words, find the ones
a phone number spells. Level 1 answers one number. Level 2 answers many
numbers against the same words, and level 3 lets words come and go between
lookups.</p>
<p>Level 1 is a method of <code>class Solution</code> in Python, or a
function in JavaScript. Levels 2 and 3 are a design class that the judge builds once and then calls in
sequence. A level 2 or 3 case is two lines: the operations, then their
arguments.</p>
`

const source = `
<p>This is the most reported LinkedIn coding question of 2025 and 2026. A
<a href="https://leetcode.com/discuss/post/7714267/linkedin-sde2-phone-screen-by-oavo-x70c/" target="_blank" rel="noreferrer">LeetCode Discuss post</a>
from an SDE 2 phone screen (29 March 2026) gives the full setup: the keypad
mapping, a short list of known words built around LinkedIn, and two numbers
with their matches. The level 1 samples use that list. The same question shows up in
<a href="https://leetcode.com/discuss/post/7147622/linkedin-software-engineer-apps-technica-5s9l/" target="_blank" rel="noreferrer">an Apps technical screen</a>
(September 2025),
<a href="https://leetcode.com/discuss/post/7129086/linkedin-senior-software-engineer-techni-mxxt/" target="_blank" rel="noreferrer">a senior technical screen</a>
(August 2025),
<a href="https://leetcode.com/discuss/post/7103345/linkedin-sse-applications-tps-by-debmaly-yruj/" target="_blank" rel="noreferrer">a senior Apps phone screen</a>
(August 2025) and
<a href="https://leetcode.com/discuss/post/8585409/interview-experience-linkedin-software-e-evuf/" target="_blank" rel="noreferrer">an Applications phone screen</a>
(October 2026, one question with an extension). The
<a href="https://www.1point3acres.com/interview/company/linkedin" target="_blank" rel="noreferrer">1point3acres LinkedIn bank</a>
rates it high frequency, 8 sources from November 2025 to October 2026, SWE
phone screens and onsites.</p>
<p>The levels follow what candidates say the interviewer pushed for. An
<a href="https://leetcode.com/discuss/post/7310859/linkedin-sde-2-phone-screen-by-anonymous-84v0/" target="_blank" rel="noreferrer">SDE 2 candidate</a>
(October 2025) wrote the recursive letter combinations answer and was told a
more optimised version was expected. A
<a href="https://leetcode.com/discuss/post/7324485/linkedin-interview-experience-rejected-a-rfpc/" target="_blank" rel="noreferrer">rejected candidate</a>
(November 2025) was marked down for skipping a precomputation step, which is
level 2. An
<a href="https://leetcode.com/discuss/post/7530398/phone-screening-linkedin-for-apps-org-by-cypn/" target="_blank" rel="noreferrer">Apps phone screen</a>
(January 2026) had a follow-up to add and remove known words, which is level
3. None of these reports is an intern loop:
they are IC2 to senior full time screens. The method names, the order of the
returned words and the true or false returns at level 3 are this version's
choice.</p>
`

export const linkedinPhoneWords: Problem = {
  slug: 'linkedin-phone-words',
  title: 'Words on a Phone Keypad',
  difficulty: 'Medium',
  budgetMinutes: 35,
  companies: ['linkedin'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Strings', 'Hash map', 'Design'],
  oopFocus: [
    'Map each word to digits instead of each number to every letter combination',
    'Pay for an index once in the constructor when the same words answer many lookups',
    'Pick a bucket that keeps order and removes in O(1), so add and remove stay cheap',
  ],
  summary:
    'Find the known words a phone number spells on a keypad, then answer many numbers with an index built once, then keep that index current as words are added and removed.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 10,
      title: 'One number',
      goal: 'Turn words into digits, not digits into letters',
      description: 'Return the known words that a phone number spells.',
      statement: `
<p>Given a list of distinct lowercase words <code>knownWords</code> and a
string of digits <code>phoneNumber</code>, return every word in
<code>knownWords</code> that you can type by pressing the keys of
<code>phoneNumber</code> in order, one key per letter.</p>
<ul>
  <li>A word matches when it has exactly as many letters as the number has digits and each letter sits on the key in the same position. <code>good</code> matches <code>4663</code>; <code>goods</code> does not.</li>
  <li>Keys <code>1</code> and <code>0</code> have no letters, so a number that contains either one matches no word.</li>
  <li>Return the matches in the order they appear in <code>knownWords</code>. Return <code>[]</code> when nothing matches.</li>
</ul>
<p>Write <code>wordsFor(knownWords, phoneNumber)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>0 &lt;= knownWords.length &lt;= 10<sup>4</sup></code>, the words are distinct.</li>
  <li>Each word has 1 to 20 lowercase English letters.</li>
  <li><code>phoneNumber</code> has 1 to 20 characters, each a digit <code>0</code> to <code>9</code>.</li>
</ul>
<p><strong>Follow-up:</strong> LeetCode 17 lists every letter combination of
the number, then checks each against the words. On keys 7 and 9 an 18 digit
number has 4<sup>18</sup> combinations, and a hidden case is exactly that,
with a 1 second limit. Can you make the cost depend on the words instead?</p>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'Many numbers',
      goal: 'Build the index once, then each lookup is one hash',
      description: 'The same words answer thousands of numbers: precompute.',
      statement: `
<p>Now the words are fixed and the numbers keep coming. Implement the
<code>PhoneWords</code> class:</p>
<ul>
  <li><code>PhoneWords(String[] knownWords)</code> takes the distinct known words.</li>
  <li><code>String[] lookup(String phoneNumber)</code> returns the known words that <code>phoneNumber</code> spells, by the level 1 rules, in the order they appear in <code>knownWords</code>.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The level 1 limits on words and numbers hold, with up to 2 * 10<sup>4</sup> known words.</li>
  <li>At most 2 * 10<sup>4</sup> calls to <code>lookup</code> per case.</li>
</ul>
<p><strong>Follow-up:</strong> calling level 1 for every number reads all the
words each time. A hidden case has 5,000 words and 2,200 numbers, with a 300
ms limit, and that costs 10<sup>7</sup> word checks. What can the
constructor compute so that <code>lookup</code> only costs the size of its
answer?</p>
`,
    },
    {
      level: 3,
      minutes: 10,
      title: 'Words come and go',
      goal: 'Keep the index current in O(word length) per change',
      description: 'Add and remove known words between lookups.',
      statement: `
<p>Add two methods to <code>PhoneWords</code>:</p>
<ul>
  <li><code>boolean addWord(String word)</code> adds <code>word</code> to the known words and returns <code>true</code>. If it is already known, nothing changes and it returns <code>false</code>.</li>
  <li><code>boolean removeWord(String word)</code> removes <code>word</code> and returns <code>true</code>. If it is not known, nothing changes and it returns <code>false</code>.</li>
</ul>
<p><code>lookup</code> now returns its words in the order they became known:
the constructor's words first, in their order, then later additions. A word
that is removed and added again goes to the end.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The level 2 limits hold. Every added word has 1 to 20 lowercase letters.</li>
  <li>At most 4 * 10<sup>4</sup> calls in total per case.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case starts with 4,000 words and
makes 2,000 adds, removes and lookups, with a 300 ms limit. Rebuilding the
index after every change, or keeping one flat list and filtering it on every
lookup, runs past it. What does each change have to touch?</p>
`,
    },
  ],
  hints: [
    'Level 1: write a helper that turns a word into the digits you would press for it. Then a word matches when its digits equal phoneNumber.',
    'Compare lengths first. A word with a different length can never match, and the check is free.',
    'You never need a 1 or 0 rule of your own: no letter maps to those keys, so no word can produce them.',
    'Level 2: in the constructor, group the words by their digit string in a hash map. lookup is then one dictionary read.',
    'Level 3: a word lives in exactly one bucket, the one for its digits. Adding and removing touch that bucket only.',
    'For the order, use a bucket that remembers insertion order and still removes in O(1): a dict in Python, a Set in JavaScript.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Exact match or prefix?</strong> Exact: the word spells the whole number. Some interviewers then ask for words that are a prefix, or that appear anywhere in the number; both are a small change once you have the digits of each word.</li>
  <li><strong>What about 1 and 0?</strong> In the report, 1 maps to the empty string. Ask whether it should be skipped or should block a match. Here it blocks one.</li>
  <li><strong>Order of the answer?</strong> The report's sample lists linkedin before linkedgo, the input order. Ask, or say which order you return.</li>
  <li><strong>How many numbers per word list?</strong> This is the question behind level 2. One number means scan; many numbers means precompute.</li>
</ul>

<h3>Level 1: digits of each word</h3>
<pre><code>KEYPAD = {'2': 'abc', '3': 'def', '4': 'ghi', '5': 'jkl',
          '6': 'mno', '7': 'pqrs', '8': 'tuv', '9': 'wxyz'}
DIGIT_OF = {c: d for d, letters in KEYPAD.items() for c in letters}

def digits(word):
    return ''.join(DIGIT_OF[c] for c in word)

def wordsFor(self, knownWords, phoneNumber):
    return [w for w in knownWords
            if len(w) == len(phoneNumber) and digits(w) == phoneNumber]</code></pre>
<p>The tempting answer is LeetCode 17: build every letter combination of the
number, put the words in a set, and keep the combinations that are words.
That is O(4<sup>n</sup>) for an n digit number, and phone numbers are 10
digits or more. Going the other way costs O(L), the total letters of the
words, no matter how long the number is. Say that comparison out loud. It is
what the October 2025 interviewer was pushing for.</p>
<p>A trie of the words with the letter combinations walked through it also
works, since it only follows branches that exist. It is more code for the
same bound.</p>

<h3>Level 2: precompute the digit strings</h3>
<pre><code>class PhoneWords:
    def __init__(self, knownWords):
        self.by_number = {}
        for w in knownWords:
            self.by_number.setdefault(digits(w), []).append(w)

    def lookup(self, phoneNumber):
        return list(self.by_number.get(phoneNumber, []))</code></pre>
<p>The constructor is O(L) once. Each lookup is O(n) to hash the number plus
the size of the answer. Return a copy, so a caller who changes the list does
not change your index.</p>

<h3>Level 3: one bucket per word</h3>
<p>A word's digits never change, so it belongs to exactly one bucket. Adding
or removing it is O(length of the word) to compute the digits plus O(1) on
the bucket, as long as the bucket supports O(1) removal. A list does not; a
dict used as an ordered set does in Python, and a <code>Set</code> does in
JavaScript. Both keep insertion order, which gives the rule that a word added
back goes to the end for free. Drop a bucket when it empties, or the map
fills with empty entries over time.</p>

<h3>Complexity</h3>
<ul>
  <li>Level 1: O(L) time, where L is the total length of the words. O(1) extra space besides the answer.</li>
  <li>Level 2: O(L) to build, O(n + k) per lookup for an n digit number with k matches, O(L) space.</li>
  <li>Level 3: O(length of the word) per add or remove.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Generating letter combinations, which is exponential in the length of the number.</li>
  <li>Skipping the length check, so <code>goods</code> or <code>go</code> slips through on a prefix comparison.</li>
  <li>Writing the keypad table by hand and dropping a letter: s on 7 and z on 9 are the usual casualties.</li>
  <li>Level 3: a list bucket, so remove is O(bucket), or a plain set, which loses the order.</li>
  <li>Level 3: returning the bucket itself from <code>lookup</code>. The caller can then edit your index.</li>
</ul>

<h3>Follow-ups the interviewer may reach for</h3>
<ul>
  <li><strong>Words inside a longer number.</strong> Return every known word that appears anywhere in the digits: precompute the digit string of each word and run a substring search, or walk a trie of digit strings from every start position.</li>
  <li><strong>Split the whole number into words.</strong> That is LeetCode 139, Word Break, over digit strings, with the index from level 2 as the dictionary.</li>
  <li><strong>Very large word lists.</strong> The index is a key-value map from digit string to words, so it shards by key across machines.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./linkedin-phone-words.tests.json').then((module) => module.default as TestCase[]),
}
