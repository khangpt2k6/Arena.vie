import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './linkedin-word-distance.leetcode.json'
import referenceJavaScript from './linkedin-word-distance.reference.js?raw'
import referencePython from './linkedin-word-distance.reference.py?raw'
import starterJavaScript from './linkedin-word-distance.starter.js?raw'
import starterPython from './linkedin-word-distance.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Given a list of words, find how close two words come to each other: the
smallest difference between an index of one and an index of the other.
Level 1 answers one pair (LeetCode 243). Level 2 answers many pairs against
the same list (LeetCode 244). Level 3 lets both words be the same word
(LeetCode 245).</p>
<p>Level 1 is a method of <code>class Solution</code> in Python, or a
function in JavaScript. Levels 2 and 3 are a design class that the judge builds once and then queries. A
level 2 or 3 case is two lines: the operations, then their arguments.</p>
`

const source = `
<p>An
<a href="https://leetcode.com/discuss/post/7689684/sswe-phone-screen-by-sunshine-iq7i/" target="_blank" rel="noreferrer">LinkedIn senior phone screen</a>
(24 March 2026) spent about 20 minutes on the resume and 40 on two
problems, Valid Number and Shortest Word Distance II, and both had to be coded
in their optimal form. The
<a href="https://www.1point3acres.com/interview/company/linkedin" target="_blank" rel="noreferrer">1point3acres LinkedIn bank</a>
lists Shortest Word Distance II with 3 SWE phone screen sources from 27
August to 13 October 2026, and LeetCode 244 is on LinkedIn's 3 month tagged
list in the
<a href="https://github.com/liquidslr/leetcode-company-wise-problems/tree/main/LinkedIn" target="_blank" rel="noreferrer">liquidslr company-wise lists</a>.</p>
<p>The reports are full time phone screens, not intern rounds. Levels 1 and
3 are the other two problems of the same LeetCode family (243 and 245), the
natural lead-in and follow-up. Level 3 returning -1 for a word that appears
only once is this version's choice; LeetCode 245 promises it never happens.</p>
`

export const linkedinWordDistance: Problem = {
  slug: 'linkedin-word-distance',
  title: 'Shortest Word Distance',
  difficulty: 'Medium',
  budgetMinutes: 30,
  companies: ['linkedin'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Arrays', 'Hash map', 'Two pointers', 'Design'],
  oopFocus: [
    'Keep only the last position of each word when one pass is enough',
    'Index every word once when the same list answers many queries',
    'Merge two sorted position lists by always moving the smaller one',
  ],
  summary:
    'The smallest index gap between two words in one pass (LeetCode 243), then many pairs against one list with position lists merged per query (244), then pairs of the same word (245).',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 10,
      title: 'One pair',
      goal: 'One pass, remembering the last index of each word',
      description: 'LeetCode 243: the closest an occurrence of one word gets to the other.',
      statement: `
<p><code>wordsDict</code> is a list of words, and <code>word1</code> and
<code>word2</code> are two different words that each occur in it at least
once. Choose one position holding <code>word1</code> and one holding
<code>word2</code> as close together as you can, and return how many places
apart they are.</p>
<ul>
  <li>Either word can come first in the list.</li>
  <li>Words are compared exactly, case included.</li>
</ul>
<p>Write <code>shortestDistance(wordsDict, word1, word2)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>2 &lt;= wordsDict.length &lt;= 10<sup>5</sup></code></li>
  <li>Each word has 1 to 10 English letters.</li>
  <li><code>word1 != word2</code>, and both are in <code>wordsDict</code>.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case has 14,000 words in which each
of the two appears about 3,500 times, with a 300 ms limit. Comparing every
position of one with every position of the other is about 10<sup>7</sup>
pairs. Can you do it in one pass and O(1) extra space?</p>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'Many pairs',
      goal: 'Index once, then merge two sorted lists per query',
      description: 'LeetCode 244: the same list, queried again and again.',
      statement: `
<p>The list stays the same while pairs of words keep arriving. Write a class
<code>WordDistance</code>:</p>
<ul>
  <li><code>WordDistance(String[] wordsDict)</code> receives the list once.</li>
  <li><code>int shortest(String word1, String word2)</code> answers one pair with the level 1 rule.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= wordsDict.length &lt;= 3 * 10<sup>4</sup></code>, words as at level 1.</li>
  <li>At most 3 * 10<sup>4</sup> calls to <code>shortest</code>. In each, <code>word1 != word2</code> and both are in <code>wordsDict</code>.</li>
</ul>
<p><strong>Follow-up:</strong> running level 1 for every query reads the whole
list each time. A hidden case has 7,000 words over a vocabulary of 400 and
1,800 queries, with a 300 ms limit. What can the constructor store so a
query costs only the number of times its two words appear?</p>
`,
    },
    {
      level: 3,
      minutes: 5,
      title: 'The same word',
      goal: 'Consecutive positions of one word',
      description: 'LeetCode 245: word1 and word2 may be equal.',
      statement: `
<p><code>shortest(word1, word2)</code> must now also handle
<code>word1 == word2</code>. Then it returns the smallest distance between
two <em>different</em> positions of that word, or <code>-1</code> if the word
appears only once.</p>
<p>Pairs of different words work as before.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The level 2 constraints hold, except that <code>word1</code> may equal <code>word2</code>.</li>
</ul>
<p><strong>Follow-up:</strong> run the level 2 merge on one word's position
list against itself and every position pairs with itself, so it returns 0.
Where does the answer for a single word come from?</p>
`,
    },
  ],
  hints: [
    'Level 1: walk the list once, keeping the index where you last saw word1 and the index where you last saw word2.',
    'Each time you see one of the two words, the best partner for it so far is the last sighting of the other one. Update the answer then.',
    'Level 2: in the constructor, map each word to the list of its positions. Reading left to right gives each list already sorted.',
    'For a query, walk both position lists with two pointers. Compare the two current positions, record the gap, then advance the pointer at the smaller one.',
    'Advancing the smaller one is safe: every later position in the other list is even further from it.',
    'Level 3: for a single word, the closest two positions are neighbours in its sorted position list.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Are both words always there?</strong> Here yes. If not, say what you return.</li>
  <li><strong>Can they be the same word?</strong> Not at levels 1 and 2. That is level 3.</li>
  <li><strong>How many queries?</strong> One query means one pass. Many queries on the same list is the cue to precompute. This is the question the interviewer wants you to ask.</li>
  <li><strong>Case sensitive?</strong> Yes here.</li>
</ul>

<h3>Level 1: last seen positions</h3>
<pre><code>def shortestDistance(self, wordsDict, word1, word2):
    last1 = last2 = -1
    best = len(wordsDict)
    for i, w in enumerate(wordsDict):
        if w == word1:
            last1 = i
        elif w == word2:
            last2 = i
        else:
            continue
        if last1 &gt;= 0 and last2 &gt;= 0:
            best = min(best, abs(last1 - last2))
    return best</code></pre>
<p>When you meet word2 at index j, the closest word1 to its left is the last
one you saw. The closest one to its right is handled later, when you meet it
and look back at this word2. So every candidate pair is checked. O(n) time,
O(1) space.</p>

<h3>Level 2: position lists and a merge</h3>
<pre><code>class WordDistance:
    def __init__(self, wordsDict):
        self.pos = {}
        for i, w in enumerate(wordsDict):
            self.pos.setdefault(w, []).append(i)

    def shortest(self, word1, word2):
        a, b = self.pos[word1], self.pos[word2]
        i = j = 0
        best = float('inf')
        while i &lt; len(a) and j &lt; len(b):
            best = min(best, abs(a[i] - b[j]))
            if a[i] &lt; b[j]:
                i += 1
            else:
                j += 1
        return best</code></pre>
<p>The constructor is O(n). A query is O(p + q) for p and q occurrences of
the two words, which is the merge step of merge sort. If one word is rare and
the other very common, a binary search of each rare position in the common
list is O(p log q), better when p is much smaller than q. Mention it; you do
not need to code it.</p>
<p>If the same pair is asked many times, cache the answer by pair. The list
never changes, so the cache never goes stale.</p>

<h3>Level 3: the same word</h3>
<pre><code>if word1 == word2:
    spots = self.pos[word1]
    if len(spots) &lt; 2:
        return -1
    return min(b - a for a, b in zip(spots, spots[1:]))</code></pre>
<p>Run through the merge with the same list twice and every position is 0
away from itself. The fix is to compare neighbours in the one sorted list. At
level 1, LeetCode 245 does it in one pass instead: when the word repeats,
compare the current index with the previous occurrence.</p>

<h3>Complexity</h3>
<ul>
  <li>Level 1: O(n) time, O(1) extra space.</li>
  <li>Level 2: O(n) to build, O(p + q) per query, O(n) space.</li>
  <li>Level 3: O(p) for a word that appears p times.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Initialising the answer to something too small, like the length of the shorter position list. Use the list length or infinity.</li>
  <li>Level 1: updating the answer only when you see word1, which misses the pairs where word2 comes after word1.</li>
  <li>Level 2: scanning the whole list per query, which works and is exactly what the follow-up rules out.</li>
  <li>Level 3: merging a list with itself and returning 0.</li>
</ul>

<h3>Follow-ups the interviewer may reach for</h3>
<ul>
  <li><strong>The list grows.</strong> New words append to the end, so their positions append to the end of their lists, still sorted. Nothing else changes.</li>
  <li><strong>Distance in characters, not in words.</strong> Store character offsets instead of indices. The merge is the same.</li>
  <li><strong>The closest of k words at once.</strong> That is the smallest window containing all k, LeetCode 632 with a heap over the k position lists.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./linkedin-word-distance.tests.json').then((module) => module.default as TestCase[]),
}
