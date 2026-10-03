import type { Problem, TestCase } from '../types'
import referenceJavaScript from './hubspot-frequent-substring.reference.js?raw'
import referencePython from './hubspot-frequent-substring.reference.py?raw'
import runnerJavaScript from './hubspot-frequent-substring.runner.js?raw'
import runnerPython from './hubspot-frequent-substring.runner.py?raw'
import starterJavaScript from './hubspot-frequent-substring.starter.js?raw'
import starterPython from './hubspot-frequent-substring.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Report which substrings of a text occur most often. HubSpot interviewers
asked the first level of this in coding rounds from 2022 to 2024, intern loops
included, as a plain function over a string. The requirements come in three
levels.</p>

<p>Levels 1 and 2 are plain functions that take the text as an argument. Level 3
lets the text grow between questions, so it is the one level that asks for a
small class to remember what it has read. Each level lists what it needs, in
Python and in JavaScript. Write whichever language you picked in the editor.</p>

<h3>Substrings</h3>
<ul>
  <li>A substring of length <code>k</code> is <code>k</code> consecutive characters of the text.</li>
  <li>Occurrences may overlap. In <code>"aaaa"</code> the substring <code>"aa"</code> occurs 3 times, starting at positions 0, 1 and 2.</li>
  <li>The first occurrence of a substring is the occurrence with the smallest start position.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li><code>text</code> holds only the lowercase letters <code>a</code> to <code>z</code>. It may be empty.</li>
  <li><code>k</code> is an integer of at least <code>1</code>. It may be larger than the text is long.</li>
  <li>The text is at most 100,000 characters long.</li>
</ul>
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
  functional: true,
  levels: [
    {
      level: 1,
      title: 'The most frequent one',
      goal: 'Count overlapping windows and break ties by first occurrence',
      description: 'Return the most frequent substring of length k.',
      statement: `
<h3>Objective</h3>
<p>Return the substring of length <code>k</code> that occurs most often in the text.</p>

<p>This level adds:</p>

<pre><code># Python
def most_frequent(text: str, k: int) -&gt; str

// JavaScript
function mostFrequent(text, k)   // returns a string</code></pre>

<h3>most_frequent(text, k)</h3>
<p>Return the substring of length <code>k</code> with the most occurrences in <code>text</code>.</p>
<p>Requirements:</p>
<ul>
  <li>Every occurrence counts, including ones that overlap.</li>
  <li>When several substrings share the highest count, return the one whose first occurrence starts earliest in the text.</li>
  <li>Return <code>""</code> when the text is shorter than <code>k</code>.</li>
</ul>

<h3>Important</h3>
<p>The tests check every return value. The runner prints <code>""</code> as <code>-</code>.</p>
<p>The tie-break is about position, not about the alphabet. In <code>"zzaa"</code> both letters occur twice and the answer for <code>k = 1</code> is <code>"z"</code>.</p>

<h3>Example</h3>
<pre><code>most_frequent("inengineering", 2)    # "in"  (3 times, at 0, 5 and 10)
most_frequent("inengineering", 1)    # "n"   (4 times)
most_frequent("inengineering", 3)    # "ine" (twice, every other one once)
most_frequent("inengineering", 13)   # "inengineering"
most_frequent("inengineering", 14)   # ""</code></pre>
`,
    },
    {
      level: 2,
      title: 'The top n',
      goal: 'Rank every substring with the same rule',
      description: 'Return up to n substrings of length k, most frequent first.',
      statement: `
<h3>Objective</h3>
<p>Return the most frequent substrings of length <code>k</code> as a ranked list.</p>

<p>This level adds:</p>

<pre><code># Python
def top_frequent(text: str, k: int, n: int) -&gt; list[str]

// JavaScript
function topFrequent(text, k, n)   // returns an array of strings</code></pre>

<h3>top_frequent(text, k, n)</h3>
<p>Return up to <code>n</code> distinct substrings of length <code>k</code>, most frequent first.</p>
<p>Requirements:</p>
<ul>
  <li>A higher count comes first.</li>
  <li>Substrings with equal counts come in order of their first occurrence, earliest first. This is the level 1 tie-break applied to the whole list.</li>
  <li>Return every distinct substring of length <code>k</code> when there are fewer than <code>n</code>.</li>
  <li>Return an empty list when <code>n</code> is 0 or the text is shorter than <code>k</code>.</li>
  <li>The first entry of <code>top_frequent(text, k, n)</code> is always <code>most_frequent(text, k)</code> when <code>n</code> is at least 1.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li><code>n</code> is an integer of 0 or more.</li>
</ul>

<h3>Important</h3>
<p>The runner prints the list joined with commas, and an empty list as <code>-</code>.</p>

<h3>Example</h3>
<pre><code>top_frequent("inengineering", 2, 3)   # ["in", "ne", "ng"]  (3, 2 and 2; "ne" occurs first)
top_frequent("inengineering", 1, 2)   # ["n", "i"]          ("i" and "e" both occur 3 times; "i" is first)
top_frequent("inengineering", 2, 0)   # []</code></pre>
`,
    },
    {
      level: 3,
      title: 'The stream',
      goal: 'Keep answering while the text grows, without reading it again',
      description: 'Let text arrive in chunks and keep every answer current.',
      statement: `
<h3>Objective</h3>
<p>The text now arrives in chunks. Answer the same two questions over
everything read so far, without reading the whole text again for every
question.</p>
<p>This is the one level with state to keep between calls, so it asks for a
small class. Its two query methods are the level 1 and level 2 functions,
asked of the stream instead of a fixed text.</p>

<p>This level adds:</p>

<pre><code># Python
class SubstringStream:
    def __init__(self, text: str = '')
    def add(self, chunk: str) -&gt; int
    def leader(self, k: int) -&gt; str
    def ranking(self, k: int, n: int) -&gt; list[str]

// JavaScript
class SubstringStream {
  constructor(text = '')
  add(chunk)        // returns a number
  leader(k)         // returns a string
  ranking(k, n)     // returns an array of strings
}</code></pre>

<h3>SubstringStream(text)</h3>
<p>Start a stream whose text is <code>text</code>. A stream built with no argument holds the empty string.</p>

<h3>add(chunk)</h3>
<p>Append <code>chunk</code> to the end of the text. Return the length of the whole text after the append.</p>
<ul>
  <li>The text is the constructor's text followed by every chunk, in the order they were added.</li>
  <li>A substring may start in one chunk and end in a later one. It counts like any other occurrence.</li>
</ul>

<h3>leader(k) and ranking(k, n)</h3>
<p><code>leader(k)</code> answers exactly what <code>most_frequent</code> answers,
and <code>ranking(k, n)</code> exactly what <code>top_frequent</code> answers,
for the whole text read so far. The rules are the same as before.</p>
<ul>
  <li>Positions for the tie-break are positions in the whole text, so a substring first seen in an earlier chunk beats one first seen in a later chunk.</li>
</ul>

<h3>Performance</h3>
<ul>
  <li><code>add(chunk)</code> runs in time proportional to the length of the chunk.</li>
  <li>The first <code>leader(k)</code> or <code>ranking(k, n)</code> for a given <code>k</code> may read the whole text.</li>
  <li>After that, a <code>leader(k)</code> runs in time proportional to <code>k</code> times the number of characters added since the previous query for the same <code>k</code>. It must not read the earlier text again.</li>
  <li><code>ranking(k, n)</code> may also sort the distinct substrings of length <code>k</code>.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li>Each chunk is non-empty and holds only the letters <code>a</code> to <code>z</code>.</li>
  <li>Up to 20,000 chunks and up to 60,000 queries per stream, over at most 5 distinct values of <code>k</code>.</li>
</ul>

<h3>Important</h3>
<p>The judge asks the level 1 and 2 functions about a text until the case
appends a chunk. From then on it builds one <code>SubstringStream</code> over
that text and asks the stream.</p>
<p>Two performance cases append 15,000 to 20,000 chunks and ask for the
<code>leader</code> after every one of them. A solution that recounts the whole
text on each query is correct and still times out there.</p>

<h3>Example</h3>
<pre><code>stream = SubstringStream("inengin")

stream.add("eering")      # 13
stream.leader(2)          # "in"  ("ne" at position 6 spans the border and still counts)
stream.ranking(2, 3)      # ["in", "ne", "ng"]
stream.add("in")          # 15
stream.leader(2)          # "in"  (4 times now)</code></pre>
`,
    },
  ],
  hints: [
    'Level 1 is a sliding window: every start position from 0 to len(text) - k gives one substring. Count them in a dict or a Map.',
    "Python dicts and JavaScript Maps keep insertion order. If you add substrings in the order the windows start, the counts are already in first occurrence order.",
    "Python's max() returns the first of several equal maxima, and both Python's sorted() and JavaScript's Array sort are stable. Either way the tie-break comes for free from first occurrence order.",
    'For the stream, keep one small index per k: its counts, its current leader, and the start position of the next window it has not counted yet.',
    'Counts only ever go up. So when one count rises, the leader can only change to that substring, and one comparison keeps the leader current.',
  ],
  editorial: `
<p>HubSpot interviewers have asked this one for several years, sometimes word for word: "most frequent substring of length k, overlaps count, a tie goes to the one whose first occurrence is earliest, <code>'inengineering'</code> with <code>k = 2</code> gives <code>'in'</code>." It is asked as a function over a string, and that is how levels 1 and 2 are judged. The base question is a warm up. What gets judged is whether the tie-break is right the first time and how the solution bends when the interviewer changes the question.</p>

<h3>Level 1</h3>
<pre><code>def most_frequent(text, k):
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
<p>Now there is something to keep between calls, which is exactly when a class earns its place. Two observations keep it small:</p>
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
  runner: { python: runnerPython, javascript: runnerJavaScript },
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./hubspot-frequent-substring.tests.json').then((module) => module.default as TestCase[]),
}
