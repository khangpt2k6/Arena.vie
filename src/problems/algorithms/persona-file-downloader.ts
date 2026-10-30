import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './persona-file-downloader.leetcode.json'
import referenceJavaScript from './persona-file-downloader.reference.js?raw'
import referencePython from './persona-file-downloader.reference.py?raw'
import starterJavaScript from './persona-file-downloader.starter.js?raw'
import starterPython from './persona-file-downloader.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Implement a <code>FileDownloader</code> class that tracks which bytes of a
file have arrived. The file has <code>fileSize</code> bytes, numbered
<code>0</code> to <code>fileSize - 1</code>, and is downloaded over several
connections at once.</p>
<ul>
  <li>Pieces arrive as byte ranges <code>[start, end]</code> that include both ends, like an HTTP <code>Range: bytes=0-499</code> header.</li>
  <li>Pieces arrive in any order, may overlap earlier pieces, and may repeat.</li>
</ul>
<p>The file is also split into fixed <strong>chunks</strong> of
<code>chunkSize</code> bytes: chunk <code>i</code> is bytes
<code>i * chunkSize</code> to
<code>min((i + 1) * chunkSize, fileSize) - 1</code>, so only the last chunk
can be shorter. Level 1 does not use chunks.</p>
<p>Each level adds methods to the same class, and every earlier method keeps
working.</p>
`

const source = `
<p>A
<a href="https://www.1point3acres.com/interview/thread/1017051" target="_blank" rel="noreferrer">1point3acres post</a>
from 21 September 2023, titled as a Persona internship online test with a
file downloader problem, sums the task up as building a downloader that deals
with a chunk size and with intervals of data. The body of the post is behind a
login. Only its title and that one line summary are public, so every rule here
is reconstructed from them: the exact methods, the inclusive ranges and the
request rule are this version's choice.</p>
<p>Intervals run through Persona's intern reports. For the Summer 2022
internship, a
<a href="https://www.1point3acres.com/interview/thread/792197" target="_blank" rel="noreferrer">HackerRank online assessment</a>
(posted 27 August 2021) was two LeetCode mediums in two hours, interval
merging and coin change; a
<a href="https://www.1point3acres.com/interview/thread/793662" target="_blank" rel="noreferrer">second report</a>
(1 September 2021) names interval merges and an unbounded knapsack variant;
and the
<a href="https://www.1point3acres.com/interview/thread/792548" target="_blank" rel="noreferrer">technical phone screen</a>
(29 August 2021) asked interval coverage and coin change. Level 1 here is
interval coverage kept up to date one piece at a time.</p>
`

export const personaFileDownloader: Problem = {
  slug: 'persona-file-downloader',
  title: 'File Downloader',
  difficulty: 'Medium',
  budgetMinutes: 45,
  companies: ['persona'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Intervals', 'Design', 'Binary search'],
  oopFocus: [
    'Keep the held bytes as disjoint sorted ranges, never as one flag per byte',
    'Fold a new piece into its neighbours so the ranges stay disjoint after every call',
    'Answer every chunk question from the gaps between the ranges',
  ],
  summary:
    "Persona's internship file downloader: track byte ranges arriving in any order, then report the chunks still incomplete, then plan the next range requests chunk by chunk.",
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 20,
      title: 'Receive pieces',
      goal: 'Count only new bytes, and keep the held ranges disjoint',
      description: 'Record each piece and say when the file is whole.',
      statement: `
<p>Implement the following methods in the <code>FileDownloader</code>
class:</p>
<ul>
  <li><code>FileDownloader(fileSize, chunkSize)</code> starts with no bytes received.</li>
  <li><code>receive(start, end)</code> records that bytes <code>start</code> to <code>end</code>, both included, have arrived. Returns how many of them were not held before.</li>
  <li><code>isComplete()</code> returns <code>true</code> once every byte of the file has arrived.</li>
</ul>
<p>A byte counts once, no matter how many pieces bring it.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= chunkSize &lt;= fileSize &lt;= 10<sup>9</sup></code>, and the file has at most 10<sup>5</sup> chunks.</li>
  <li><code>0 &lt;= start &lt;= end &lt; fileSize</code></li>
  <li>At most 3 * 10<sup>4</sup> calls in total.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case downloads a 1 GB file in 4,000
pieces with a time limit. How would you store what has arrived?</p>
`,
    },
    {
      level: 2,
      minutes: 10,
      title: 'Incomplete chunks',
      goal: 'Read the chunks off the gaps, not off every byte',
      description: 'Which chunks still lack at least one byte?',
      statement: `
<p>Add the following method. The downloader verifies and writes whole
chunks, so it needs to know which chunks are not ready yet.</p>
<ul>
  <li><code>missingChunks()</code> returns, in ascending order, the index of every chunk that is missing at least one byte. Returns an empty list if the file is complete.</li>
</ul>
<p>A chunk with several holes still appears once.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The constraints of level 1 still hold, and <code>missingChunks</code> is called at most 50 times.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case has 50,000 chunks and about a
thousand separate held ranges. Can one call cost O(r + c) for r held ranges
and c chunks?</p>
`,
    },
    {
      level: 3,
      minutes: 15,
      title: 'Plan the requests',
      goal: 'Walk the gaps in order and cut each one at chunk boundaries',
      description: 'Which byte ranges should the next requests ask for?',
      statement: `
<p>Add the following method. The downloader requests byte ranges from a
server. It never requests a byte it already holds, or a range that crosses a
chunk boundary.</p>
<ul>
  <li><code>nextRequests(k)</code> returns up to <code>k</code> ranges <code>[start, end]</code> to request next. Take the missing bytes from lowest to highest, split them wherever a held byte or a chunk boundary interrupts, and return the first <code>k</code> of the resulting ranges, lowest first. Each range is as long as those two rules allow.</li>
</ul>
<ul>
  <li>Requesting changes nothing. A range is held only after <code>receive</code> brings it.</li>
  <li>The result has fewer than <code>k</code> ranges only if fewer ranges are left. It is empty if the file is complete or <code>k</code> is 0.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The constraints of level 1 still hold, and <code>0 &lt;= k &lt;= 100</code>.</li>
</ul>
`,
    },
  ],
  hints: [
    'Do not store bytes. Store the held bytes as ranges that never overlap or touch, sorted by start. A gigabyte of file is then a handful of numbers.',
    'receive: find every held range that overlaps the new piece or touches it end to end. They all fold into one range from the smallest start to the largest end.',
    'The new bytes are the length of the piece minus the overlap with each range it folds in: min(b, end) - max(a, start) + 1 for a held range [a, b], when that is positive.',
    'Keep a running count of held bytes. isComplete is then a comparison with fileSize, not a walk over the ranges.',
    'Level 2: the gaps between held ranges are the missing bytes. A gap [g1, g2] makes chunks g1 // chunkSize to g2 // chunkSize incomplete. Two gaps can fall into the same chunk, so skip an index equal to the last one you added.',
    'Level 3: walk the gaps lowest first. Inside a gap, the next request runs from the current byte to the smaller of the gap end and the last byte of the current chunk, ((at // chunkSize) + 1) * chunkSize - 1. Stop at k.',
  ],
  editorial: `
<h3>Clarify first</h3>
<ul>
  <li><strong>Are both ends included?</strong> Yes, <code>[2, 4]</code> is bytes 2, 3 and 4.</li>
  <li><strong>Can pieces overlap or repeat?</strong> Yes, and only new bytes count. That one rule is what makes this an intervals problem instead of a counter.</li>
  <li><strong>How big is the file?</strong> Up to 10<sup>9</sup> bytes. That rules out a bitmap or a set of byte numbers.</li>
  <li><strong>Does asking for a range mark it as requested?</strong> Not here: a request is a plan, the bytes count only when they arrive. A real downloader would also track in-flight requests; mention it.</li>
</ul>

<h3>Level 1: disjoint ranges, merged on arrival</h3>
<pre><code>def receive(self, start, end):
    lo = bisect_left(self._ends, start - 1)     # first range ending at start - 1 or later
    hi = bisect_right(self._starts, end + 1)    # first range starting after end + 1
    added, new_start, new_end = end - start + 1, start, end
    for i in range(lo, hi):
        a, b = self._starts[i], self._ends[i]
        overlap = min(b, end) - max(a, start) + 1
        if overlap &gt; 0:
            added -= overlap
        new_start, new_end = min(new_start, a), max(new_end, b)
    self._starts[lo:hi] = [new_start]
    self._ends[lo:hi] = [new_end]
    self._held += added
    return added</code></pre>
<p>The held ranges stay disjoint and sorted after every call, so the ranges a
piece touches form one block, found with two binary searches. Ranges that
only touch end to end are folded in too (<code>start - 1</code> and
<code>end + 1</code>); that keeps the list short and makes "the gaps between
ranges" mean exactly "the missing bytes". The overlap with each folded range
is subtracted because those bytes were already held.</p>
<p>Cost: O(log r) to find the block, plus the size of the block, plus the list
splice. In the hidden case the download runs nearly in order, so there are
only a few ranges at a time and even a linear scan to find the block passes.
What fails is keeping every piece and merging them all again on each call,
O(n log n) per call and O(n<sup>2</sup> log n) overall.</p>

<h3>Level 2: chunks from the gaps</h3>
<pre><code>def missingChunks(self):
    missing = []
    for gap_start, gap_end in self._gaps():
        first = gap_start // self._chunk
        if missing and missing[-1] == first:
            first += 1                  # the previous gap already named it
        missing.extend(range(first, gap_end // self._chunk + 1))
    return missing</code></pre>
<p><code>_gaps</code> walks the held ranges once with a cursor, as in
LeetCode 163 (Missing Ranges). Each gap names a run of consecutive chunks.
O(r + c) per call: every held range is visited once and every chunk index is
written at most once.</p>

<h3>Level 3: cut the gaps at chunk boundaries</h3>
<pre><code>def nextRequests(self, k):
    requests = []
    if k &lt;= 0:
        return requests
    for gap_start, gap_end in self._gaps():
        at = gap_start
        while at &lt;= gap_end:
            stop = min(gap_end, (at // self._chunk + 1) * self._chunk - 1)
            requests.append([at, stop])
            if len(requests) == k:
                return requests
            at = stop + 1
    return requests</code></pre>
<p>Because <code>_gaps</code> is a generator, the walk stops as soon as it has
k ranges: O(k + the ranges before the k-th gap), not O(r).</p>

<h3>Complexity</h3>
<ul>
  <li><code>receive</code>: O(log r + m) to find and fold m touching ranges, plus the O(r) worst case of the list splice (a memory move, fast in practice).</li>
  <li><code>isComplete</code>: O(1) with the running count.</li>
  <li><code>missingChunks</code>: O(r + c). <code>nextRequests</code>: O(r + k) at worst.</li>
  <li>Space: O(r), independent of <code>fileSize</code>.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Counting a repeated piece twice, so <code>isComplete</code> turns true too early.</li>
  <li>Not folding ranges that only touch, then reporting an empty gap between <code>[0, 4]</code> and <code>[5, 9]</code>.</li>
  <li>Taking <code>new_end = end</code> instead of the maximum, which shrinks <code>[0, 9]</code> when <code>[2, 3]</code> arrives.</li>
  <li>Level 2: the last chunk is short. Chunk indexes come from integer division, never from <code>fileSize / chunkSize</code> rounded the wrong way.</li>
  <li>Level 2: naming a chunk twice when two gaps fall inside it.</li>
  <li>Level 3: a request that runs across a chunk boundary, or one that includes a held byte in the middle of a chunk.</li>
</ul>

<h3>Follow-ups</h3>
<ul>
  <li><strong>Pieces scattered at random.</strong> Thousands of separate ranges make a linear scan per call O(r). Binary search finds the block; a balanced tree or a sorted container makes the splice O(log r) too (LeetCode 352 and 715).</li>
  <li><strong>In-flight requests.</strong> Keep a second set of ranges for bytes requested but not received, and plan only from bytes in neither set. Expire a request after a timeout.</li>
  <li><strong>Verify chunks.</strong> When a chunk becomes whole, hash it against the manifest and drop it from the held ranges if the hash is wrong.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./persona-file-downloader.tests.json').then((module) => module.default as TestCase[]),
}
