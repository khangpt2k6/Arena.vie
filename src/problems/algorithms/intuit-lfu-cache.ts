import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './intuit-lfu-cache.leetcode.json'
import referenceJavaScript from './intuit-lfu-cache.reference.js?raw'
import referencePython from './intuit-lfu-cache.reference.py?raw'
import starterJavaScript from './intuit-lfu-cache.starter.js?raw'
import starterPython from './intuit-lfu-cache.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Implement an <code>LFUCache</code> class. The cache holds at most
<code>capacity</code> keys. When it is full, it evicts the key with the
lowest <strong>use count</strong>. If several keys tie on that count, it
evicts the one among them whose last use is the oldest.</p>
<ul>
  <li><code>LFUCache(int capacity)</code> creates an empty cache.</li>
  <li><code>int get(int key)</code> returns the value stored for <code>key</code>, or <code>-1</code> if it is not in the cache.</li>
  <li><code>void put(int key, int value)</code> sets the value for <code>key</code>. If the key is new and the cache is full, first evict one key by the rule above, then insert the new one.</li>
</ul>
<p>Use count rules:</p>
<ul>
  <li>A key's use count starts at 1 when it is inserted.</li>
  <li>A successful <code>get</code>, and a <code>put</code> on a key already present, each add 1 to that key's count and make it the most recent use.</li>
  <li>A <code>get</code> that misses changes nothing.</li>
  <li>An evicted key loses its count. If it is inserted again later, its count starts at 1.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The capacity is between 1 and 10,000.</li>
  <li>Keys are integers from 0 to 100,000 and values are integers from 0 to 10<sup>9</sup>.</li>
  <li>A test makes up to 200,000 calls in total.</li>
</ul>
<p><strong>Follow-up:</strong> finding the victim by scanning every key costs
O(capacity) per eviction, and a hidden case evicts 6,000 times from a cache
of 1,500. Can <code>get</code> and <code>put</code> both run in O(1)
average time?</p>
`

const source = `
<p>LeetCode 460, LFU Cache, as the second half of an LRU-then-LFU round.
PracHub lists
<a href="https://prachub.com/interview-questions/implement-lru-extend-to-lfu-analyze-complexity" target="_blank" rel="noreferrer">"Implement LRU, Extend to LFU, Analyze Complexity"</a>
as an Intuit Software Engineer technical screen dated 6 September 2025:
an LRU cache with O(1) <code>get</code> and <code>put</code>, then a
follow-up that turns it into an LFU cache, breaking ties by recency. The
<a href="https://www.1point3acres.com/interview/thread/1137403" target="_blank" rel="noreferrer">1point3acres summary</a>
of a full time Intuit SDE tech phone screen posted 17 July 2025 says the 75
minute round covered LRU and LFU caches and a discussion of AI
applications; its body is behind a login.</p>
<p>Both are full time reports. At intern level, a 2026 India campus intern
<a href="https://leetcode.com/discuss/post/8502025/intuit-swe-intern-2026-oncampus-intervie-keaj/" target="_blank" rel="noreferrer">wrote on LeetCode</a>
that their second technical interview was an LRU cache written from
scratch on Glider, main function included, followed by questions on
locking it for heavy traffic. The LRU half is on Arena already as LRU Cache with TTL
(<code>microsoft-lru-ttl-cache</code>); this page is the LFU half. The
statement and examples are LeetCode 460's task in our own words.</p>
<p>Morgan Stanley: a Technology Analyst (new grad, labelled US but in the
India test format) got LFU Cache in an interview round in July 2023
(<a href="https://leetcode.com/discuss/post/3925846/" target="_blank" rel="noreferrer">LeetCode Discuss</a>).
Full time, and a hard question for that loop.</p>
`

export const intuitLfuCache: Problem = {
  slug: 'intuit-lfu-cache',
  title: 'LFU Cache',
  difficulty: 'Hard',
  budgetMinutes: 50,
  companies: ['intuit', 'morganstanley'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Design', 'Hash map', 'Linked list', 'Cache'],
  oopFocus: [
    'Reuse the LRU structure as one recency list per use count',
    'Track the smallest count in use so eviction never searches',
    'Say exactly when that smallest count changes',
  ],
  summary:
    'A cache that evicts the least frequently used key, oldest first on a tie, with get and put in O(1): the LRU list once per use count.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [],
  hints: [
    'Start from LRU. There, one list ordered by last use answers "which key goes". Here the order is (use count, then last use).',
    'Group the keys by use count. Inside one count, the eviction order is plain LRU, so each count gets its own recency list.',
    'A use moves a key from the list for count c to the back of the list for count c + 1. With a hash map from key to its node, that is O(1).',
    'Keep low, the smallest count that has any key. Eviction takes the front of the list for low.',
    'low only changes in two places: when a use empties the list for low, low becomes low + 1; when a new key is inserted, low becomes 1.',
    'In Python an OrderedDict per count is a ready-made recency list (popitem(last=False) is the oldest). In JavaScript a Set iterates in insertion order, so delete then add moves a key to the back.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Does <code>put</code> on an existing key count as a use?</strong> Yes, in LeetCode 460 and here. Some interviewers say no. Ask.</li>
  <li><strong>Does a miss count?</strong> No. Nothing changes on a miss.</li>
  <li><strong>Tie on count?</strong> Evict the least recently used among them.</li>
  <li><strong>Capacity 0?</strong> LeetCode 460 once allowed it (every <code>put</code> is a no-op). Here capacity is at least 1, but the guard costs one line.</li>
  <li><strong>Evict before or after inserting?</strong> Before. Inserting first would let the new key, with count 1, be its own victim.</li>
</ul>

<h3>From LRU to LFU</h3>
<p>LRU keeps one doubly linked list ordered by last use, plus a hash map
from key to node. LFU orders by (count, last use). Split the one list into
one list per count: within a count, the order is LRU again.</p>
<pre><code>class LFUCache:
    def __init__(self, capacity):
        self.capacity = capacity
        self.values = {}                        # key -> value
        self.counts = {}                        # key -> uses
        self.buckets = defaultdict(OrderedDict) # uses -> keys, oldest first
        self.low = 0                            # smallest uses with a key

    def _touch(self, key):
        c = self.counts[key]
        del self.buckets[c][key]
        if not self.buckets[c]:
            del self.buckets[c]
            if self.low == c:
                self.low = c + 1
        self.counts[key] = c + 1
        self.buckets[c + 1][key] = None

    def get(self, key):
        if key not in self.values:
            return -1
        self._touch(key)
        return self.values[key]

    def put(self, key, value):
        if key in self.values:
            self.values[key] = value
            self._touch(key)
            return
        if len(self.values) == self.capacity:
            old, _ = self.buckets[self.low].popitem(last=False)
            if not self.buckets[self.low]:
                del self.buckets[self.low]
            del self.values[old], self.counts[old]
        self.values[key] = value
        self.counts[key] = 1
        self.buckets[1][key] = None
        self.low = 1</code></pre>

<h3>Why <code>low</code> is always right</h3>
<ul>
  <li>A use moves one key from <code>c</code> to <code>c + 1</code>. If that empties count <code>c</code> and <code>c</code> was the lowest, the new lowest is <code>c + 1</code>, because that key is now there. No other count can be lower.</li>
  <li>A new key has count 1, which is the lowest possible.</li>
  <li>Eviction happens just before a new key arrives, so <code>low</code> becomes 1 right after anyway. No search for the next lowest count is ever needed.</li>
</ul>

<h3>Writing the lists yourself</h3>
<p>If the interviewer bans <code>OrderedDict</code> or <code>LinkedHashMap</code>,
write one doubly linked list class with sentinel head and tail
(<code>append</code>, <code>remove(node)</code>, <code>pop_front</code>) and
keep a map from count to list and from key to node. It is the same class
you wrote for LRU, which is the point of the "extend it" framing: the
grader checks whether your LRU list survives the change unmodified.</p>

<h3>Complexity</h3>
<ul>
  <li><code>get</code>: O(1) average, a hash lookup plus one move between lists.</li>
  <li><code>put</code>: O(1) average, at most one eviction from the front of one list.</li>
  <li>Space O(capacity).</li>
</ul>
<p>A min-heap keyed by (count, last use) with lazy deletion is the common
middle ground: O(log n) per call, easy to explain, and fast enough for the
hidden cases.</p>

<h3>Common traps</h3>
<ul>
  <li>Updating the value on <code>put</code> without counting it as a use.</li>
  <li>Inserting the new key before evicting.</li>
  <li>Forgetting to reset <code>low</code> to 1 on insert, or to move it up when its list empties.</li>
  <li>A miss that still bumps a count or creates an entry.</li>
  <li>Scanning all keys for the minimum on every eviction: O(capacity), too slow on the hidden case.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Thread safety.</strong> The intern report was asked how to lock it for heavy traffic. One lock around <code>get</code> and <code>put</code> is correct and simple; both mutate shared lists, even <code>get</code>. Striping by key does not work cleanly, because eviction touches a global order.</li>
  <li><strong>Aging.</strong> A key hit a million times last week never leaves. Halve every count periodically, or count only within a time window (window TinyLFU).</li>
  <li><strong>Which policy when.</strong> LRU suits recency-heavy access, LFU suits a stable hot set, and scans flush an LRU cache but not an LFU one.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./intuit-lfu-cache.tests.json').then((module) => module.default as TestCase[]),
}
