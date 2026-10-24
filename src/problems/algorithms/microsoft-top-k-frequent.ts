import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './microsoft-top-k-frequent.leetcode.json'
import referenceJavaScript from './microsoft-top-k-frequent.reference.js?raw'
import referencePython from './microsoft-top-k-frequent.reference.py?raw'
import starterJavaScript from './microsoft-top-k-frequent.starter.js?raw'
import starterPython from './microsoft-top-k-frequent.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Find what occurs most often, first in a list you are handed whole, then in
a stream of words that keeps growing while you answer.</p>

<p>Level 1 is a method of <code>class Solution</code> in Python, or a function
in JavaScript. Levels 2 and 3 keep state between calls, so they are a design
problem: a class whose methods the judge calls in sequence.</p>

<p>Every level ranks the same way: more occurrences first, and equal counts
smallest first (the smaller number, or the word that comes first
alphabetically). The order of the answer is part of the answer.</p>
`

const source = `
<p>Two Microsoft SWE intern reports from Redmond. A
<a href="https://www.glassdoor.com/Interview/Microsoft-Interview-E1651-RVW100821107.htm" target="_blank" rel="noreferrer">Glassdoor review</a>
from October 2025 names LeetCode 347, Top K Frequent Elements, in the final
round. A
<a href="https://www.jointaro.com/interviews/companies/microsoft/experiences/swe-intern-redmond-wa-october-25-2024-accepted-offer-positive-d45ce617/" target="_blank" rel="noreferrer">Taro report</a>
from 25 October 2024, an intern who got the offer, lists "most frequent word
in a stream of strings" next to a queue built from two stacks. Each of the
two 45 minute rounds mixed behavioral questions with one coding problem.</p>
<p>Neither report gives the exact interface or the tie-break. LeetCode 347
accepts the answer in any order; this version fixes the order so it can be
judged, and the stream levels are a reconstruction of the second report.
In the real round, ask what to return on a tie and on an empty stream.</p>
<p>Amazon asks it too. An SDE intern candidate in Chennai, interviewed in
July 2024, wrote on
<a href="https://www.glassdoor.com/Interview/Amazon-Interview-E6036-RVW91420154.htm" target="_blank" rel="noreferrer">Glassdoor</a>
that the first DSA question was finding the top K elements of an array,
followed by pow(x, n).</p>
<p>Top K Frequent Elements is on Meta's list too, 23rd on LeetCode's
all-time Meta ranking (in the
<a href="https://github.com/liquidslr/leetcode-company-wise-problems/tree/main/Meta" target="_blank" rel="noreferrer">liquidslr mirror</a>,
updated 21 October 2026). No 2025 or 2026 Meta report I found names
it.</p>
`

export const microsoftTopKFrequent: Problem = {
  slug: 'microsoft-top-k-frequent',
  title: 'Top K Frequent, Then a Stream',
  difficulty: 'Medium',
  budgetMinutes: 40,
  companies: ['microsoft', 'amazon', 'meta'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Hashing', 'Bucket sort', 'Heap', 'Streaming'],
  oopFocus: [
    'Count once, then rank the counts, instead of counting again per value',
    'Put the whole ranking rule in one key: count descending, then value ascending',
    'Keep the answer current as data arrives instead of recomputing it per question',
  ],
  summary:
    'LeetCode 347 with a fixed tie-break, then the most frequent word in a growing stream in O(1) per call, then the top k of that stream.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'Top k of a list',
      goal: 'Count once and rank in linear time',
      description: 'Return the k most frequent numbers, most frequent first.',
      statement: `
<p>Count how often each value shows up in the integer array
<code>nums</code>, and return the <code>k</code> values that show up the
most.</p>
<ul>
  <li>Order the answer by how often each value occurs, most often first.</li>
  <li>Values that occur equally often go smallest value first. That rule also decides which of several tied values make the cut at position <code>k</code>.</li>
  <li>Each value appears in the answer at most once.</li>
</ul>
<p>Write <code>topKFrequent(nums, k)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>nums</code> holds 1 to 5 * 10<sup>4</sup> numbers, each from -10<sup>4</sup> to 10<sup>4</sup>.</li>
  <li><code>k</code> is at least 1 and never more than the count of different values in <code>nums</code>.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case holds 50,000 numbers over 10,000
distinct values, with a 500 ms limit. Counting each distinct value with a
fresh pass over the array runs past it. Sorting the distinct values by count
is fast enough here. Can you get it to O(n) with buckets indexed by count?</p>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'The leader of a stream',
      goal: 'Keep the most frequent word current in O(1) per call',
      description: 'Add words one at a time and report the most frequent so far.',
      statement: `
<p>Words now arrive one at a time. Implement the <code>WordStream</code>
class:</p>
<ul>
  <li><code>WordStream()</code> starts an empty stream.</li>
  <li><code>int add(string word)</code> adds one occurrence of <code>word</code> and returns how many times it has been added so far, this one included.</li>
  <li><code>string leader()</code> returns the word added most often so far. On a tie it returns the word that comes first alphabetically. It returns <code>""</code> if nothing has been added yet.</li>
</ul>
<p>Each case is two lines: the operations, then their arguments. The judge
builds the object with the first one and calls the rest in order. The answer
is what each call returned, with <code>null</code> for the constructor.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>Words are 1 to 10 lowercase letters <code>a</code> to <code>z</code>.</li>
  <li>At most <code>2 * 10<sup>4</sup></code> calls per case.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case adds 10,000 words over 2,500
distinct ones and calls <code>leader()</code> after every add, with a 500 ms
limit. Scanning every count on each <code>leader()</code> gives the right answer
and runs past it. Both <code>add</code> and <code>leader</code> can be O(1).</p>
`,
    },
    {
      level: 3,
      minutes: 10,
      title: 'Top k of the stream',
      goal: 'Rank the whole stream on demand with a bounded heap',
      description: 'Return the k most frequent words added so far.',
      statement: `
<p>Add one method to <code>WordStream</code>:</p>
<ul>
  <li><code>List[str] topK(int k)</code> returns the <code>k</code> words added most often so far, ranked like <code>leader()</code>: most often first, ties alphabetically. If fewer than <code>k</code> distinct words have been added, it returns all of them, ranked. It returns <code>[]</code> on an empty stream.</li>
</ul>
<p><code>topK(1)</code> is always <code>[leader()]</code> once a word has been
added.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The level 2 constraints hold.</li>
  <li><code>1 &lt;= k &lt;= 100</code></li>
</ul>
<p><strong>Follow-up:</strong> the interviewer says <code>topK</code> is
called far more often than <code>add</code>. What would you keep up to date
on every add so that <code>topK</code> costs O(k)?</p>
`,
    },
  ],
  hints: [
    'Count with a dict, a Counter, or a Map in one pass. Everything after that works on the distinct values, not on the whole array.',
    'Sorting the distinct values by the key (-count, value) gives the exact order asked for. That is O(d log d) for d distinct values, already fast enough.',
    'For O(n): no count can exceed len(nums), so make buckets[c] the list of values seen exactly c times. Walk c from high to low, sort each small bucket, and stop at k values.',
    'In the stream, counts only ever go up, and only by one per add. So after add(word), the leader is either the old leader or word. One comparison keeps it current.',
    'For topK, heapq.nsmallest(k, counts, key=lambda w: (-counts[w], w)) is O(d log k). In JavaScript, sorting the distinct words with the same rule is fine at these sizes.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>What order should the answer be in?</strong> LeetCode 347 takes any order. Here it is count descending, then value ascending, so the judge can compare. Ask, because "any order" lets you skip the tie-break.</li>
  <li><strong>What if several values tie at position k?</strong> The smaller ones make the cut. Without a rule the answer is not unique.</li>
  <li><strong>Can <code>k</code> exceed the number of distinct values?</strong> Not at level 1. At level 3 it can, and the answer is just shorter.</li>
  <li><strong>What does <code>leader()</code> return on an empty stream?</strong> <code>""</code>. Words are never empty, so the empty string cannot be confused with a real word.</li>
  <li><strong>How big is the stream, and which call is hot?</strong> That decides whether you pay on <code>add</code> or on the query. Here both are frequent, so <code>add</code> and <code>leader</code> must be O(1).</li>
</ul>

<h3>Level 1: count, then bucket</h3>
<pre><code>from collections import Counter

class Solution:
    def topKFrequent(self, nums, k):
        counts = Counter(nums)
        buckets = [[] for _ in range(len(nums) + 1)]
        for value, count in counts.items():
            buckets[count].append(value)
        result = []
        for count in range(len(nums), 0, -1):
            for value in sorted(buckets[count]):
                result.append(value)
                if len(result) == k:
                    return result
        return result</code></pre>
<ul>
  <li>Counting is O(n). A count is between 1 and n, so a list of n + 1 buckets indexed by count replaces the comparison sort.</li>
  <li>Walking the buckets from the top visits values in exactly the order asked for once each bucket is sorted. The buckets hold d values in total, so the sorts cost at most O(d log d) and usually far less.</li>
  <li>Say the simpler options out loud first: sort the distinct values by <code>(-count, value)</code> in O(d log d), or keep a min-heap of size k in O(d log k). Then offer the bucket version as the O(n) one. Interviewers want to hear the trade-off, not just the fastest answer.</li>
</ul>

<h3>Level 2: the leader can only be the word just added</h3>
<pre><code>class WordStream:
    def __init__(self):
        self.counts = {}
        self.best = ""

    def add(self, word):
        self.counts[word] = self.counts.get(word, 0) + 1
        if self._ahead(word, self.best):
            self.best = word
        return self.counts[word]

    def _ahead(self, a, b):
        if b == "":
            return True
        ca, cb = self.counts[a], self.counts[b]
        return ca &gt; cb or (ca == cb and a &lt; b)

    def leader(self):
        return self.best</code></pre>
<p>An add raises one count by one and leaves every other count alone. Any
word that was behind the leader before is still behind it, so the only
candidate for a new leader is the word just added. One comparison, O(1), and
<code>leader()</code> just returns a field.</p>
<p>The tie rule matters here: when the added word catches up to the leader,
it takes over only if it is alphabetically smaller.</p>

<h3>Level 3: a heap of size k</h3>
<pre><code>from heapq import nsmallest

def topK(self, k):
    counts = self.counts
    return nsmallest(k, counts, key=lambda w: (-counts[w], w))</code></pre>
<p><code>nsmallest</code> keeps a heap of k items while it scans the d
distinct words, O(d log k). JavaScript has no heap in the standard library,
so sorting the distinct words with the same comparator is the honest answer
in an interview, O(d log d). Writing a binary heap from scratch is worth
offering, not worth spending ten minutes on unless asked.</p>

<h3>Complexity</h3>
<p><code>topKFrequent</code> is O(n) for the count and the buckets, plus the
small bucket sorts. <code>add</code> and <code>leader</code> are O(1).
<code>topK</code> is O(d log k) with a heap. Memory is O(d) throughout.</p>

<h3>Common traps</h3>
<ul>
  <li>Counting each value with <code>nums.count(value)</code> in a loop over the distinct values. That is O(n * d), and the hidden case with 10,000 distinct values times out.</li>
  <li>Recomputing <code>max</code> over all counts on every <code>leader()</code>. It is correct and O(d) per call.</li>
  <li>Forgetting the tie-break when a word catches up to the leader, so the leader stays the larger word.</li>
  <li>Comparing with <code>&gt;=</code> instead of the full rule, so the most recent word wins every tie.</li>
  <li>Returning <code>None</code> or <code>undefined</code> from <code>leader()</code> on an empty stream instead of <code>""</code>.</li>
  <li>At level 3, slicing to k before sorting, or forgetting that k can exceed the number of distinct words.</li>
</ul>

<h3>Follow-ups</h3>
<ul>
  <li><strong>O(k) topK.</strong> Keep buckets from count to the set of words with that count, plus the highest count. An add moves one word up one bucket in O(1). For topK, walk the buckets from the top. To keep ties alphabetical, each bucket needs an ordered set (a sorted container or a balanced tree), which costs O(log d) per add.</li>
  <li><strong>Only the last W words count.</strong> Counts can now go down when a word slides out of the window, so the leader trick breaks: the leader can drop and anyone can take over. Keep a queue of the window and an ordered structure keyed by (-count, word), updated on both ends.</li>
  <li><strong>The stream does not fit in memory.</strong> Exact top k then needs a count per distinct word. Approximate answers fit in fixed memory: Count-Min Sketch for counts plus a small heap of candidates, or the Misra-Gries / Space-Saving algorithms, which keep k counters and guarantee every word above n / k is among them.</li>
  <li><strong>Many machines.</strong> Count per shard, then merge. Merging local top k lists is wrong: a word can be 11th everywhere and 1st overall. Either send full counts for the candidates back, or partition by word so each word is counted on one machine (hash the word to a shard).</li>
  <li><strong>Thread safety.</strong> <code>add</code> reads and writes the count and the leader together, so it needs one lock around both, or an atomic counter per word plus a lock only when the leader changes.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./microsoft-top-k-frequent.tests.json').then((module) => module.default as TestCase[]),
}
