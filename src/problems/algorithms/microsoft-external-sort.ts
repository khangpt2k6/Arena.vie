import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './microsoft-external-sort.leetcode.json'
import referenceJavaScript from './microsoft-external-sort.reference.js?raw'
import referencePython from './microsoft-external-sort.reference.py?raw'
import starterJavaScript from './microsoft-external-sort.starter.js?raw'
import starterPython from './microsoft-external-sort.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>An external sort sorts more numbers than fit in memory. It has two phases.
First, read the input one memory-sized chunk at a time, sort each chunk, and
write it back to disk as a sorted <strong>run</strong>. Then merge the
runs.</p>
<p>Implement the following methods in the provided <code>Solution</code>
class (top-level functions in JavaScript). Each level adds one method and
covers one piece of the process.</p>
`

const source = `
<p>Two Microsoft intern reports on Glassdoor ask about data that does not fit
in memory. A Redmond SWE intern candidate
(<a href="https://www.glassdoor.com/Interview/Microsoft-Interview-E1651-RVW104656915.htm" target="_blank" rel="noreferrer">July 2026</a>)
was asked how to sort when the data does not fit in memory. A Belgrade intern
candidate
(<a href="https://www.glassdoor.com/Interview/Microsoft-Interview-E1651-RVW92958376.htm" target="_blank" rel="noreferrer">November 2024</a>)
was asked how to store and use a data structure that cannot fit into
memory.</p>
<p>Neither report gives a statement or a signature, so this problem builds
one you can run. Level 1 is LeetCode 23, Merge k Sorted Lists, with arrays
instead of linked lists: the merge phase of an external sort, and a common
question by itself. Levels 2 and 3 are the two follow-ups that question
usually leads to: what to do when not every run fits in one merge, and how to
make fewer, longer runs to begin with. Expect to talk through the disk side
out loud as well as code. The editorial covers what to say.</p>
<p>ServiceNow: <a href="https://prachub.com/interview-guide/servicenow-software-engineer-interview-questions-guide-2026" target="_blank" rel="noreferrer">PracHub's ServiceNow Software Engineer guide</a>
(updated October 2026) lists a candidate-reported onsite prompt: merge N
sorted arrays of different sizes into one sorted array with a heap, in
O(K log N) for K values in total. That is level 1 here. The guide gives no
level or date for the report.</p>
`

export const microsoftExternalSort: Problem = {
  slug: 'microsoft-external-sort',
  title: 'External Sort: Merge Runs That Do Not Fit in Memory',
  difficulty: 'Advanced',
  budgetMinutes: 45,
  companies: ['microsoft', 'servicenow'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Heap', 'Sorting', 'Greedy', 'External memory'],
  oopFocus: [
    'Keep one cursor per run in a heap instead of merging runs one after another',
    'Merge the smallest runs first, and pad with empty runs so every merge is full',
    'Let a number join the current run only when it is not smaller than the last one written',
  ],
  summary:
    'Merge k sorted runs with a heap, find the cheapest merge order when only fanIn runs can merge at once, then cut the number of runs with replacement selection.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'Merge k sorted runs',
      goal: 'One heap entry per run, one pass over the output',
      description: 'LeetCode 23 with arrays: the merge phase of an external sort.',
      statement: `
<p><code>lists</code> holds <code>k</code> runs. Each run is an array of
integers in ascending order. Treat each run as a file on disk that can only
be read from the front.</p>
<p>Implement <code>mergeKSorted(lists)</code>. Return a single array with
every number from every run, in ascending order.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>There are up to 10<sup>3</sup> runs, possibly none, and each run holds up to 500 numbers, possibly none.</li>
  <li>Every number is from -10<sup>5</sup> to 10<sup>5</sup>, and every run is already in ascending order.</li>
  <li>All the runs together hold at most 10<sup>5</sup> numbers.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case has 800 runs of 40 numbers and
a 300 ms limit. Merging the runs into an accumulator one at a time rewrites
the accumulator k times and is far too slow. Concatenating and sorting also
passes here, but in a real external sort the runs are on disk and do not fit
in memory together. Can you do it in O(N log k) for N numbers in total?</p>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'Cheapest merge order',
      goal: 'Huffman with fanIn children',
      description: 'Only fanIn runs fit in one merge, so plan the merges to write as little as possible.',
      statement: `
<p>Memory has room for one input buffer per run being merged, so one merge
can combine at most <code>fanIn</code> runs. A merge writes every number in
its runs again, so the <strong>cost</strong> of a merge is the sum of the
sizes of the runs it combines. The merged run goes back into the pool and
can be merged again later.</p>
<p>You are given <code>runSizes</code>, the sizes of the runs written by the
first phase.</p>
<p>Implement <code>mergeCost(runSizes, fanIn)</code>. Merge runs until
exactly one is left, and return the smallest possible total cost.</p>
<ul>
  <li>Each merge combines between 2 and <code>fanIn</code> runs, any of them, in any order you choose.</li>
  <li>A single run needs no merge and costs <code>0</code>.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= runSizes.length &lt;= 2 * 10<sup>4</sup></code></li>
  <li><code>1 &lt;= runSizes[i] &lt;= 10<sup>9</sup></code></li>
  <li><code>2 &lt;= fanIn &lt;= 100</code></li>
  <li>The answer fits in a 64-bit integer, and below 2<sup>53</sup>, so a JavaScript number holds it exactly.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case has 20,000 runs, merged two at a
time, with a 300 ms limit. Sorting the pool again after every merge is
O(k<sup>2</sup> log k). Can you make each merge O(fanIn log k)?</p>
`,
    },
    {
      level: 3,
      minutes: 15,
      title: 'Longer runs',
      goal: 'Replacement selection: runs about twice as long as memory',
      description: 'Make the first phase write fewer, longer runs, using the same memory.',
      statement: `
<p>Cutting the input into chunks of <code>memory</code> numbers makes runs of
exactly <code>memory</code> numbers. <strong>Replacement selection</strong>
uses the same memory to make longer runs.</p>
<p>Implement <code>replacementSelection(data, memory)</code>. Simulate the
following process and return the runs it writes, in order.</p>
<ol>
  <li>Read the first <code>memory</code> numbers of <code>data</code> into memory (all of them if there are fewer). Start an empty current run.</li>
  <li>While there is input left: write the smallest number in memory that belongs to the current run to the end of the current run, and call it <code>last</code>. Then read the next number <code>x</code>. If <code>x &gt;= last</code>, it belongs to the current run too. Otherwise it is <strong>frozen</strong>: it stays in memory but waits for the next run.</li>
  <li>When memory holds no number that belongs to the current run, close the current run. Every frozen number now belongs to a new current run, which starts empty.</li>
  <li>When the input is used up, write out the numbers of the current run in ascending order and close it. Then do the same with the frozen numbers, if any, as one more run.</li>
</ol>
<p>Every returned run is sorted, and together the runs hold every number of
<code>data</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= data.length &lt;= 5 * 10<sup>4</sup></code></li>
  <li><code>1 &lt;= memory &lt;= 10<sup>4</sup></code></li>
  <li><code>0 &lt;= data[i] &lt;= 10<sup>5</sup></code></li>
</ul>
<p><strong>Follow-up:</strong> a hidden case has 40,000 numbers, memory for
1,000 and a 300 ms limit. Scanning memory for its smallest number on every
step costs O(memory) per number. Can you make it O(log memory)? On random
input, how long is a run on average, compared with <code>memory</code>?</p>
`,
    },
  ],
  hints: [
    'Level 1: only the front number of each run can be the next one out. Put (value, run index, position) for each run\'s front in a min-heap.',
    'Pop the smallest, append it, and push the next number from the same run, if it has one. The heap never holds more than k entries.',
    'Level 2: the biggest runs should be merged the fewest times, so always merge the smallest runs in the pool. This is Huffman coding with fanIn children.',
    'Greedy alone fails: with sizes [1, 2, 3, 4] and fanIn 3 it merges 1, 2, 3 first and pays 16, but 13 is possible. The short merge should be the first one, on the smallest runs, not the last one.',
    'Add empty runs (size 0) until (count - 1) is a multiple of (fanIn - 1). Then every merge can take exactly fanIn runs, and the zeros make the first merge the short one.',
    'Level 3: keep two groups in memory, a heap of numbers that can still join the current run and a list of frozen ones. When the heap is empty, the frozen list becomes the new heap.',
    'Swap first, then check. Write heap[0], then compare the number you read with it: replace the top with it if it is not smaller, otherwise pop and freeze it.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>How much data, and how much memory?</strong> This is the real question behind the interview prompt. Say "assume 1 TB on disk and 1 GB of RAM" if nobody gives numbers, and do the arithmetic out loud: 1,000 runs of 1 GB each.</li>
  <li><strong>Are the records fixed size?</strong> Integers here. Real records may be variable length, which changes how many fit in a buffer but not the algorithm.</li>
  <li><strong>Does the output need to be stable?</strong> Not here. If it does, break ties by run index, which the level 1 heap already does.</li>
  <li><strong>Can empty runs show up?</strong> Yes at level 1. They must never enter the heap.</li>
  <li><strong>At level 2, may a merge take fewer than fanIn runs?</strong> Yes, any number from 2 to fanIn. The optimum uses full merges everywhere except, at most, the first one.</li>
</ul>

<h3>The two phases, the way you would say them</h3>
<ol>
  <li><strong>Run generation.</strong> Read as much as fits in memory, sort it, write it out as a run. Repeat until the input is used up. Every read and write is sequential, which is what disks, and the network behind a cloud disk, are fast at.</li>
  <li><strong>Merge.</strong> Open every run, keep one buffer per run plus one output buffer, and repeatedly move the smallest front number to the output. With k runs that is a k-way merge, and a heap finds the smallest in O(log k).</li>
</ol>
<p>The cost that matters is passes over the data: each pass reads and writes
all of it. With memory M and N numbers there are about N / M runs, and one
merge can take about M / B of them, B being the buffer size. If N / M is at
most M / B, a single merge pass finishes. That is why 1 TB with 1 GB of RAM
still sorts in two passes: one to write the runs and one to merge them.</p>

<h3>Level 1: a heap of cursors</h3>
<pre><code>from heapq import heapify, heappop, heapreplace

def mergeKSorted(self, lists):
    heap = [(run[0], i, 0) for i, run in enumerate(lists) if run]
    heapify(heap)
    merged = []
    while heap:
        value, i, pos = heap[0]
        merged.append(value)
        if pos + 1 &lt; len(lists[i]):
            heapreplace(heap, (lists[i][pos + 1], i, pos + 1))
        else:
            heappop(heap)
    return merged</code></pre>
<ul>
  <li>The run index in the tuple breaks ties, so Python never has to compare anything else. If you store lists or objects there, equal values will try to compare them.</li>
  <li><code>heapreplace</code> pops and pushes in one sift, which is what a merge does on almost every step.</li>
  <li>O(N log k) time and O(k) extra space besides the output.</li>
</ul>
<p>Two other answers are worth naming. Divide and conquer, merging pairs of
runs and then pairs of results, is also O(N log k) and needs no heap. Merging
runs into an accumulator one at a time is O(N k), since the accumulator is
rewritten k times. On disk that would be k passes over the data, which is
exactly what an external sort exists to avoid.</p>

<h3>Level 2: Huffman, padded</h3>
<p>Every number is written once for each merge it goes through, so the total
cost is the sum over runs of size times the number of merges above it. That
is Huffman coding: the smallest runs should sit deepest, and repeatedly
merging the smallest runs builds exactly that tree.</p>
<pre><code>def mergeCost(self, runSizes, fanIn):
    heap = list(runSizes)
    while (len(heap) - 1) % (fanIn - 1) != 0:
        heap.append(0)
    heapify(heap)
    total = 0
    while len(heap) &gt; 1:
        merged = sum(heappop(heap) for _ in range(fanIn))
        total += merged
        heappush(heap, merged)
    return total</code></pre>
<p>Each full merge takes fanIn runs and puts one back, so it removes
fanIn - 1 runs. Going from c runs to 1 with full merges only works when
c - 1 is a multiple of fanIn - 1. If it is not, one merge has to be short,
and it should be the first one, on the smallest runs. Padding with empty runs
does that without a special case: the zeros are the smallest, so the first
merge takes them and fewer real runs. On <code>[1, 2, 3, 4]</code> with
fanIn 3 the padded greedy pays 3 + 10 = 13. Greedy without the padding pays
6 + 10 = 16.</p>
<p>With fanIn 2 no padding is ever needed, and this is the classic "connect
ropes with minimum cost" question. O(k log k) time.</p>

<h3>Level 3: replacement selection</h3>
<pre><code>def replacementSelection(self, data, memory):
    heap = data[:memory]
    heapify(heap)
    frozen, runs, run = [], [], []
    for x in data[memory:]:
        smallest = heap[0]
        run.append(smallest)
        if x &gt;= smallest:
            heapreplace(heap, x)      # x can still join this run
        else:
            heappop(heap)
            frozen.append(x)          # x waits for the next run
        if not heap:
            runs.append(run)
            run = []
            heap, frozen = frozen, []
            heapify(heap)
    while heap:
        run.append(heappop(heap))
    if run:
        runs.append(run)
    if frozen:
        runs.append(sorted(frozen))
    return runs</code></pre>
<ul>
  <li>The heap plus the frozen list always hold exactly <code>memory</code> numbers until the input runs out: each step writes one and reads one.</li>
  <li>A number equal to the last one written joins the current run, so equal values never split a run.</li>
  <li>On random input the runs average about <strong>2 times memory</strong>. Knuth's snowplow argument explains it: picture a snowplow on a circular track while snow falls evenly. Half of what is in front of the plow fell after it passed, so it waits for the next lap. On sorted input it makes a single run. On reversed input it is no better than chunking.</li>
  <li>Half as many runs means a smaller merge fan-in, or one fewer merge pass. That is the whole point.</li>
  <li>O(n log memory) time.</li>
</ul>

<h3>Where this shows up in a storage system</h3>
<ul>
  <li><strong>LSM trees.</strong> A memtable is sorted in memory and flushed to disk as a sorted file, which is a run. Compaction is a k-way merge of those files, and the policy question (merge small files often, or big files rarely) is the level 2 tradeoff between write cost and the number of files a read has to check.</li>
  <li><strong>Azure Storage's partition layer.</strong> The Windows Azure Storage paper (SOSP 2011) describes each partition with a commit log, a memtable and checkpoints in append-only streams. Checkpoints get merged in the background so a read touches fewer of them. Same pattern, same reason.</li>
  <li><strong>Databases.</strong> A sort that spills to disk, or a sort-merge join on big tables, is an external sort.</li>
  <li><strong>MapReduce and Spark.</strong> Each mapper sorts its output in memory buffers, spills runs, and merges them. The shuffle merges runs from many mappers on the reducer.</li>
</ul>

<h3>Complexity</h3>
<ul>
  <li>Level 1: O(N log k) time, O(k) extra space.</li>
  <li>Level 2: O(k log k) time, O(k) space.</li>
  <li>Level 3: O(n log memory) time, O(memory) extra space besides the output.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Level 1: pushing entries with no tie breaker, so Python compares lists, or JavaScript sorts by string order with <code>sort()</code> and no comparator.</li>
  <li>Level 1: letting empty runs into the heap, or indexing <code>run[0]</code> on one.</li>
  <li>Level 2: plain greedy with fanIn above 2 and no padding. It is right for fanIn 2 and wrong above it.</li>
  <li>Level 2: summing in 32-bit integers in Java or C++. Fifty runs of a billion each overflow.</li>
  <li>Level 3: comparing the number read with the last number <em>read</em> instead of the last one <em>written</em>.</li>
  <li>Level 3: freezing a number equal to the last one written, which splits runs for nothing.</li>
  <li>Level 3: forgetting the frozen numbers when the input ends. They are one more run.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Top k smallest of a stream too big for memory.</strong> A max-heap of size k: push each number, and pop when it grows past k. O(n log k) time, O(k) memory, one pass, no sort at all.</li>
  <li><strong>Remove duplicates from a huge file.</strong> External sort, then one pass that skips a number equal to the previous one. Or hash partition the file into pieces that each fit in memory.</li>
  <li><strong>The data is on many machines.</strong> Sample to pick split points, send every number to the machine that owns its range, sort locally, and the files concatenated in machine order are sorted. That is how TeraSort works.</li>
  <li><strong>Why not mergesort in place on disk?</strong> It makes log<sub>2</sub>(N / M) passes. A k-way merge makes one or two.</li>
  <li><strong>Make it faster without changing the algorithm.</strong> Bigger buffers mean fewer seeks. Double buffering lets the next block load while the current one merges. Compress runs if the CPU is idle and the disk is not.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./microsoft-external-sort.tests.json').then((module) => module.default as TestCase[]),
}
