import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './microsoft-block-allocator.leetcode.json'
import referenceJavaScript from './microsoft-block-allocator.reference.js?raw'
import referencePython from './microsoft-block-allocator.reference.py?raw'
import starterJavaScript from './microsoft-block-allocator.starter.js?raw'
import starterPython from './microsoft-block-allocator.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Implement the free space manager of a disk, <code>BlockAllocator</code>.
The disk has <code>n</code> blocks numbered <code>0</code> to
<code>n - 1</code>, all free at the start. Files take blocks and give them
back, and the allocator decides which blocks each request gets. Each level
adds methods to the same class.</p>

<p>Each case is two lines: the operations, then their arguments. The judge
builds the object with the first operation and calls the rest in order. The
expected output is each call's return value, with <code>null</code> for the
constructor.</p>
`

const source = `
<p>The 1point3acres Microsoft question bank lists a "memory allocator" coding
question, a linked list simulation, last reported on 21 May 2026, with no
level tagged. A March 2026 Azure Storage loop on
<a href="https://leetcode.com/discuss/post/8300781/" target="_blank" rel="noreferrer">LeetCode Discuss</a>
(a senior role) had a Principal Engineer skip scale talk and ask how a file
is laid out on disk and how free blocks are tracked, with a bitmap as the
expected first answer.</p>
<p>Neither report gives the full statement, so this one is reconstructed.
Level 1 has the shape of LeetCode 2502, Design Memory Allocator, renamed to
disk blocks and files. Levels 2 and 3 are the follow-ups that conversation
leads to: how fragmented the disk is, and splitting a file across holes the
way a file system does. Ask in the real round whether a file may be split,
and whether a file id can allocate more than once.</p>
`

export const microsoftBlockAllocator: Problem = {
  slug: 'microsoft-block-allocator',
  title: 'Disk Block Allocator',
  difficulty: 'Medium',
  budgetMinutes: 45,
  companies: ['microsoft'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Design', 'Intervals', 'Simulation', 'Storage'],
  oopFocus: [
    'Track free space as runs of blocks instead of one flag per block',
    'Merge a freed run with the free runs that touch it',
    'Keep each file\'s extents so freeing it never scans the disk',
  ],
  summary:
    'A disk free space manager: first fit allocation of contiguous blocks, free by file, fragmentation stats, then files split across holes.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 20,
      title: 'Allocate and free',
      goal: 'First fit over contiguous free blocks, free everything a file owns',
      description: 'Give a file the leftmost long enough run of free blocks, and free all of a file\'s blocks at once.',
      statement: `
<p>Implement the following methods in the <code>BlockAllocator</code>
class:</p>
<ul>
  <li><code>BlockAllocator(int n)</code> creates a disk of <code>n</code> free blocks, numbered <code>0</code> to <code>n - 1</code>.</li>
  <li><code>int allocate(int size, int fileId)</code> finds the leftmost run of <code>size</code> consecutive free blocks, gives them to file <code>fileId</code>, and returns the number of the first block. If no such run exists, returns <code>-1</code> and changes nothing.</li>
  <li><code>int free(int fileId)</code> frees every block file <code>fileId</code> owns and returns how many there were. Returns <code>0</code> if the file owns nothing.</li>
</ul>
<p>A file can call <code>allocate</code> more than once and owns every block
it received. After <code>free</code>, the id can be reused for a new
file.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= n &lt;= 10<sup>5</sup></code></li>
  <li><code>1 &lt;= size &lt;= 10<sup>5</sup></code>, and <code>size</code> may be larger than <code>n</code>.</li>
  <li><code>1 &lt;= fileId &lt;= 10<sup>4</sup></code></li>
  <li>At most <code>10<sup>4</sup></code> calls per case.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case has a 50,000 block disk with 25
holes of 1,000 blocks and makes 640 <code>allocate</code> calls, most of them
for a run no hole can hold, with a 300 ms limit. Scanning the disk one block
at a time on every <code>allocate</code> gives the right answers but exceeds
the limit. Can your <code>allocate</code> pass this case?</p>
`,
    },
    {
      level: 2,
      minutes: 10,
      title: 'Fragmentation',
      goal: 'Free space against the longest free run',
      description: 'Report how many blocks are free and the longest run of them.',
      statement: `
<p>Add two methods to report how fragmented the disk is. All level 1 rules
still apply.</p>
<ul>
  <li><code>int freeBlocks()</code> returns how many blocks are free.</li>
  <li><code>int largestFreeRun()</code> returns the length of the longest run of consecutive free blocks, or <code>0</code> if the disk is full.</li>
</ul>
<p>The gap between the two numbers shows fragmentation. A disk can have half
its blocks free and still refuse an <code>allocate</code> of two.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The level 1 constraints hold.</li>
</ul>
<p><strong>Follow-up:</strong> can <code>freeBlocks</code> be O(1)? Can
<code>largestFreeRun</code> be O(1) or O(log r) as well?</p>
`,
    },
    {
      level: 3,
      minutes: 15,
      title: 'Split files',
      goal: 'Fill the lowest free blocks, across as many runs as it takes',
      description: 'Allocate a file across several holes, all or nothing.',
      statement: `
<p>A file no longer needs one contiguous run. Add one method. All level 1 and
2 rules still apply.</p>
<ul>
  <li><code>int[][] allocateExtents(int size, int fileId)</code> gives file <code>fileId</code> the <code>size</code> lowest numbered free blocks. Returns them as <strong>extents</strong> <code>[start, length]</code>, one per run of consecutive blocks, in increasing order of <code>start</code>.</li>
  <li>If fewer than <code>size</code> blocks are free, returns <code>[]</code> and changes nothing.</li>
</ul>
<p>The rule is the lowest blocks, not first fit: if the first free run is
too short, all of it is used and the rest comes from the runs after it.
<code>free</code> frees these blocks like any others, and a file can own
blocks from both kinds of call.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The level 1 constraints hold.</li>
</ul>
<p><strong>Follow-up:</strong> a file split into many extents is slow to read
back from a spinning disk. When would you rather fail a request than split
it, and how would you defragment?</p>
`,
    },
  ],
  hints: [
    'A list with one flag per block works, and finding a run means walking blocks. Most of the blocks you walk are inside files. What if you stored only the free runs, as (start, length)?',
    'Keep the free runs sorted by start and never let two of them touch. First fit is then the first run whose length is at least size: take size blocks off its front, and drop the run if that empties it.',
    'For free, remember the extents each file got, in a map from file id to a list. Freeing then costs the number of extents, not the size of the disk.',
    'A freed extent goes back into the sorted runs with a binary search. Check the run right after it (does it start where the extent ends?) and the run right before it (does it end where the extent starts?), and merge with either or both.',
    'Keep a running count of free blocks for freeBlocks. largestFreeRun can scan the runs. For allocateExtents, check the count first, then take from the front of the first run again and again until size is covered.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Leftmost or tightest?</strong> Leftmost: the first run long enough, even when a later one fits exactly. That is first fit. Best fit is a different answer.</li>
  <li><strong>Can one file allocate more than once?</strong> Yes, and <code>free</code> returns all of it.</li>
  <li><strong>What does a failed request change?</strong> Nothing. It returns <code>-1</code>, or <code>[]</code> at level 3, and no block moves.</li>
  <li><strong>How big is the disk, how many calls?</strong> 10<sup>5</sup> blocks and 10<sup>4</sup> calls, so a scan of every block per call is 10<sup>9</sup> steps in the worst case.</li>
  <li><strong>Can a file be split?</strong> Not at level 1. That is level 3, and it is worth asking out loud because real file systems do it.</li>
</ul>

<h3>The bitmap first</h3>
<p>The answer an interviewer expects first is a bitmap: one entry per block,
0 for free, the owner otherwise. <code>allocate</code> walks it counting
free blocks in a row, <code>free</code> walks it clearing one owner. It is
correct and it is what a file system stores on disk, because one bit per
block is tiny and survives a crash. Say that, write it if time is short, and
then say what it costs: O(n) per call, most of it spent stepping over blocks
that belong to files.</p>

<h3>Free runs instead of blocks</h3>
<p>Store the holes, not the blocks. A sorted list of free runs
<code>(start, length)</code>, never two touching, plus each file's extents.</p>
<pre><code>from bisect import bisect_left

class BlockAllocator:
    def __init__(self, n):
        self.starts = [0]      # free runs, sorted, never touching
        self.lengths = [n]
        self.files = {}        # fileId -&gt; [[start, length], ...]
        self.free_count = n

    def take(self, i, count):
        start = self.starts[i]
        if count == self.lengths[i]:
            del self.starts[i]; del self.lengths[i]
        else:
            self.starts[i] += count; self.lengths[i] -= count
        self.free_count -= count
        return start

    def release(self, start, length):
        i = bisect_left(self.starts, start)
        end = start + length
        if i &lt; len(self.starts) and self.starts[i] == end:      # touches the next run
            length += self.lengths[i]
            del self.starts[i]; del self.lengths[i]
        if i &gt; 0 and self.starts[i - 1] + self.lengths[i - 1] == start:
            self.lengths[i - 1] += length                    # touches the previous run
        else:
            self.starts.insert(i, start); self.lengths.insert(i, length)
        self.free_count += end - start

    def allocate(self, size, fileId):
        for i, length in enumerate(self.lengths):
            if length &gt;= size:
                start = self.take(i, size)
                self.files.setdefault(fileId, []).append([start, size])
                return start
        return -1

    def free(self, fileId):
        extents = self.files.pop(fileId, [])
        for start, length in extents:
            self.release(start, length)
        return sum(length for _, length in extents)</code></pre>
<ul>
  <li>First fit walks runs, so its cost is the number of holes, r, not the number of blocks. On the follow-up case that is 25 steps a call instead of 50,000.</li>
  <li>Merging on <code>release</code> keeps the invariant that no two runs touch. Without it, a freed disk is a list of tiny runs that each look too short, and <code>allocate</code> starts failing on a disk that is all free.</li>
  <li>Check the next run before the previous one, as above, so the case where the extent fills the gap between two runs collapses all three into one.</li>
  <li>The list insert and delete are O(r) memory moves. A balanced tree keyed by start (a <code>SortedList</code>, a <code>TreeMap</code>) makes them O(log r).</li>
</ul>

<h3>Level 2: count, do not recount</h3>
<p>Every block that leaves or joins the free runs goes through
<code>take</code> or <code>release</code>, so a counter there makes
<code>freeBlocks</code> O(1). <code>largestFreeRun</code> is
<code>max(lengths)</code>, O(r). To make it fast too, keep the run lengths in
a second sorted structure (or a max heap with lazy deletion), updated in the
same two places.</p>

<h3>Level 3: the lowest blocks</h3>
<pre><code>def allocateExtents(self, size, fileId):
    if size &gt; self.free_count:
        return []                       # all or nothing: check before taking
    taken = []
    while size &gt; 0:
        count = min(size, self.lengths[0])
        taken.append([self.take(0, count), count])
        size -= count
    self.files.setdefault(fileId, []).extend(taken)
    return taken</code></pre>
<p>The lowest free blocks are always at the front of the first run, so this
is the same <code>take</code> over and over. Runs never touch, so the
extents it returns never touch either and need no merging. The free count
check up front is what makes it all or nothing: without it, a request that
fails halfway has already moved blocks.</p>

<h3>Complexity</h3>
<p>With r free runs and e extents in a file: <code>allocate</code> is O(r),
<code>free</code> is O(e log r) for the searches plus the list moves,
<code>freeBlocks</code> is O(1), <code>largestFreeRun</code> is O(r), and
<code>allocateExtents</code> is O(k) for the k runs it uses up, plus list
moves. Memory is O(r + total extents), independent of the disk size.</p>

<h3>How Azure Storage sidesteps this</h3>
<p>The storage layer under Azure Blob, the stream layer from the 2011 SOSP
paper, never frees in place. Data goes into extents that are only appended
to, and an extent is sealed when it reaches about 1 GB. A delete marks data
as dead, and a garbage collector later copies the live parts of mostly dead
extents into new ones and drops the old extents whole. Fragmentation becomes
a background copying job instead of an allocator problem, and replication
gets simpler too, because a sealed extent never changes again. It is a good
thing to bring up once the allocator works.</p>

<h3>Common traps</h3>
<ul>
  <li>Best fit instead of first fit. The tests check the leftmost run.</li>
  <li>Not merging on free. Three freed neighbours stay three short runs and a request for all of them fails.</li>
  <li>Scanning the whole disk in <code>free</code>. Correct, and O(n) per call.</li>
  <li>Overwriting a file's extents on its second <code>allocate</code>, so <code>free</code> only returns the last one.</li>
  <li>Taking blocks in <code>allocateExtents</code> before knowing there are enough, and leaving them taken when the request fails.</li>
  <li>Using first fit in <code>allocateExtents</code>: it wants the lowest blocks, so a short first hole is used up before a later long one.</li>
</ul>

<h3>Follow-ups</h3>
<ul>
  <li><strong>Persistence.</strong> Store the bitmap on disk, since it is small and fixed size, and rebuild the runs from it at mount. Log allocations in a journal so a crash between "blocks taken" and "file points at them" does not leak space.</li>
  <li><strong>Concurrency.</strong> One lock around the allocator is the simple answer. File systems split the disk into allocation groups, each with its own free space and lock, so writers on different groups never wait for each other.</li>
  <li><strong>Buddy allocation.</strong> Sizes rounded to powers of two make split and merge O(log n) with no search, at the cost of internal waste. Kernels use it for memory pages.</li>
  <li><strong>Defragmenting.</strong> Move files toward the front so the free space ends up in one run. It needs a way to update every pointer to a moved block, which is why the append only design above prefers copying whole extents.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./microsoft-block-allocator.tests.json').then((module) => module.default as TestCase[]),
}
