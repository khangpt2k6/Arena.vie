import type { Problem, TestCase } from '../types'
import referencePython from './hubspot-frequent-substring.reference.py?raw'
import runnerPython from './hubspot-frequent-substring.runner.py?raw'
import starterPython from './hubspot-frequent-substring.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Build a counter that reports which substrings of a text occur most often.
HubSpot interviewers asked the first level of this in coding rounds from 2022
to 2024, intern loops included. The requirements come in three levels. Each
level adds a method to the same class.</p>

<p>Implement the following class:</p>

<pre><code>class SubstringCounter:
    def __init__(self, text: str = '')</code></pre>

<p>Each level lists the methods it adds.</p>

<h3>Substrings</h3>
<ul>
  <li>A substring of length <code>k</code> is <code>k</code> consecutive characters of the text.</li>
  <li>Occurrences may overlap. In <code>"aaaa"</code> the substring <code>"aa"</code> occurs 3 times, starting at positions 0, 1 and 2.</li>
  <li>The first occurrence of a substring is the occurrence with the smallest start position.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li><code>text</code> holds only the lowercase letters <code>a</code> to <code>z</code>. It may be empty.</li>
  <li><code>k</code> is an <code>int</code> of at least <code>1</code>. It may be larger than the text is long.</li>
  <li>The text is at most 100,000 characters long.</li>
</ul>
`

export const hubspotFrequentSubstring: Problem = {
  slug: 'hubspot-frequent-substring',
  title: 'Most Frequent Substring of Length K',
  difficulty: 'Medium',
  budgetMinutes: 35,
  companies: ['hubspot'],
  category: 'classic',
  group: 'parsing',
  topics: ['Strings', 'Hashing', 'Sliding window', 'Streaming'],
  oopFocus: [
    'Write the tie-break into the data structure instead of into a sort',
    'Keep a count up to date as data arrives instead of rebuilding it',
    'Give each query shape its own small index object',
  ],
  summary:
    'Find the most frequent substring of length k with overlaps and a first-occurrence tie-break, then the top n, then keep answering while the text arrives in chunks.',
  description,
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

<pre><code>class SubstringCounter:
    def most_frequent(self, k: int) -&gt; str</code></pre>

<h3>SubstringCounter(text)</h3>
<p>Create a counter over <code>text</code>. A counter built with no argument holds the empty string.</p>

<h3>SubstringCounter.most_frequent(k)</h3>
<p>Return the substring of length <code>k</code> with the most occurrences.</p>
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
<pre><code>counter = SubstringCounter("inengineering")

counter.most_frequent(2)    # "in"  (3 times, at 0, 5 and 10)
counter.most_frequent(1)    # "n"   (4 times)
counter.most_frequent(3)    # "ine" (twice, every other one once)
counter.most_frequent(13)   # "inengineering"
counter.most_frequent(14)   # ""</code></pre>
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

<pre><code>class SubstringCounter:
    def top(self, k: int, n: int) -&gt; list[str]</code></pre>

<h3>SubstringCounter.top(k, n)</h3>
<p>Return up to <code>n</code> distinct substrings of length <code>k</code>, most frequent first.</p>
<p>Requirements:</p>
<ul>
  <li>A higher count comes first.</li>
  <li>Substrings with equal counts come in order of their first occurrence, earliest first. This is the level 1 tie-break applied to the whole list.</li>
  <li>Return every distinct substring of length <code>k</code> when there are fewer than <code>n</code>.</li>
  <li>Return <code>[]</code> when <code>n</code> is 0 or the text is shorter than <code>k</code>.</li>
  <li>The first entry of <code>top(k, n)</code> is always <code>most_frequent(k)</code> when <code>n</code> is at least 1.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li><code>n</code> is an <code>int</code> of 0 or more.</li>
</ul>

<h3>Important</h3>
<p>The runner prints the list joined with commas, and <code>[]</code> as <code>-</code>.</p>

<h3>Example</h3>
<pre><code>counter = SubstringCounter("inengineering")

counter.top(2, 3)   # ["in", "ne", "ng"]  (3, 2 and 2; "ne" occurs first)
counter.top(1, 2)   # ["n", "i"]          ("i" and "e" both occur 3 times; "i" is first)
counter.top(2, 0)   # []</code></pre>
`,
    },
    {
      level: 3,
      title: 'The stream',
      goal: 'Keep answering while the text grows, without reading it again',
      description: 'Let text arrive in chunks and keep every answer current.',
      statement: `
<h3>Objective</h3>
<p>The text now arrives in chunks. Answer queries over everything read so far,
without reading the whole text again for every query.</p>

<p>This level adds:</p>

<pre><code>class SubstringCounter:
    def add(self, chunk: str) -&gt; int</code></pre>

<h3>SubstringCounter.add(chunk)</h3>
<p>Append <code>chunk</code> to the end of the text. Return the length of the whole text after the append.</p>
<p>Requirements:</p>
<ul>
  <li>The text is the constructor's text followed by every chunk, in the order they were added.</li>
  <li>A substring may start in one chunk and end in a later one. It counts like any other occurrence.</li>
  <li>After an <code>add</code>, <code>most_frequent</code> and <code>top</code> answer for the whole text, with the same rules as before.</li>
  <li>Positions for the tie-break are positions in the whole text, so a substring first seen in an earlier chunk beats one first seen in a later chunk.</li>
</ul>

<h3>Performance</h3>
<ul>
  <li><code>add(chunk)</code> runs in time proportional to <code>len(chunk)</code>.</li>
  <li>The first <code>most_frequent(k)</code> or <code>top(k, n)</code> for a given <code>k</code> may read the whole text.</li>
  <li>After that, a <code>most_frequent(k)</code> runs in time proportional to <code>k</code> times the number of characters added since the previous query for the same <code>k</code>. It must not read the earlier text again.</li>
  <li><code>top(k, n)</code> may also sort the distinct substrings of length <code>k</code>.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li>Each chunk is non-empty and holds only the letters <code>a</code> to <code>z</code>.</li>
  <li>Up to 20,000 chunks and up to 60,000 queries per counter, over at most 5 distinct values of <code>k</code>.</li>
</ul>

<h3>Important</h3>
<p>Two performance cases add 15,000 to 20,000 chunks and ask <code>most_frequent</code> after every one of them. A solution that recounts the whole text on each query is correct and still times out there.</p>

<h3>Example</h3>
<pre><code>counter = SubstringCounter("inengin")

counter.add("eering")       # 13
counter.most_frequent(2)    # "in"  ("ne" at position 6 spans the border and still counts)
counter.top(2, 3)           # ["in", "ne", "ng"]
counter.add("in")           # 15
counter.most_frequent(2)    # "in"  (4 times now)</code></pre>
`,
    },
  ],
  hints: [
    'Level 1 is a sliding window: every start position from 0 to len(text) - k gives one substring. Count them in a dict.',
    'Python dicts keep insertion order. If you add substrings in the order the windows start, the dict is already in first occurrence order.',
    'max() returns the first of several equal maxima, and sorted() is stable. Both give you the tie-break for free on a dict in first occurrence order.',
    'For the stream, keep one small index per k: its counts, its current leader, and the start position of the next window it has not counted yet.',
    'Counts only ever go up. So when one count rises, the leader can only change to that substring, and one comparison keeps the leader current.',
  ],
  editorial: `
<p>HubSpot interviewers have asked this one for several years, sometimes word for word: "most frequent substring of length k, overlaps count, a tie goes to the one whose first occurrence is earliest, <code>'inengineering'</code> with <code>k = 2</code> gives <code>'in'</code>." The base question is a warm up. What gets judged is whether the tie-break is right the first time and how the solution bends when the interviewer changes the question.</p>

<h3>Level 1</h3>
<pre><code>counts = {}
for start in range(len(text) - k + 1):
    window = text[start:start + k]
    counts[window] = counts.get(window, 0) + 1
return max(counts, key=counts.get) if counts else ''</code></pre>
<p>The tie-break hides in two facts about Python. A dict keeps keys in insertion order, and windows are inserted in the order they first start, so the dict is in first occurrence order. <code>max</code> returns the first of several equal maxima. Together they give the earliest first occurrence without ever storing a position. Sorting by the substring itself is the classic wrong answer: it breaks ties alphabetically, and <code>"zzaa"</code> catches it.</p>
<p>The second wrong answer is tracking a leader while counting and replacing it only when a count goes strictly above it. In <code>"cdababcd"</code>, <code>"ab"</code> reaches 2 before <code>"cd"</code> does, but <code>"cd"</code> occurs first. A tie on the way up has to compare first positions, not arrival order.</p>

<h3>Level 2</h3>
<p><code>sorted(counts, key=lambda w: -counts[w])[:n]</code>. Stability keeps equal counts in dict order, which is first occurrence order, so the same rule carries over with no extra key. If the interviewer asks for better than a full sort, <code>heapq.nsmallest(n, ...)</code> with a key of <code>(-count, first_position)</code> gives O(d log n) for d distinct substrings.</p>

<h3>Level 3</h3>
<p>The question is now what to keep between calls. Two observations make it small:</p>
<ul>
  <li>A new chunk only creates windows that end inside it. Those start at most <code>k - 1</code> characters before the old end, so each <code>k</code> needs one number: where its next uncounted window starts.</li>
  <li>Counts only go up. When a count rises, the leader can only change to that substring, so the leader is kept current with one comparison per window instead of a scan of the dict.</li>
</ul>
<p>That is a small class per <code>k</code>, created the first time that <code>k</code> is asked for, and the facade just finds or makes it and asks it to catch up. Catching up lazily on the query rather than eagerly on <code>add</code> means a <code>k</code> nobody asks about costs nothing.</p>
<p>Storing the text as a list of characters keeps <code>add</code> proportional to the chunk. Repeated <code>text += chunk</code> on a string can copy the whole text each time.</p>

<h3>Follow-ups interviewers push</h3>
<ul>
  <li><strong>Every k at once.</strong> Answer for all <code>k</code> from 1 to <code>len(text)</code>. Separate dicts cost O(n<sup>2</sup>) memory; a suffix automaton or suffix array answers occurrence counts for every length in O(n).</li>
  <li><strong>Memory.</strong> With a huge text and large <code>k</code>, store a rolling hash per window instead of the substring, and talk about collisions (keep the first position so a collision can be checked).</li>
  <li><strong>Words, not characters.</strong> The same window over a list of tokens gives the most frequent phrase of <code>k</code> words, which is the shape the question takes in a product setting.</li>
  <li><strong>A sliding time window.</strong> If old text expires, counts can go down, the leader can no longer be kept with one comparison, and you need a heap with lazy deletion or a count-to-substrings bucket map.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./hubspot-frequent-substring.tests.json').then((module) => module.default as TestCase[]),
}
