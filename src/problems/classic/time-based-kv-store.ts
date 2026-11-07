import type { Problem, TestCase } from '../types'
import referencePython from './time-based-kv-store.reference.py?raw'
import runnerPython from './time-based-kv-store.runner.py?raw'
import starterPython from './time-based-kv-store.starter.py?raw'

const description = `
<h3>The idea</h3>
<p>A normal dict forgets the old value when you set a new one. This store
remembers. Every time you set a key, it keeps the value together with the time
it was set. Later you can ask "what was this key at time t?", the way you might
ask what a price was at 3pm yesterday.</p>

<p>This problem has two parts, like the real interview. Part 1 is the basic
store. Part 2 is the follow-up the interviewer asks next, and it opens once
Part 1 passes.</p>

<pre><code>class TimeMap:
    def __init__(self)
    def set(self, key, value, timestamp) -&gt; None
    def get(self, key, timestamp) -&gt; str
    def latest(self, key) -&gt; str</code></pre>

<h3>Versions</h3>
<ul>
  <li>Each <code>set</code> stores one <strong>version</strong> of a key: a value plus the time it was set.</li>
  <li>A new version never deletes an old one. Old versions stay readable.</li>
  <li>Keys are independent. One key's versions never affect another key.</li>
  <li>The empty string <code>""</code> means "no value". It is never stored as a value.</li>
</ul>

<h3>Rules for every part</h3>
<ul>
  <li>Timestamps are ints from <code>0</code> to <code>10^9</code>.</li>
  <li>Keys and values are non-empty strings with no spaces.</li>
  <li>No method raises.</li>
  <li><code>get</code> runs in O(log n) time, where n is the number of versions the key has. Walking through every version on each read is too slow.</li>
  <li><code>latest</code> runs in O(1) time.</li>
  <li>The tests check the string that every <code>get</code> and <code>latest</code> returns.</li>
</ul>
`

const source = `
<p>MongoDB asks it too.
<a href="https://prachub.com/interview-questions/timestamped-key-value-store-return-each-keys-latest-value-at-or-before-a-query-time" target="_blank" rel="noreferrer">PracHub</a>
lists a timestamped key-value store (the latest value at or before a time)
as a MongoDB onsite question from July 2026, tagged senior.</p>
`

export const timeBasedKvStore: Problem = {
  slug: 'time-based-kv-store',
  title: 'Time-Based Key-Value Store',
  difficulty: 'Medium',
  companies: ['mongodb'],
  budgetMinutes: 35,
  category: 'classic',
  group: 'modelling',
  topics: ['Binary search', 'Hash map', 'Versioned data'],
  oopFocus: [
    'Let an ordering guarantee pick the data structure',
    'Group state by key so each timeline stays separate',
    'Notice which assumption a follow-up breaks',
  ],
  summary:
    'Keep every version of a key and read its value at any time with a binary search, then keep it right when writes arrive late.',
  source,
  description,
  levels: [
    {
      level: 1,
      minutes: 20,
      title: 'Store and read versions',
      goal: 'set, get and latest',
      description: 'Save versions of a key and read the value it had at any time.',
      statement: `
<h3>Part 1: store and read versions</h3>
<p>Build the store. In this part, the writes to one key always arrive in time
order.</p>

<h3>TimeMap()</h3>
<p>Start an empty store.</p>

<h3>set(key, value, timestamp)</h3>
<p>Save <code>value</code> as the version of <code>key</code> at time
<code>timestamp</code>. Return nothing. The first <code>set</code> for a key
creates it.</p>

<h3>get(key, timestamp)</h3>
<p>Return the value <code>key</code> had at time <code>timestamp</code>. That is
the version with the largest timestamp that is still at or before
<code>timestamp</code>.</p>
<ul>
  <li>A version set exactly at <code>timestamp</code> counts.</li>
  <li>Between two versions, return the earlier one, even if the later one is closer. The later one did not exist yet.</li>
  <li>After the newest version, return the newest value.</li>
  <li>Return <code>""</code> if the key was never set, or if every version is after <code>timestamp</code>.</li>
  <li>Reading changes nothing. You can ask about any time, in any order.</li>
</ul>

<h3>latest(key)</h3>
<p>Return the value of the version with the largest timestamp. Return
<code>""</code> if the key was never set. Reading changes nothing.</p>

<h3>Part 1 rule</h3>
<ul>
  <li>For one key, every <code>set</code> uses a bigger timestamp than every earlier <code>set</code> on that key.</li>
  <li>Different keys have no order between them. A <code>set</code> on key <code>b</code> can use a smaller time than an earlier <code>set</code> on key <code>a</code>.</li>
</ul>

<h3>Example</h3>
<pre><code>store = TimeMap()
store.set('foo', 'bar', 1)
store.set('foo', 'bar2', 4)
store.get('foo', 1)   # 'bar'
store.get('foo', 3)   # 'bar', time 3 is between the two versions
store.get('foo', 5)   # 'bar2'
store.get('foo', 0)   # '', nothing was set yet at time 0
store.latest('foo')   # 'bar2'</code></pre>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'Late writes',
      goal: 'Writes to a key can arrive out of order',
      description: 'The follow-up: the same store, with one rule taken away.',
      statement: `
<h3>Part 2: late writes</h3>
<p>The interviewer's follow-up: "The writes come from many machines. A value set
at time 4 can reach the store after a value set at time 10. Does your store
still work?"</p>
<p>The methods stay the same. The Part 1 rule goes away.</p>

<h3>What changes</h3>
<ul>
  <li><code>set</code> on a key can now use any timestamp, even one smaller than earlier sets on that key. That is a late write. It still belongs at its own time, so <code>get</code> must find it there.</li>
  <li>If the key already has a version at exactly that timestamp, the new value replaces it. A key never holds two versions at one time.</li>
  <li><code>latest</code> still means the largest timestamp. That is no longer always the last <code>set</code> call.</li>
  <li><code>get</code> must still be O(log n). A <code>set</code> may now cost O(n), since a late version has to go in the middle.</li>
</ul>

<h3>Why this is harder</h3>
<p>Part 1 gets sorted versions for free. Writes arrive in time order, so
appending keeps each key's list sorted, binary search works, and the newest
version is always the last one. A late write breaks both. If you still append,
binary search runs on a list that is not sorted and returns wrong answers, and
<code>latest</code> returns the last write instead of the newest one.</p>

<h3>Example</h3>
<pre><code>store = TimeMap()
store.set('door', 'open', 10)
store.set('door', 'shut', 4)     # late: it happened at time 4
store.get('door', 6)             # 'shut'
store.get('door', 10)            # 'open'
store.latest('door')             # 'open', time 10 is still the newest
store.set('door', 'locked', 4)   # time 4 again, so it replaces 'shut'
store.get('door', 4)             # 'locked'</code></pre>
`,
    },
  ],
  hints: [
    'Part 1: group the versions by key first. A dict from each key to its own versions keeps every timeline apart.',
    "Timestamps for one key arrive increasing, so appending keeps each key's versions sorted. No sorting step is needed.",
    'Sorted timestamps mean get can binary search. You want the last version at or before the time, not the first one at or after it.',
    'In Python, bisect_right(timestamps, t) counts the timestamps at or before t. Zero means there is no answer. Otherwise the answer sits one position to its left.',
    'Part 2: appending no longer keeps the list sorted. Use bisect_left to find where the new timestamp belongs. If that slot already holds the same timestamp, replace the value. Otherwise insert there.',
  ],
  editorial: `
<h3>Part 1: the ordering picks the structure</h3>
<p>The rule that one key's timestamps arrive increasing is the whole problem. It
means an append keeps each key's versions sorted, so the store never sorts
anything, and a sorted list can be binary searched. A dict from key to that
key's versions gives O(1) to find the timeline and O(log n) to search it.</p>
<p>The reference keeps two parallel lists per key, timestamps and values. The
search runs on the timestamps alone and the value is read at the same position.
A list of <code>(timestamp, value)</code> pairs works too, but then the probe has
to be a pair as well, which is easy to get wrong.</p>

<pre><code>position = bisect_right(timestamps, timestamp)
if position == 0:
    return ""                    # every version is after the time asked
return values[position - 1]      # the last version at or before it</code></pre>
<p><code>bisect_right</code> returns how many timestamps are at or before the
time asked. That one number covers every case: an exact match, a time between
two versions, a time after the newest and a time before the oldest. None of
them needs its own branch.</p>
<p>If you are asked to write the search by hand, keep the same meaning: find the
first timestamp strictly greater than the time asked, then step one left.</p>
<pre><code>low, high = 0, len(timestamps)
while low &lt; high:
    mid = (low + high) // 2
    if timestamps[mid] &lt;= timestamp:
        low = mid + 1
    else:
        high = mid
# low is now what bisect_right returns</code></pre>

<p>The traps:</p>
<ul>
  <li>Using <code>bisect_left</code> for the read. On an exact match it points at the matching version, so one to its left is the version before it.</li>
  <li>Returning the nearest version in either direction. A version set after the time asked did not exist yet.</li>
  <li>Scanning the list from the end. It is correct and simple, and it is O(n) per <code>get</code>.</li>
  <li>Treating the ordering as global. It holds per key only, so one sorted list for the whole store does not work.</li>
</ul>

<h3>Part 2: put a late write where it belongs</h3>
<p>A late write breaks the one thing Part 1 relied on. Append a version at time 4
after one at time 10 and the list reads <code>[10, 4]</code>. Binary search on
that list is wrong, and <code>latest</code>, which reads the last element,
returns the time 4 value. The fix is to keep the list sorted on the way in.</p>

<pre><code>def set(self, key, value, timestamp):
    ...
    position = bisect_left(timestamps, timestamp)
    if position &lt; len(timestamps) and timestamps[position] == timestamp:
        values[position] = value          # same time: replace
        return
    timestamps.insert(position, timestamp)
    values.insert(position, value)</code></pre>

<ul>
  <li><code>bisect_left</code> finds where the timestamp belongs, and it lands on an equal timestamp if there is one. That is the replace check, for free.</li>
  <li>A write in time order lands at the end, so Part 1 traffic still costs O(1) amortized.</li>
  <li>A late write shifts everything after it. That is O(n), but it is one fast memory move, not a Python loop.</li>
  <li><code>get</code> and <code>latest</code> do not change at all. The list is sorted again, so the same binary search works and the newest version is still the last one. Only <code>set</code> changed, which is the point of the follow-up.</li>
</ul>

<p>Two other answers are worth naming. Sorting lazily (mark the key as dirty on a
late write, sort it on the next read) is good when writes come in big batches.
A balanced tree or a skip list, such as <code>SortedList</code> from the
<code>sortedcontainers</code> package, makes both writes and reads O(log n).</p>

<h3>What else they might ask</h3>
<ul>
  <li><strong>Deletes.</strong> Store a "deleted" version, often called a tombstone, rather than removing history. A read before the delete still sees the old value.</li>
  <li><strong>Memory.</strong> Keys with long histories can drop versions older than a retention window.</li>
  <li><strong>Range reads.</strong> Every version between two times is two binary searches and a slice.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./time-based-kv-store.tests.json').then((module) => module.default as TestCase[]),
}
