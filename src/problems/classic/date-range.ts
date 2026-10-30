import type { Problem, TestCase } from '../types'
import referencePython from './date-range.reference.py?raw'
import runnerPython from './date-range.runner.py?raw'
import starterPython from './date-range.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>You are building an immutable value object for a span of days. Every operation returns a new range and leaves both operands unchanged.</p>

<p>Implement the following methods in the provided <code>DateRange</code> class:</p>

<pre><code>class DateRange:
    def __init__(self, start, end)
    @property
    def start(self) -&gt; int
    @property
    def end(self) -&gt; int
    def days(self) -&gt; int
    def contains(self, day) -&gt; bool
    def covers(self, other) -&gt; bool
    def overlaps(self, other) -&gt; bool
    def touches(self, other) -&gt; bool
    def intersect(self, other) -&gt; DateRange | None
    def union(self, other) -&gt; DateRange | None
    def difference(self, other) -&gt; list[DateRange]
    def shift(self, days) -&gt; DateRange
    @classmethod
    def merge_all(cls, ranges) -&gt; list[DateRange]
    def format(self) -&gt; str
    def __eq__(self, other) -&gt; bool
    def __hash__(self) -&gt; int</code></pre>

<h3>Ranges</h3>
<ul>
  <li>A day is an integer. Days can be negative.</li>
  <li>A <strong>range</strong> is half open: <code>[start, end)</code> holds every day <code>d</code> with <code>start &lt;= d &lt; end</code>. The end day is not included.</li>
  <li><code>[1,4)</code> and <code>[4,9)</code> share no day. They meet at day 4.</li>
  <li>A range always holds at least one day.</li>
</ul>

<h3>DateRange(start, end)</h3>
<p>Create the range <code>[start, end)</code>.</p>
<p>Requirements:</p>
<ul>
  <li>If <code>end &lt;= start</code>, raise <code>ValueError('end must be after start: &lt;start&gt;..&lt;end&gt;')</code>. For <code>DateRange(5, 4)</code> the message is <code>'end must be after start: 5..4'</code>.</li>
</ul>

<h3>start, end, days(), format()</h3>
<ul>
  <li><code>start</code> and <code>end</code> are read-only properties that return the bounds.</li>
  <li>Assigning to <code>start</code> on an instance raises <code>AttributeError</code>. The range keeps its bounds.</li>
  <li><code>days()</code> returns <code>end - start</code>.</li>
  <li><code>format()</code> returns <code>'[&lt;start&gt;,&lt;end&gt;)'</code> with no spaces, for example <code>'[3,7)'</code> or <code>'[-5,-1)'</code>.</li>
</ul>

<h3>DateRange.contains(day)</h3>
<p>Return <code>True</code> if <code>start &lt;= day &lt; end</code>, otherwise <code>False</code>.</p>

<h3>DateRange.covers(other)</h3>
<p>Return <code>True</code> if every day of <code>other</code> is in this range: <code>start &lt;= other.start</code> and <code>other.end &lt;= end</code>.</p>
<p>Requirements:</p>
<ul>
  <li>A range covers itself.</li>
  <li><code>a.covers(b)</code> and <code>b.covers(a)</code> can differ.</li>
</ul>

<h3>DateRange.overlaps(other)</h3>
<p>Return <code>True</code> if the two ranges share at least one day: <code>start &lt; other.end</code> and <code>other.start &lt; end</code>.</p>
<p>Requirements:</p>
<ul>
  <li><code>[1,4)</code> and <code>[4,9)</code> do not overlap.</li>
</ul>

<h3>DateRange.touches(other)</h3>
<p>Return <code>True</code> if one range ends exactly where the other starts: <code>end == other.start</code> or <code>other.end == start</code>.</p>
<p>Requirements:</p>
<ul>
  <li>Order does not matter. <code>[1,4)</code> touches <code>[4,9)</code>, and <code>[4,9)</code> touches <code>[1,4)</code>.</li>
</ul>

<h3>DateRange.intersect(other)</h3>
<p>Return the range of days shared by both ranges, from <code>max(start, other.start)</code> to <code>min(end, other.end)</code>.</p>
<p>Requirements:</p>
<ul>
  <li>Return <code>None</code> if the ranges do not overlap, including if they only touch.</li>
</ul>

<h3>DateRange.union(other)</h3>
<p>Return one range from <code>min(start, other.start)</code> to <code>max(end, other.end)</code>.</p>
<p>Requirements:</p>
<ul>
  <li>Return <code>None</code> if the ranges neither overlap nor touch. <code>[1,3)</code> and <code>[8,9)</code> give <code>None</code>.</li>
  <li>Touching ranges join: <code>[1,4)</code> and <code>[4,9)</code> give <code>[1,9)</code>.</li>
</ul>

<h3>DateRange.difference(other)</h3>
<p>Return the days of this range that are not in <code>other</code>, as a list of 0, 1 or 2 ranges, earliest first.</p>
<p>Requirements:</p>
<ul>
  <li>If the ranges do not overlap, return a list with one range equal to this one.</li>
  <li>If <code>other</code> covers this range, return <code>[]</code>.</li>
  <li><code>[1,10)</code> minus <code>[4,6)</code> is <code>[[1,4), [6,10)]</code>. <code>[1,10)</code> minus <code>[1,4)</code> is <code>[[4,10)]</code>.</li>
</ul>

<h3>DateRange.shift(days)</h3>
<p>Return <code>[start + days, end + days)</code>.</p>
<p>Requirements:</p>
<ul>
  <li><code>days</code> can be negative or 0. A shift by 0 returns a range equal to this one.</li>
</ul>

<h3>DateRange.merge_all(ranges)</h3>
<p>A class method, called as <code>DateRange.merge_all(ranges)</code>. Return the fewest ranges that hold exactly the days of the input, earliest first.</p>
<p>Requirements:</p>
<ul>
  <li>Ranges that overlap or touch are merged into one.</li>
  <li>The input can be in any order.</li>
  <li>An empty list returns <code>[]</code>.</li>
  <li>The input ranges are not changed.</li>
</ul>

<h3>Equality and hashing</h3>
<ul>
  <li>Two ranges are equal if both <code>start</code> and <code>end</code> are equal. <code>!=</code> is the opposite of <code>==</code>.</li>
  <li>Comparing a range with a value that is not a <code>DateRange</code> returns <code>False</code> and does not raise.</li>
  <li>Equal ranges have equal hashes, so they act as the same dictionary key. A range built by <code>shift</code>, <code>intersect</code> or <code>union</code> is the same key as an equal range built by the constructor.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li><code>start</code>, <code>end</code>, <code>day</code> and <code>days</code> are integers.</li>
  <li><code>other</code> is always a <code>DateRange</code> in <code>covers</code>, <code>overlaps</code>, <code>touches</code>, <code>intersect</code>, <code>union</code> and <code>difference</code>.</li>
  <li><code>ranges</code> is a list of <code>DateRange</code> objects.</li>
</ul>

<h3>Important</h3>
<p>The tests check the return value of every call, printed through <code>format()</code> for ranges, and the exact message of the <code>ValueError</code>. Boolean methods must return <code>True</code> or <code>False</code>, not another truthy value.</p>
<p>The end day is not in the range. <code>[3,7)</code> does not contain 7. Two ranges that meet at a day touch but do not overlap.</p>

<h3>Example</h3>
<pre><code>a = DateRange(3, 7)
b = DateRange(5, 9)
a.start, a.end               # (3, 7)
a.days()                     # 4
a.format()                   # '[3,7)'
a.contains(5)                # True
a.covers(b)                  # False
a.overlaps(b)                # True
a.touches(b)                 # False
a.intersect(b).format()      # '[5,7)'
a.union(b).format()          # '[3,9)'
a.difference(b)              # list of 1 range: [3,5)
a.shift(2).format()          # '[5,9)'
DateRange.merge_all([a, b])  # list of 1 range: [3,9)</code></pre>
`

export const dateRange: Problem = {
  slug: 'date-range',
  title: 'Half Open Date Range',
  difficulty: 'Easy',
  budgetMinutes: 25,
  category: 'classic',
  group: 'invariants',
  topics: ['Value object', 'Immutability', 'Intervals', 'Equality'],
  oopFocus: [
    'Pick a representation that removes a whole class of off-by-one bugs',
    'Refuse an impossible state at construction',
    'Return new values instead of editing in place',
  ],
  summary:
    'Build an immutable half-open day range with intersect, union, difference and a merge that folds a list into the fewest spans.',
  description,
  levels: [],
  hints: [
    'Write `overlaps` as `self.start < other.end and other.start < self.end`. Every other relation falls out of that one comparison pair.',
    '`intersect` is the max of the starts against the min of the ends. If that is empty, there is no intersection, and the constructor refusing empty ranges is what tells you.',
    '`difference` has at most two pieces: what sits before the cut and what sits after it. Ask each question separately rather than branching on the six possible arrangements.',
    'For `merge_all`, sort by start first. Once sorted you only ever have to compare against the last range you kept.',
    'Whenever you define `__eq__` you have to define `__hash__` too, or the value silently stops working as a dictionary key.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Half open or closed?</strong> Ask, and then argue for half-open. With <code>[start, end]</code> the length is <code>end - start + 1</code>, neighbours differ by one, and every comparison grows a <code>+1</code> or a <code>-1</code> that someone eventually gets wrong.</li>
  <li><strong>Can a range be empty?</strong> Not here. Say why: an empty range makes <code>contains</code> and <code>overlaps</code> answer nonsense, and every caller then needs a special case.</li>
  <li><strong>What should union do across a gap?</strong> Return nothing. The alternative, widening to cover the gap, silently claims days that were never in either range.</li>
  <li><strong>Are days dates?</strong> Not in this problem. Integer day numbers keep the interval algebra separate from calendars, which is the right seam: leap years and time zones belong to a different object.</li>
  <li><strong>Mutable or immutable?</strong> Immutable, and the reason is the same as for any value: a dictionary key has to hash the same every time it is asked.</li>
</ul>

<h3>What kind of problem is this</h3>
<ul>
  <li>A <strong>value object</strong> again, but this one earns its keep by choosing a representation. Half open is not a style preference, it is the decision that deletes a family of bugs.</li>
  <li>The operations are interval algebra: intersect, union, difference. They are the same shape as set operations, which is why they compose.</li>
  <li><code>merge_all</code> is the one piece of real algorithm: a sweep that needs the input sorted before the invariant holds.</li>
</ul>

<h3>One comparison pair does most of the work</h3>
<pre><code>def overlaps(self, other):
    return self._start &lt; other.end and other.start &lt; self._end</code></pre>
<ul>
  <li>Two half-open spans share a day exactly when each starts strictly before the other ends. That is the whole rule, and it is symmetric, so <code>a.overlaps(b)</code> and <code>b.overlaps(a)</code> agree by construction.</li>
  <li>Note the strict <code>&lt;</code>. With <code>&lt;=</code> the seam case <code>[1,4)</code> against <code>[4,9)</code> would report an overlap that shares no day.</li>
  <li>Enumerating the six ways two intervals can sit relative to each other is the trap. It is six branches to get wrong, and it says nothing about why.</li>
</ul>

<h3>Difference is two independent questions</h3>
<pre><code>if not self.overlaps(other):
    return [DateRange(self._start, self._end)]
pieces = []
if self._start &lt; other.start:
    pieces.append(DateRange(self._start, other.start))
if other.end &lt; self._end:
    pieces.append(DateRange(other.end, self._end))
return pieces</code></pre>
<ul>
  <li>Is there anything of mine before the cut? Is there anything after it? Two yes or no questions, and the answers give zero, one or two pieces without a single case analysis.</li>
  <li>Zero pieces means the other range swallowed this one whole. That is a real answer, and it is why the return type is a list rather than a range.</li>
  <li>The early return keeps the non overlapping case honest: it hands back an equal copy, not this same object, so nothing downstream can alias it.</li>
</ul>

<h3>The merge is a sweep</h3>
<pre><code>ordered = sorted(ranges, key=lambda r: (r.start, r.end))
merged = []
for span in ordered:
    if merged and (merged[-1].overlaps(span) or merged[-1].touches(span)):
        merged[-1] = merged[-1].union(span)
    else:
        merged.append(cls(span.start, span.end))</code></pre>
<ul>
  <li>Sorting first is what makes one backwards look enough. Without it you would have to compare every range against every other.</li>
  <li><code>touches</code> is in the condition on purpose. <code>[1,4)</code> and <code>[4,9)</code> cover a continuous stretch, so leaving them as two ranges would be a worse answer, not a safer one.</li>
  <li>It reuses <code>union</code> rather than reaching for the bounds. Every method that builds on the others is a method that cannot disagree with them.</li>
</ul>

<h3>Complexity</h3>
<ul>
  <li><code>contains</code>, <code>overlaps</code>, <code>touches</code>, <code>covers</code>, <code>intersect</code>, <code>union</code>, <code>shift</code>: O(1), two comparisons and at most one construction.</li>
  <li><code>difference</code>: O(1), and at most two objects out.</li>
  <li><code>merge_all</code>: O(n log n), which is the sort. The sweep after it is O(n), so the sort is the whole cost.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Using <code>&lt;=</code> in <code>overlaps</code>, so ranges that only touch report an overlap.</li>
  <li>Allowing an empty range, then having to special case it in every other method.</li>
  <li>Having <code>union</code> widen across a gap instead of reporting that it cannot.</li>
  <li>Forgetting that <code>merge_all</code> needs its input sorted, so an unsorted list merges only some of the ranges it should.</li>
  <li>Leaving <code>touches</code> out of the merge condition, so adjacent spans stay separate.</li>
  <li>Defining <code>__eq__</code> without <code>__hash__</code>, so the range cannot be a key.</li>
  <li>Returning <code>self</code> from <code>difference</code> or <code>shift</code>, which hands callers a shared reference to lean on.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>A set of ranges as its own type.</strong> <code>merge_all</code> is really a constructor for a normalised range set, which would then own union, intersection and difference over whole collections.</li>
  <li><strong>Real dates.</strong> Swapping day numbers for dates keeps every method the same, which is the point: the interval algebra never knew about calendars.</li>
  <li><strong>Open ended ranges.</strong> A booking with no end date needs <code>None</code> or an infinity sentinel, and every comparison has to stay total.</li>
  <li><strong>Finding gaps.</strong> The complement of a merged list inside a bounding range is the availability query a scheduler actually asks.</li>
  <li><strong>Interval trees.</strong> When you need to ask which of a million ranges overlap a query, O(n) per query stops being acceptable and the structure changes.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./date-range.tests.json').then((module) => module.default as TestCase[]),
}
