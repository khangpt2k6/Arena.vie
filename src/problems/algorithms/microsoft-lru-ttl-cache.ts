import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './microsoft-lru-ttl-cache.leetcode.json'
import referenceJavaScript from './microsoft-lru-ttl-cache.reference.js?raw'
import referencePython from './microsoft-lru-ttl-cache.reference.py?raw'
import starterJavaScript from './microsoft-lru-ttl-cache.starter.js?raw'
import starterPython from './microsoft-lru-ttl-cache.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Implement an <code>LRUCache</code> class: a fixed-size cache that evicts
the least recently used entry when it is full. Each level adds methods to the
same class.</p>
<p>Each test case is two lines: the operations, then their arguments. The
judge builds the object with the first operation and calls the rest in order.
The expected output is the return value of each call, with <code>null</code>
for the constructor and for methods that return nothing.</p>
`

const source = `
<p>LRU cache is the most repeated design style coding question in Microsoft
reports. Glassdoor intern reviews from 2024 and 2025 list it next to queue
from two stacks and reverse a linked list, and the
<a href="https://www.1point3acres.com/interview/company/microsoft" target="_blank" rel="noreferrer">1point3acres Microsoft bank</a>
has it tagged with concurrency, last reported on 16 August 2026.</p>
<p>The TTL and hit counter levels come from a
<a href="https://leetcode.com/discuss/post/8300781/" target="_blank" rel="noreferrer">LeetCode Discuss report</a>
of 29 May 2026 for the Azure Storage org. The first round asked for an LRU
cache with TTL and then how to make it concurrent. The hiring manager round
came back to LRU and asked: when there are more misses than hits, is the
cache too small or is the eviction policy wrong, and how would you tell?
That report is a senior loop, not an intern one, so treat levels 2 and 3 as
the follow-ups an Azure Storage interviewer may reach for once plain LRU is
done. The exact method names and the explicit clock are this version's
choice. Ask in the real round how time is given to you.</p>
<p>DoorDash asks a variant. An E4 candidate posted a phone screen question on
<a href="https://leetcode.com/discuss/post/6605298/" target="_blank" rel="noreferrer">LeetCode Discuss</a>
in April 2025: a fixed capacity cache from dasher id to their last delivery
id, where only a write makes an entry the most recent and a read does not.
Level 1 here is the standard version; the DoorDash twist is to leave the
order alone on a get.</p>
<p>Intuit asks level 1 too. A 2026 India campus SWE intern
<a href="https://leetcode.com/discuss/post/8502025/intuit-swe-intern-2026-oncampus-intervie-keaj/" target="_blank" rel="noreferrer">wrote on LeetCode</a>
in September 2026 that their second technical interview was an LRU cache
built from scratch on Glider, main function included, then questions on
locking it under heavy traffic. Intuit full time phone screens extend it to
LFU, which is on Arena as LFU Cache.</p>
<p>LinkedIn uses LRU too. An
<a href="https://leetcode.com/discuss/post/7571938/interview-experience-linkedin-swe-apps-2-pguc/" target="_blank" rel="noreferrer">Apps phone screen</a>
(February 2026) asked for an LRU cache from scratch and ran the given tests,
and an
<a href="https://leetcode.com/discuss/post/8513597/linkedin-loop-rounds-ic2-by-tanushree112-efry/" target="_blank" rel="noreferrer">IC2 loop</a>
(September 2026) had an LRU cache with counters in the AI coding round, then
the hit and miss ratio under different workloads, close to level 3 here.
Both are full time loops.</p>
<p>Tesla asks a close relative: the
<a href="https://www.1point3acres.com/interview/problems/company/tesla" target="_blank" rel="noreferrer">1point3acres Tesla bank</a>
lists a cache that evicts by priority and expiry time, tagged heap and TTL,
from a SWE phone screen in August 2025. The eviction rule differs from LRU,
but the TTL level here is the same work.</p>
<p>LRU Cache (LeetCode 146) is on Adobe's 6 month and all time lists in the
<a href="https://github.com/liquidslr/leetcode-company-wise-problems/tree/main/Adobe" target="_blank" rel="noreferrer">liquidslr scrape of LeetCode's company tags</a>,
updated 20 October 2026, with no level given.</p>
<p>MongoDB asks the same shape. InterviewDB's
<a href="https://www.interviewdb.io/question/mongodb" target="_blank" rel="noreferrer">MongoDB list</a>
has an LRU cache phone screen question (2 reports) and an onsite question
for a hash table whose entries expire after a set time (1 report), neither
dated nor leveled. LeetCode 146 is also high on MongoDB's six-month LeetCode
company list.</p>
<p>ServiceNow asks for an LRU cache too. A Santa Clara Software Engineer
candidate (July 2025) was asked to build one with a doubly linked list in
the hiring manager round, per
<a href="https://www.glassdoor.com/Interview/ServiceNow-Interview-E403326-RVW99636479.htm" target="_blank" rel="noreferrer">Glassdoor</a>,
and an IC2 candidate had LRU cache design in round 1 in October 2026
(<a href="https://leetcode.com/discuss/post/8559935/" target="_blank" rel="noreferrer">LeetCode Discuss</a>).
LeetCode 146 is at the top of the ServiceNow LeetCode list.</p>
<p>Meta asks it too: a Meta SWE intern candidate
<a href="https://leetcode.com/discuss/post/6154210/meta-swe-internship-by-anonymous_user-r0sl/" target="_blank" rel="noreferrer">reported</a>
LRU Cache in the second of two 45 minute interviews (posted 16 December
2024), with a follow-up on building it from a linked list. Level 1 is that
question.</p>
<p>Morgan Stanley: LRU Cache (LeetCode 146) is fourteenth on Morgan
Stanley's all-time list in the <a href="https://github.com/liquidslr/leetcode-company-wise-problems" target="_blank" rel="noreferrer">liquidslr scrape of LeetCode's company tags</a> (October 2026), with no dated intern
report.</p>
`

export const microsoftLruTtlCache: Problem = {
  slug: 'microsoft-lru-ttl-cache',
  title: 'LRU Cache with TTL',
  difficulty: 'Medium',
  budgetMinutes: 40,
  companies: ['microsoft', 'doordash', 'intuit', 'linkedin', 'tesla', 'adobe', 'mongodb', 'servicenow', 'meta', 'morganstanley'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Design', 'Hash map', 'Linked list', 'Heap'],
  oopFocus: [
    'Pair a hash map with a recency order so get, put and evict are all O(1)',
    'Keep deadlines in a min-heap and drop stale heap entries lazily',
    'Make expiry happen before eviction, so a dead entry never costs a live one its place',
  ],
  summary:
    'An LRU cache with O(1) get and put, then entries that expire on a clock without taking space, then hit, miss, eviction and expiration counts plus a resize.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'LRU',
      goal: 'A hash map plus a recency order, O(1) per call',
      description: 'Get and put with least recently used eviction.',
      statement: `
<p>Implement the following methods in the <code>LRUCache</code> class:</p>
<ul>
  <li><code>LRUCache(int capacity)</code> creates an empty cache that holds at most <code>capacity</code> entries.</li>
  <li><code>int get(int key)</code> returns the value of <code>key</code>, or <code>-1</code> if it is not in the cache. A hit makes the key the most recently used.</li>
  <li><code>void put(int key, int value)</code> sets the value of <code>key</code> and makes it the most recently used. If the key is new and the cache is full, first evict the least recently used entry.</li>
</ul>
<ul>
  <li>Updating a key that is already in the cache never evicts anything.</li>
  <li>A miss does not change the order.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= capacity &lt;= 3000</code></li>
  <li><code>0 &lt;= key &lt;= 10<sup>4</sup></code></li>
  <li><code>0 &lt;= value &lt;= 10<sup>5</sup></code></li>
  <li>At most <code>4 * 10<sup>4</sup></code> calls per case.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case fills a cache of 3,000 and then
makes 37,000 more calls, with a 600 ms limit. Can you make both
<code>get</code> and <code>put</code> O(1)?</p>
`,
    },
    {
      level: 2,
      minutes: 25,
      title: 'Time to live',
      goal: 'Expire on a clock, expiry before eviction',
      description: 'Entries put with a TTL disappear when their time is up and stop taking space.',
      statement: `
<p>The cache now has a clock that starts at <code>0</code>. Add the following
methods:</p>
<ul>
  <li><code>void advance(int seconds)</code> moves the clock forward by <code>seconds</code>.</li>
  <li><code>void putWithTtl(int key, int value, int ttl)</code> works like <code>put</code>, and the entry expires <code>ttl</code> seconds from now.</li>
</ul>
<p>An entry put with a TTL at time <code>t</code> is <strong>live</strong>
while the clock is below <code>t + ttl</code>. It is <strong>expired</strong>
once the clock reaches <code>t + ttl</code>.</p>
<ul>
  <li>All level 1 rules still apply.</li>
  <li>An expired entry is gone. <code>get</code> returns <code>-1</code> for it, and it no longer counts against the capacity. So when a full cache holds an expired entry, a new put takes that space and evicts nothing live.</li>
  <li>A plain <code>put</code> stores an entry that never expires, even if the key had a TTL before.</li>
  <li><code>putWithTtl</code> on a key that is already in the cache replaces both the value and the deadline.</li>
  <li><code>get</code> makes the key the most recently used but does not change its deadline.</li>
  <li>An entry with a TTL can still be evicted as the least recently used before it expires.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The level 1 constraints hold.</li>
  <li><code>0 &lt;= seconds &lt;= 10<sup>4</sup></code>, <code>1 &lt;= ttl &lt;= 10<sup>4</sup></code></li>
</ul>
<p><strong>Follow-up:</strong> a hidden case keeps about 3,000 entries with
a TTL and makes 40,000 calls, with an 800 ms limit. Can you find the next
entry to expire in O(log n)?</p>
`,
    },
    {
      level: 3,
      minutes: 10,
      stretch: true,
      title: 'Stats and resize',
      goal: 'Count what the cache did, and change its size live',
      description: 'Report hits, misses, evictions and expirations, and resize the cache.',
      statement: `
<p>Add the following methods. All level 2 rules still apply.</p>
<ul>
  <li><code>int[] stats()</code> returns <code>[hits, misses, evictions, expirations]</code>, counted since the cache was created.
    <ul>
      <li>A <strong>hit</strong> is a <code>get</code> that returned a value. A <strong>miss</strong> is a <code>get</code> that returned <code>-1</code>.</li>
      <li>An <strong>eviction</strong> is a live entry removed to make room, by a put or by a resize.</li>
      <li>An <strong>expiration</strong> is an entry whose deadline the clock reached while it was still in the cache, whether or not it was read afterwards. An entry that was evicted, overwritten or given a new deadline first does not count.</li>
    </ul>
  </li>
  <li><code>int resize(int capacity)</code> sets a new capacity. If the cache holds more live entries than that, evict the least recently used ones until it fits. Return the number of entries evicted.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The level 2 constraints hold, and <code>1 &lt;= capacity &lt;= 3000</code> in <code>resize</code> too.</li>
</ul>
<p><strong>Follow-up:</strong> the counters show more misses than hits. What
would you measure next to decide between a bigger cache and a different
policy?</p>
`,
    },
  ],
  hints: [
    'A hash map gives O(1) lookup but no order. A doubly linked list gives O(1) move to front and remove from the back but no lookup. Use both: the map points at list nodes.',
    'In Python, OrderedDict is that pair already: move_to_end on a hit, popitem(last=False) to evict. In JavaScript a Map keeps insertion order, so delete and set a key to make it the newest, and keys().next() is the oldest. Say out loud that you would write the list by hand if asked.',
    'For TTLs, keep each key\'s deadline in a map and push (deadline, key) onto a min-heap. Before every call, pop the heap while its top deadline is at or below the clock.',
    'A popped heap entry may be stale: the key was put again with a new deadline, put without one, or evicted. Only expire it if the deadline map still holds that exact deadline for the key.',
    'Run the expiry step at the start of every call, including advance. Then expired entries are already gone when a put checks whether the cache is full, and the expiration count is the same no matter which call comes next.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Does updating a key count as a use?</strong> Yes. A put on an existing key makes it the most recent and evicts nothing.</li>
  <li><strong>Does a miss change the order?</strong> No. Only hits and puts do.</li>
  <li><strong>How is time given?</strong> Here by an explicit <code>advance</code>, so the tests are exact. In a real cache it is a clock read, and the same code works with <code>now()</code> in place of a counter.</li>
  <li><strong>Does a read extend the TTL?</strong> Not here. A sliding TTL that a read refreshes is a different, also common, policy. Ask.</li>
  <li><strong>Should an expired entry be evicted before a live one?</strong> Yes. It is already dead, so it should never cost a live entry its place.</li>
  <li><strong>Is it single threaded?</strong> For the code, yes. Expect the follow-up about threads anyway (below).</li>
</ul>

<h3>Level 1: a map and a recency list</h3>
<p>The interviewer usually wants to see the list built by hand at least
once. Sentinel head and tail nodes remove every edge case from insert and
unlink.</p>
<pre><code>class Node:
    def __init__(self, key=0, value=0):
        self.key, self.value = key, value
        self.prev = self.next = None

class LRUCache:
    def __init__(self, capacity):
        self.capacity = capacity
        self.nodes = {}                       # key -&gt; Node
        self.head, self.tail = Node(), Node() # head.next is the most recent
        self.head.next, self.tail.prev = self.tail, self.head

    def _unlink(self, node):
        node.prev.next, node.next.prev = node.next, node.prev

    def _push_front(self, node):
        node.prev, node.next = self.head, self.head.next
        self.head.next.prev = node
        self.head.next = node

    def get(self, key):
        node = self.nodes.get(key)
        if node is None:
            return -1
        self._unlink(node)
        self._push_front(node)
        return node.value

    def put(self, key, value):
        node = self.nodes.get(key)
        if node:
            node.value = value
            self._unlink(node)
        else:
            if len(self.nodes) == self.capacity:
                lru = self.tail.prev
                self._unlink(lru)
                del self.nodes[lru.key]       # why the node stores its key
            node = self.nodes[key] = Node(key, value)
        self._push_front(node)</code></pre>
<ul>
  <li>The node keeps its own key so an eviction, which starts from the list, can delete the map entry.</li>
  <li>In Python, <code>OrderedDict</code> does the same with <code>move_to_end</code> and <code>popitem(last=False)</code>. In JavaScript, a <code>Map</code> iterates in insertion order, so delete and set make a key the newest. The reference uses those.</li>
</ul>

<h3>Level 2: a deadline heap with lazy deletion</h3>
<p>Two maps and a heap: the entries in recency order, each key's current
deadline, and a min-heap of <code>(deadline, key)</code>. Every call starts by
expiring what is due:</p>
<pre><code>def _expire(self):
    while self.heap and self.heap[0][0] &lt;= self.now:
        deadline, key = heapq.heappop(self.heap)
        if self.deadline.get(key) == deadline:   # not stale
            del self.deadline[key]
            del self.entries[key]</code></pre>
<ul>
  <li>Removing an arbitrary item from a heap is O(n), so the heap is never cleaned when a key is put again or evicted. The deadline map is the truth, and a popped entry that disagrees with it is skipped.</li>
  <li>A plain <code>put</code> deletes the key's deadline, and an eviction deletes the evicted key's deadline. Both turn any heap entries for that key into stale ones.</li>
  <li>Expiring at the start of every call is what makes expiry come before eviction: by the time <code>put</code> asks whether the cache is full, the dead entries are gone.</li>
  <li>A simpler alternative is lazy expiry only: check the deadline on <code>get</code> and leave dead entries in place. It is fine for reads, but a full cache then evicts live entries while dead ones sit there, which this problem rules out.</li>
</ul>

<h3>Level 3: counters, and a resize that is just eviction</h3>
<p>Four counters bumped where things already happen. <code>resize</code>
expires first, then pops from the least recent end until the cache fits.
Because expiry runs before every call, the expiration count does not depend
on whether anyone read the dead key.</p>

<h3>Complexity</h3>
<p><code>get</code> and <code>put</code> are O(1) at level 1. With TTLs,
<code>putWithTtl</code> is O(log n) for the heap push, and the expiry step is
O(log n) per heap entry popped, each pushed once, so it is O(log n)
amortized per call. Memory is O(capacity) entries plus the heap, which can
hold stale entries: at most one per <code>putWithTtl</code> call.</p>

<h3>The concurrency follow-up</h3>
<p>The 2026 Azure Storage report asked this right after the code works, and
1point3acres tags the question with concurrency. Points worth making:</p>
<ul>
  <li><strong>A get is a write.</strong> It moves a node in the list, so a reader/writer lock with gets as readers is wrong. Two concurrent gets can corrupt the list.</li>
  <li><strong>One lock around every public method</strong> is correct and simple. Expiry runs inside it too. It serializes all calls, which is the honest first answer.</li>
  <li><strong>Lock striping:</strong> split the key space into N shards by hash, each its own LRU with capacity / N and its own lock. Throughput scales with N, at the cost of eviction being only approximately global LRU.</li>
  <li><strong>Cheaper recency:</strong> real caches avoid moving a node on every hit. They buffer hits and apply them in batches, or use CLOCK (a reference bit per entry and a sweeping hand), which approximates LRU with no list moves.</li>
  <li><strong>Expiry off the hot path:</strong> a background thread can pop the heap, but it must take the same lock, and <code>get</code> still has to check the deadline in case the thread is behind.</li>
</ul>

<h3>More misses than hits: size or policy?</h3>
<ul>
  <li>Split the misses. A cold miss is the first access to a key and no cache helps it. A capacity miss is a key that was evicted and asked for again. An expiry miss is a key whose TTL ran out.</li>
  <li>If capacity misses dominate, run the same trace against a larger simulated cache (or keep a ghost list of recently evicted keys, as ARC does). If the hit rate climbs with size, the cache is too small.</li>
  <li>If the hit rate stays flat with size, the access pattern defeats LRU: a scan that touches every key once flushes the hot set. A policy that weighs frequency (LFU, 2Q, ARC) fits better.</li>
  <li>If expiry misses dominate, the TTL is too short for how often keys are read.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Forgetting that <code>get</code> must move the key. The cache then evicts by insertion order, which is FIFO.</li>
  <li>Evicting on an update of an existing key in a full cache.</li>
  <li>Not storing the key in the list node, then having no way to remove the evicted entry from the map.</li>
  <li>Treating <code>0</code> as a miss, for example <code>return cache.get(key) or -1</code>.</li>
  <li>Expiring at <code>now &gt; deadline</code> instead of <code>now &gt;= deadline</code>. A one second TTL put at time 0 is gone at time 1.</li>
  <li>Expiring a key because of a stale heap entry after it was put again with a later deadline, or without one.</li>
  <li>Checking deadlines only in <code>get</code>, so a full cache evicts a live entry while an expired one still holds a slot.</li>
  <li>Counting an evicted entry as an expiration when its old deadline later passes.</li>
</ul>

<h3>Follow-ups</h3>
<ul>
  <li><strong>LFU instead of LRU.</strong> Keep a frequency per key and a recency list per frequency, plus the current minimum frequency. Still O(1) per call (LeetCode 460).</li>
  <li><strong>Size by bytes, not entries.</strong> Each entry carries a size, and a put evicts from the old end until the new entry fits. One big entry may evict many small ones, or be refused outright.</li>
  <li><strong>A cache in front of storage.</strong> Write-through updates the store on every put. Write-back marks entries dirty and writes them on eviction, which is faster and loses data on a crash unless there is a log.</li>
  <li><strong>Many machines.</strong> Shard keys across cache nodes with consistent hashing, so adding a node moves only about 1/N of the keys.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./microsoft-lru-ttl-cache.tests.json').then((module) => module.default as TestCase[]),
}
