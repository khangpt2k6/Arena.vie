import type { Problem, TestCase } from '../types'
import referencePython from './time-based-kv-store.reference.py?raw'
import runnerPython from './time-based-kv-store.runner.py?raw'
import starterPython from './time-based-kv-store.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Implement a key-value store that keeps every value a key has held, each
with the timestamp it was set at. The store can return the value a key had at
any timestamp.</p>

<p>Implement the following class:</p>

<pre><code>class TimeMap:
    def __init__(self)
    def set(self, key, value, timestamp) -&gt; None
    def get(self, key, timestamp) -&gt; str
    def latest(self, key) -&gt; str</code></pre>

<h3>Versions</h3>
<ul>
  <li>Each call to <code>set</code> stores one <strong>version</strong> of <code>key</code>: a value and the timestamp it was set at.</li>
  <li>A <code>set</code> never replaces or removes an earlier version. A key keeps every version it was given.</li>
  <li>Keys are independent. The versions of one key never affect another key.</li>
  <li>The empty string <code>""</code> means no value. It is never a stored value.</li>
</ul>

<h3>TimeMap()</h3>
<p>Create an empty store.</p>

<h3>TimeMap.set(key, value, timestamp)</h3>
<p>Store <code>value</code> as the version of <code>key</code> at <code>timestamp</code>. Return nothing.</p>
<p>Requirements:</p>
<ul>
  <li>The first <code>set</code> for a key creates it.</li>
  <li>The earlier versions of <code>key</code> stay readable with <code>get</code>.</li>
</ul>

<h3>TimeMap.get(key, timestamp)</h3>
<p>Return the value of the version of <code>key</code> with the largest timestamp that is less than or equal to <code>timestamp</code>.</p>
<p>Requirements:</p>
<ul>
  <li>When <code>timestamp</code> equals the timestamp of a version, return that version's value.</li>
  <li>When <code>timestamp</code> falls between two versions, return the value of the earlier one.</li>
  <li>When <code>timestamp</code> is after the newest version, return the newest value.</li>
  <li>Return <code>""</code> when <code>key</code> has never been set.</li>
  <li>Return <code>""</code> when every version of <code>key</code> has a timestamp greater than <code>timestamp</code>.</li>
  <li><code>get</code> does not change the store. Calls can ask for any timestamp, in any order.</li>
</ul>

<h3>TimeMap.latest(key)</h3>
<p>Return the value of the version of <code>key</code> with the largest timestamp.</p>
<p>Requirements:</p>
<ul>
  <li>Return <code>""</code> when <code>key</code> has never been set.</li>
  <li><code>latest</code> does not change the store.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li>Timestamps for one key arrive in strictly increasing order: every <code>set</code> on a key uses a larger timestamp than every earlier <code>set</code> on that key. <code>set</code> is never called in a way that breaks this.</li>
  <li>Timestamps of different keys have no order between them. A <code>set</code> on one key can use a smaller timestamp than an earlier <code>set</code> on another key.</li>
  <li>Timestamps are ints from <code>0</code> to <code>10^9</code>, in <code>set</code> and in <code>get</code>.</li>
  <li>Keys and values are non-empty strings with no spaces.</li>
  <li><code>set</code> runs in amortized O(1) time. <code>get</code> runs in O(log n) time, where n is the number of versions of <code>key</code>. <code>latest</code> runs in O(1) time.</li>
</ul>

<h3>Important</h3>
<ul>
  <li>The tests check the string returned by every <code>get</code> and <code>latest</code> call.</li>
  <li>No method raises.</li>
  <li><code>get</code> never returns a version set after <code>timestamp</code>. When <code>timestamp</code> falls between two versions, the answer is the earlier one, even when the later one is closer.</li>
  <li>A <code>get</code> that takes O(n) time per call does not meet the time limit above.</li>
</ul>

<h3>Example</h3>
<pre><code>store = TimeMap()
store.set('foo', 'bar', 1)
store.set('foo', 'bar2', 4)
store.get('foo', 1)   # 'bar'
store.get('foo', 3)   # 'bar'
store.get('foo', 5)   # 'bar2'
store.get('foo', 0)   # ''
store.latest('foo')   # 'bar2'</code></pre>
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
    'One lookup rule for the exact, between and before cases',
  ],
  summary:
    'Build a key-value store that keeps every version of a key and reads its value as of any timestamp, with a binary search over the history of each key.',
  source,
  description,
  levels: [],
  hints: [
    'Group the versions by key first. A dict from each key to its own versions keeps every timeline apart.',
    "Timestamps for one key arrive increasing, so appending keeps each key's versions sorted. No sorting step is needed.",
    'Sorted timestamps mean get can binary search. You want the last version at or before the query, not the first one at or after it.',
    'In Python, bisect_right(timestamps, t) returns how many timestamps are at or before t. Zero means there is no answer. Otherwise the answer sits one position to its left.',
  ],
  editorial: `
<h3>The guarantee picks the structure</h3>
<p>The constraint that timestamps for one key arrive strictly increasing is the
whole problem. It means an append keeps each key's versions sorted, so the store
never sorts anything, and a sorted list can be binary searched. A dict from key
to that key's versions gives O(1) to find the timeline and O(log n) to search it.</p>
<p>The reference keeps two parallel lists per key, timestamps and values. The
search runs on the timestamps alone and the value is read at the same position.
A list of <code>(timestamp, value)</code> pairs works too, but then the probe has
to be a pair as well, which is easy to get wrong.</p>

<h3>The lookup</h3>
<pre><code>position = bisect_right(timestamps, timestamp)
if position == 0:
    return ""                    # every version is after the query
return values[position - 1]      # the last version at or before it</code></pre>
<p><code>bisect_right</code> returns the number of timestamps that are at or before
the query. That one number covers every case: an exact match, a query between two
versions, a query after the newest and a query before the oldest. There is no
special case for any of them.</p>
<p>If you are asked to write the search by hand, keep the same meaning for the
loop: find the first timestamp strictly greater than the query, then step one
left.</p>
<pre><code>low, high = 0, len(timestamps)
while low &lt; high:
    mid = (low + high) // 2
    if timestamps[mid] &lt;= timestamp:
        low = mid + 1
    else:
        high = mid
# low is now what bisect_right returns</code></pre>

<h3>Common traps</h3>
<ul>
  <li>Using <code>bisect_left</code>. On an exact match it points at the matching version, so reading one to its left returns the version before it.</li>
  <li>Returning the nearest version in either direction. A version set after the query did not exist yet at that time.</li>
  <li>Scanning the list from the end. It is correct and simple, and it is O(n) per <code>get</code>.</li>
  <li>Treating the ordering as global. It holds per key only, so one sorted list for the whole store does not work.</li>
</ul>

<h3>Follow-ups</h3>
<ul>
  <li><strong>Timestamps out of order.</strong> Appending no longer keeps the list sorted. <code>insort</code> keeps it sorted at O(n) per <code>set</code>, and a balanced tree or skip list brings that back to O(log n).</li>
  <li><strong>Deletes.</strong> Store a tombstone version rather than removing history, so a read before the delete still sees the old value.</li>
  <li><strong>Memory.</strong> Keys with long histories can be compacted by dropping versions older than a retention window.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./time-based-kv-store.tests.json').then((module) => module.default as TestCase[]),
}
