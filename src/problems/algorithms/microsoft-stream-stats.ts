import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './microsoft-stream-stats.leetcode.json'
import referenceJavaScript from './microsoft-stream-stats.reference.js?raw'
import referencePython from './microsoft-stream-stats.reference.py?raw'
import starterJavaScript from './microsoft-stream-stats.starter.js?raw'
import starterPython from './microsoft-stream-stats.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Integers arrive one at a time and never stop. Build
<code>StreamStats</code>, which takes them in and answers questions about
everything seen so far: the mean, the mode, and then the middle value. The
stream is too long to sort on every question. Each level adds to the same
class.</p>

<p>Each case is two lines: the operations, then their arguments. The judge
builds the object with the first one and calls the rest in order. The answer
is what each call returned, with <code>null</code> for the constructor and for
a method that returns nothing. Decimal answers are compared to 5 places.</p>
`

const source = `
<p>A Microsoft SWE intern candidate in Redmond, interviewed in September 2025,
reported being asked for the mean, the mode and the middle value of an
infinite stream of numbers, with a HashMap question in the second round
(<a href="https://www.glassdoor.com/Interview/Microsoft-Interview-E1651-RVW102265374.htm" target="_blank" rel="noreferrer">Glassdoor</a>).
The report gives the question in one line, so the method names, the tie rule
for the mode and the third level are this version's choices. The middle value
part is LeetCode 295, Find Median from Data Stream.</p>
<p>Removing a value, the third level, is the usual follow-up to LeetCode 295
and the core of LeetCode 480, Sliding Window Median. It is marked as a
stretch: a 45 minute Microsoft round with behavioral questions up front
rarely gets that far, but talking it through is a strong finish. Ask in the
real round what the mode should be on a tie, and what to return before any
number has arrived.</p>
<p>Intuit asks level 2 too. Two LeetCode posts on a 2026 Intuit SWE
intern OA at an Indian campus
(<a href="https://leetcode.com/discuss/post/8428105/intuit-oa-questions-on-campus-by-ishowco-m7cr/" target="_blank" rel="noreferrer">July</a>,
<a href="https://leetcode.com/discuss/post/8502025/intuit-swe-intern-2026-oncampus-intervie-keaj/" target="_blank" rel="noreferrer">September</a>)
list Find Median from Data Stream, LeetCode 295, among its four
questions.</p>
<p>For Adobe, Find Median from Data Stream (LeetCode 295) sits near the top
of the 3 month and 6 month Adobe lists in the
<a href="https://github.com/liquidslr/leetcode-company-wise-problems/tree/main/Adobe" target="_blank" rel="noreferrer">liquidslr scrape of LeetCode's company tags</a>,
updated 20 October 2026. Those lists cover every level, so it is not an
intern specific report.</p>
<p>Notion asked a sliding window version of level 2 in a full time phone
screen from October to December 2025, next to an undo stack, according to the summary of a
<a href="https://www.1point3acres.com/interview/thread/1150323" target="_blank" rel="noreferrer">1point3acres thread</a>
(the post is behind a login). The two heaps of level 2 are the core of
it.</p>
`

export const microsoftStreamStats: Problem = {
  slug: 'microsoft-stream-stats',
  title: 'Stream Statistics',
  difficulty: 'Medium',
  budgetMinutes: 35,
  companies: ['microsoft', 'intuit', 'adobe', 'notion'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Design', 'Heap', 'Hash map', 'Data stream'],
  oopFocus: [
    'Keep running totals so a query never walks the whole stream',
    'Split the stream into two heaps that meet in the middle',
    'Remove lazily: mark a value dead and drop it when it reaches the top',
  ],
  summary:
    'Mean, mode and median of a stream of integers, each answered without sorting the stream, then removals that keep all three right.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'Mean and mode',
      goal: 'Running totals and a count per value',
      description: 'Add numbers and report their mean and their most frequent value.',
      statement: `
<p>Implement the <code>StreamStats</code> class:</p>
<ul>
  <li><code>StreamStats()</code> starts with no numbers.</li>
  <li><code>void add(int num)</code> adds <code>num</code> to the stream.</li>
  <li><code>double mean()</code> returns the mean of every number added so far.</li>
  <li><code>int mode()</code> returns the number added the most times. On a tie, it returns the smallest of the tied numbers.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>-10<sup>5</sup> &lt;= num &lt;= 10<sup>5</sup></code></li>
  <li><code>mean</code> and <code>mode</code> are only called when at least one number has been added.</li>
  <li>At most <code>2 * 10<sup>4</sup></code> calls per case.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case adds 6,000 different numbers
and asks for the mode after every one, with a 500 ms limit. Counting the
stream again, or scanning every count, on each <code>mode</code> call gives
the right answers and runs past the limit. Can you make <code>mean</code>
and <code>mode</code> O(1) each?</p>
`,
    },
    {
      level: 2,
      minutes: 20,
      title: 'Median',
      goal: 'Two heaps that meet in the middle',
      description: 'Report the median of everything added so far.',
      statement: `
<p>Add one method:</p>
<ul>
  <li><code>double median()</code> returns the median of every number added so far. With an odd count it is the middle number once they are sorted. With an even count it is the mean of the two middle numbers.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The level 1 constraints hold, and <code>median</code> is only called when at least one number has been added.</li>
  <li>A case can now have up to <code>2.5 * 10<sup>4</sup></code> calls.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case adds 12,000 random numbers and
asks for the median after every one, with a 500 ms limit. Sorting the stream
on every <code>median</code> call runs past it. Can you make
<code>add</code> O(log n) and <code>median</code> O(1)?</p>
`,
    },
    {
      level: 3,
      minutes: 15,
      stretch: true,
      title: 'Remove',
      goal: 'Lazy deletion from a heap',
      description: 'Take one copy of a number back out and keep all three answers right.',
      statement: `
<p>A number can now be taken back out of the stream. Add one method:</p>
<ul>
  <li><code>boolean remove(int num)</code> removes one copy of <code>num</code>. It returns <code>true</code> if there was a copy to remove, and <code>false</code> if <code>num</code> is not in the stream, in which case nothing changes.</li>
</ul>
<p>After a remove, <code>mean</code>, <code>mode</code> and
<code>median</code> answer for the numbers still in the stream, as if the
removed copy had never been added. The stream can become empty, and the
queries are still only called when it is not.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The level 2 constraints hold.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case adds 6,000 numbers, then
removes 5,000 of them one at a time, asking for the median and the mode after
each remove, with a 500 ms limit. Removing from a heap by searching for the
value is O(n). Can you keep every call at O(log n), amortized?</p>
`,
    },
  ],
  hints: [
    'Keep a running count and a running sum. The mean is then one division, however long the stream is.',
    'For the mode, keep a count per value. Counts only go up at level 1, so after each add compare the new count with the best one so far: a higher count wins, and an equal count wins only with a smaller value.',
    'For the median, keep the smaller half of the numbers in a max heap and the larger half in a min heap. Put a new number in the half it belongs to, then move one top across if the sizes differ by more than one.',
    'Let the lower half hold the extra number when the count is odd. The median is then its top, or the mean of both tops.',
    'Level 3 breaks the mode trick, because a count can now go down. Push a (count, value) pair on every change instead, and at query time pop pairs whose count no longer matches the map.',
    'For the median, a heap cannot remove from the middle cheaply. Record the value as dead and fix the size counter now. Pop dead values only when they reach the top. Compare the value with the lower half\'s top to know which half it lives in.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>What range are the numbers in?</strong> Integers from -10<sup>5</sup> to 10<sup>5</sup>. Ask, because a small range opens a counting approach (see the follow-ups).</li>
  <li><strong>What is the mode on a tie?</strong> The smallest of the tied values here. Some interviewers want any of them, some want the one that reached the count first.</li>
  <li><strong>What does a query return before anything arrives?</strong> It is never called then. In real code you would raise an error or return null rather than divide by zero.</li>
  <li><strong>Even count median?</strong> The mean of the two middle values, so the answer can end in .5.</li>
  <li><strong>How long is the stream?</strong> "Infinite" is the point: anything that keeps all the numbers sorted, or walks them per query, gets slower forever.</li>
</ul>

<h3>Level 1: totals and counts</h3>
<pre><code>class StreamStats:
    def __init__(self):
        self.count = 0
        self.total = 0
        self.seen = {}            # value -&gt; copies
        self.best = None          # the current mode

    def add(self, num):
        self.count += 1
        self.total += num
        self.seen[num] = self.seen.get(num, 0) + 1
        best = self.best
        if (best is None or self.seen[num] &gt; self.seen[best]
                or (self.seen[num] == self.seen[best] and num &lt; best)):
            self.best = num

    def mean(self):
        return self.total / self.count

    def mode(self):
        return self.best</code></pre>
<p>Only the value just added can overtake the mode, because no other count
changed. That is why one comparison per <code>add</code> is enough. The
comparison has to include the tie rule: equal counts and a smaller value
also take over.</p>

<h3>Level 2: two heaps</h3>
<p>The median only cares about the one or two numbers in the middle. Keep
everything at or below the middle in a max heap (<code>low</code>) and
everything above it in a min heap (<code>high</code>), with
<code>low</code> the same size as <code>high</code> or one bigger.</p>
<pre><code>import heapq

def add(self, num):
    # ... level 1 bookkeeping ...
    if not self.low or num &lt;= -self.low[0]:
        heapq.heappush(self.low, -num)       # heapq is a min heap, so negate
    else:
        heapq.heappush(self.high, num)
    if len(self.low) &gt; len(self.high) + 1:
        heapq.heappush(self.high, -heapq.heappop(self.low))
    elif len(self.low) &lt; len(self.high):
        heapq.heappush(self.low, -heapq.heappop(self.high))

def median(self):
    if len(self.low) &gt; len(self.high):
        return float(-self.low[0])
    return (-self.low[0] + self.high[0]) / 2</code></pre>
<ul>
  <li>Comparing with the top of <code>low</code> sends each number to the right half, so every value in <code>low</code> stays at most every value in <code>high</code>.</li>
  <li>One move across always restores the sizes, because each add changes one side by one.</li>
  <li>JavaScript has no heap in the standard library. Write a small array heap with push and pop that sift up and down; it is about 30 lines, and saying "I would use a library heap here" is fair if the interviewer allows it.</li>
  <li>Keeping a sorted list with <code>bisect.insort</code> also passes the hidden case here, since the shift is a fast memory move. It is still O(n) per add, so say so, and offer the heaps as the O(log n) answer.</li>
</ul>

<h3>Level 3: lazy deletion</h3>
<p>Two things break once numbers can leave.</p>
<ul>
  <li><strong>The mode.</strong> A count can go down, so the "best so far" can lose its lead to a value that was not touched. Keep a heap of <code>(-count, value)</code> pairs and push a fresh pair whenever a count changes. Old pairs stay in the heap. At query time, pop from the top until the pair's count matches the map. That pair is the mode, ties included, because tuples compare by count first and value second.</li>
  <li><strong>The median.</strong> A heap can only remove its top. So record the removed value in a "dead" counter for the half that holds it, and lower that half's size counter now. Whenever a dead value reaches the top of its heap, pop it for real. The size counters drive the rebalancing, never <code>len(heap)</code>, since the heaps hold dead values too.</li>
</ul>
<pre><code>def remove(self, num):
    if self.seen.get(num, 0) == 0:
        return False
    # ... update count, total, seen, push a fresh mode pair ...
    if num &lt;= self.low.top():     # every value in low is at most low's top
        self.low.discard(num)     # dead += 1, size -= 1, prune the top
    else:
        self.high.discard(num)
    self.rebalance()
    return True</code></pre>
<p>Which half holds the copy? Every live value in <code>low</code> is at most
its top, and every live value in <code>high</code> is at least it. A value
below the top is only in <code>low</code>, and a value above it is only in
<code>high</code>. A value equal to the top is in <code>low</code> for sure,
since the top itself is one. Keep a dead counter per half rather than one
shared counter. With one counter, a copy marked dead for one half can be
popped from the other half when equal values sit on both sides, and the size
counters drift.</p>
<p>The reference wraps each half in a small <code>SideHeap</code> class
with <code>push</code>, <code>pop</code>, <code>top</code>,
<code>discard</code> and a live <code>size</code>. That keeps
<code>add</code>, <code>remove</code> and the rebalance short.</p>

<h3>Complexity</h3>
<p><code>add</code> and <code>remove</code> are O(log n), amortized, for n
numbers in the heaps. <code>mean</code> is O(1). <code>median</code> is
O(1) at level 2. <code>mode</code> is O(1) at level 1, and amortized O(log n)
at level 3, since every stale pair it pops was pushed once. Memory is O(n)
plus the stale entries, which at most double it between prunes.</p>

<h3>Common traps</h3>
<ul>
  <li>Integer division in the mean or the median. In Python 3 <code>/</code> is fine and <code>//</code> is wrong. In Java or C#, cast before dividing.</li>
  <li>The tie rule left out of the mode update, so the first value to reach a count keeps the title.</li>
  <li>Sending a new number to a half by comparing with the wrong top, which breaks the order between the halves. A later median then reads two values that are not the middle ones.</li>
  <li>Using <code>len(heap)</code> for the sizes once removals are lazy. The dead values inflate it and the halves end up unbalanced.</li>
  <li>Forgetting that <code>heapq</code> is a min heap. Negate on the way in and on the way out of <code>low</code>.</li>
  <li>Calling <code>list.remove</code> on a heap and then <code>heapify</code>. Correct, and O(n) per remove.</li>
</ul>

<h3>Follow-ups</h3>
<ul>
  <li><strong>Only the last k numbers count.</strong> That is LeetCode 480, Sliding Window Median: each new number removes the one that falls out of the window, which is exactly level 3.</li>
  <li><strong>Small value range.</strong> If values were 0 to 100, a count array of 101 buckets answers all three queries by walking at most 101 buckets, with no heaps. For a wider range, a Fenwick tree over the counts finds the k-th smallest in O(log range), and removals are free.</li>
  <li><strong>Too big for one machine.</strong> The mean and the mode merge across machines: add the sums and counts, add the count maps. The exact median does not merge. In practice you keep a mergeable sketch per machine (t-digest, or a histogram of buckets) and report an approximate percentile. Azure Monitor and most metrics systems report p50 and p99 latency exactly this way.</li>
  <li><strong>Many threads calling add.</strong> The sum and count can be atomics. The heaps cannot, so take one lock around add, remove and median, or shard the stream and merge sketches when someone asks.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./microsoft-stream-stats.tests.json').then((module) => module.default as TestCase[]),
}
