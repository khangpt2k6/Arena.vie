import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './hubspot-frequent-substring.leetcode.json'
import referenceJavaScript from './hubspot-frequent-substring.reference.js?raw'
import referencePython from './hubspot-frequent-substring.reference.py?raw'
import starterJavaScript from './hubspot-frequent-substring.starter.js?raw'
import starterPython from './hubspot-frequent-substring.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Report which substrings of a text occur most often, in LeetCode's format,
in three levels.</p>

<p>Levels 1 and 2 are methods of <code>class Solution</code> in Python, or
functions in JavaScript. Level 3 lets the text grow between questions, so it is
a design problem: a class whose methods the judge calls in sequence.</p>

<p>Throughout, a substring of length <code>k</code> is <code>k</code>
consecutive characters of the text, and occurrences may overlap: in
<code>"aaaa"</code> the substring <code>"aa"</code> occurs 3 times, starting at
positions 0, 1 and 2. The first occurrence of a substring is the one with the
smallest start position.</p>
`

const source = `
<p>HubSpot interviewers asked the first level of this in coding rounds from
2022 to 2024, intern loops included, as a function over a string. It is
written here in LeetCode's format, in three levels.</p>
`

export const hubspotFrequentSubstring: Problem = {
  slug: 'hubspot-frequent-substring',
  title: 'Most Frequent Substring of Length K',
  difficulty: 'Medium',
  budgetMinutes: 35,
  companies: ['hubspot'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Strings', 'Hashing', 'Sliding window', 'Streaming'],
  oopFocus: [
    'Write the tie-break into the data structure instead of into a sort',
    'Keep a count up to date as data arrives instead of rebuilding it',
    'Reach for a class only when there is state to keep between calls',
  ],
  summary:
    'Find the most frequent substring of length k with overlaps and a first-occurrence tie-break, then the top n, then keep answering while the text arrives in chunks.',
  description,
  source,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 10,
      title: 'The most frequent one',
      goal: 'Count overlapping windows and break ties by first occurrence',
      description: 'Return the most frequent substring of length k.',
      statement: `
<p>Given a string <code>text</code> and an integer <code>k</code>, return the
substring of length <code>k</code> that occurs most often in
<code>text</code>.</p>
<ul>
  <li>Every occurrence counts, including ones that overlap.</li>
  <li>When several substrings share the highest count, return the one whose first occurrence starts earliest in the text. The tie-break is about position, not the alphabet.</li>
  <li>Return <code>""</code> when the text is shorter than <code>k</code>.</li>
</ul>
<p>Write <code>mostFrequent(text, k)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>0 &lt;= text.length &lt;= 10<sup>5</sup></code></li>
  <li><code>text</code> holds only the lowercase letters <code>a</code> to <code>z</code>.</li>
  <li><code>1 &lt;= k</code>, and <code>k</code> may be larger than <code>text.length</code>.</li>
</ul>
`,
    },
    {
      level: 2,
      minutes: 10,
      title: 'The top n',
      goal: 'Rank every substring with the same rule',
      description: 'Return up to n substrings of length k, most frequent first.',
      statement: `
<p>Given <code>text</code>, <code>k</code> and an integer <code>n</code>,
return up to <code>n</code> distinct substrings of length <code>k</code>, most
frequent first.</p>
<ul>
  <li>A higher count comes first.</li>
  <li>Substrings with equal counts come in order of their first occurrence, earliest first. This is the level 1 tie-break applied to the whole list.</li>
  <li>Return every distinct substring of length <code>k</code> when there are fewer than <code>n</code>.</li>
  <li>Return an empty list when <code>n</code> is 0 or the text is shorter than <code>k</code>.</li>
  <li>When <code>n</code> is at least 1, the first entry is always <code>mostFrequent(text, k)</code>.</li>
</ul>
<p>Write <code>topFrequent(text, k, n)</code>. The order of the list is judged.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>0 &lt;= text.length &lt;= 10<sup>5</sup></code>, lowercase letters only.</li>
  <li><code>1 &lt;= k</code> and <code>0 &lt;= n</code>.</li>
</ul>
`,
    },
    {
      level: 3,
      minutes: 15,
      title: 'The stream',
      goal: 'Keep answering while the text grows, without reading it again',
      description: 'Let text arrive in chunks and keep every answer current.',
      statement: `
<p>The text now arrives in chunks. Implement the <code>SubstringStream</code>
class, which answers the same two questions over everything read so far
without reading the whole text again for every question:</p>
<ul>
  <li><code>SubstringStream(string text)</code> starts a stream whose text is <code>text</code>, which may be empty.</li>
  <li><code>int add(string chunk)</code> appends <code>chunk</code> to the end of the text and returns the length of the whole text after the append. A substring may start in one chunk and end in a later one, and it counts like any other occurrence.</li>
  <li><code>string leader(int k)</code> returns what <code>mostFrequent</code> returns for the whole text read so far.</li>
  <li><code>List[str] ranking(int k, int n)</code> returns what <code>topFrequent</code> returns for the whole text read so far.</li>
</ul>
<p>Positions for the tie-break are positions in the whole text, so a substring
first seen in an earlier chunk beats one first seen in a later chunk.</p>
<p>Each case is two lines: the operations, then their arguments. The judge
builds the object with the first one and calls the rest in order. The answer
is what each call returned, with <code>null</code> for the constructor.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>Each chunk is non-empty and holds only the letters <code>a</code> to <code>z</code>.</li>
  <li>At most <code>5 * 10<sup>3</sup></code> calls in total, over at most 5 distinct values of <code>k</code>.</li>
  <li><code>add</code> runs in time proportional to the length of its chunk.</li>
  <li>After the first <code>leader(k)</code> for a given <code>k</code>, the next one runs in time proportional to <code>k</code> times the characters appended since. It must not read the earlier text again. <code>ranking</code> may also sort the distinct substrings.</li>
</ul>
<p><strong>Follow-up:</strong> two hidden cases append 1,300 and 1,500 chunks
and ask for the <code>leader</code> twice after every one of them. A solution
that recounts the whole text on each query is correct and still times out
there.</p>
`,
    },
  ],
  hints: [
    'Level 1 is a sliding window: every start position from 0 to len(text) - k gives one substring. Count them in a dict or a Map.',
    "Python dicts and JavaScript Maps keep insertion order. If you insert substrings in the order the windows start, the counts are already in first occurrence order.",
    "Python's max() returns the first of several equal maxima, and both Python's sorted() and JavaScript's Array sort are stable. Either way the tie-break comes for free from first occurrence order.",
    'For the stream, keep one small index per k: its counts, its current leader, and the start position of the next window it has not counted yet.',
    'Counts only ever go up. So when one count rises, the leader can only change to that substring, and one comparison keeps the leader current.',
  ],
  editorial: `
<p>HubSpot interviewers have asked this one for several years, sometimes word for word: "most frequent substring of length k, overlaps count, a tie goes to the one whose first occurrence is earliest, <code>'inengineering'</code> with <code>k = 2</code> gives <code>'in'</code>." It is asked as a function over a string, and that is how levels 1 and 2 are judged. The base question is a warm up. What gets judged is whether the tie-break is right the first time and how the solution bends when the interviewer changes the question.</p>

<h3>Level 1</h3>
<pre><code>def mostFrequent(self, text, k):
    counts = {}
    for start in range(len(text) - k + 1):
        window = text[start:start + k]
        counts[window] = counts.get(window, 0) + 1
    return max(counts, key=counts.get) if counts else ''</code></pre>
<p>The tie-break hides in two facts about Python. A dict keeps keys in insertion order, and windows are inserted in the order they first start, so the dict is in first occurrence order. <code>max</code> returns the first of several equal maxima. Together they give the earliest first occurrence without ever storing a position. In JavaScript a <code>Map</code> keeps the same order, and a loop that only replaces the best on a strictly higher count does what <code>max</code> does. Sorting by the substring itself is the classic wrong answer: it breaks ties alphabetically, and <code>"zzaa"</code> catches it.</p>
<p>The second wrong answer is tracking a leader while counting and replacing it only when a count goes strictly above it. In <code>"cdababcd"</code>, <code>"ab"</code> reaches 2 before <code>"cd"</code> does, but <code>"cd"</code> occurs first. A tie on the way up has to compare first positions, not arrival order.</p>

<h3>Level 2</h3>
<p><code>sorted(counts, key=lambda w: -counts[w])[:n]</code>, or in JavaScript <code>[...counts.keys()].sort((a, b) =&gt; counts.get(b) - counts.get(a)).slice(0, n)</code>. Both sorts are stable, which keeps equal counts in first occurrence order, so the same rule carries over with no extra key. If the interviewer asks for better than a full sort, <code>heapq.nsmallest(n, ...)</code> with a key of <code>(-count, first_position)</code> gives O(d log n) for d distinct substrings.</p>

<h3>Level 3</h3>
<p>Now there is something to keep between calls, which is exactly when a class earns its place, and why LeetCode states it as a design problem. Two observations keep it small:</p>
<ul>
  <li>A new chunk only creates windows that end inside it. Those start at most <code>k - 1</code> characters before the old end, so each <code>k</code> needs one number: where its next uncounted window starts.</li>
  <li>Counts only go up. When a count rises, the leader can only change to that substring, so the leader is kept current with one comparison per window instead of a scan of the counts.</li>
</ul>
<p>That is a small index per <code>k</code>, created the first time that <code>k</code> is asked for, and <code>SubstringStream</code> just finds or makes it and asks it to catch up. Catching up lazily on the query rather than eagerly on <code>add</code> means a <code>k</code> nobody asks about costs nothing.</p>
<p>Storing the text as a list (or array) of characters keeps <code>add</code> proportional to the chunk. Repeated <code>text += chunk</code> on a string can copy the whole text each time.</p>

<h3>Follow-ups interviewers push</h3>
<ul>
  <li><strong>Every k at once.</strong> Answer for all <code>k</code> from 1 to <code>len(text)</code>. Separate counts cost O(n<sup>2</sup>) memory; a suffix automaton or suffix array answers occurrence counts for every length in O(n).</li>
  <li><strong>Memory.</strong> With a huge text and large <code>k</code>, store a rolling hash per window instead of the substring, and talk about collisions (keep the first position so a collision can be checked).</li>
  <li><strong>Words, not characters.</strong> The same window over a list of tokens gives the most frequent phrase of <code>k</code> words, which is the shape the question takes in a product setting.</li>
  <li><strong>A sliding time window.</strong> If old text expires, counts can go down, the leader can no longer be kept with one comparison, and you need a heap with lazy deletion or a count-to-substrings bucket map.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./hubspot-frequent-substring.tests.json').then((module) => module.default as TestCase[]),
}
