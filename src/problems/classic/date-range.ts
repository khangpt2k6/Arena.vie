import type { Problem, TestCase } from '../types'
import referencePython from './date-range.reference.py?raw'
import runnerPython from './date-range.runner.py?raw'
import starterPython from './date-range.starter.py?raw'

const description = `
<p>Design an immutable <code>DateRange</code> value object: a half open span of days, <code>[start, end)</code>. Every operation returns a new range and leaves both operands as they were.</p>
<p>Half open means the end day is not included, so <code>[1,4)</code> and <code>[4,9)</code> are neighbours that do not overlap. Ranges in this form tile a timeline with no gap and no double count at a seam.</p>

<p>Implement the <code>DateRange</code> class:</p>
<pre><code>DateRange(start: int, end: int)
start: int                                     # read only property
end: int                                       # read only property
def days(self) -> int
def contains(self, day: int) -> bool
def covers(self, other: DateRange) -> bool
def overlaps(self, other: DateRange) -> bool
def touches(self, other: DateRange) -> bool
def intersect(self, other: DateRange) -> DateRange | None
def union(self, other: DateRange) -> DateRange | None
def difference(self, other: DateRange) -> list[DateRange]
def shift(self, days: int) -> DateRange
def merge_all(cls, ranges: list[DateRange]) -> list[DateRange]   # classmethod
def format(self) -> str</code></pre>
<ul>
  <li><code>DateRange(start, end)</code> takes two whole day numbers. A day is a plain integer, not a date.</li>
  <li><code>start</code> and <code>end</code> are read only properties.</li>
  <li><code>days()</code> returns how many days the range holds.</li>
  <li><code>contains(day)</code> returns whether that day falls inside the range.</li>
  <li><code>covers(other)</code> returns whether this range wholly contains the other.</li>
  <li><code>overlaps(other)</code> returns whether the two share at least one day. Meeting at a seam is not sharing.</li>
  <li><code>touches(other)</code> returns whether the two meet exactly at a seam, in either order.</li>
  <li><code>intersect(other)</code> returns the shared span, or <code>None</code> when there is none.</li>
  <li><code>union(other)</code> returns one range covering both, or <code>None</code> when a gap separates them.</li>
  <li><code>difference(other)</code> returns what is left once the other is taken out: zero, one or two ranges.</li>
  <li><code>shift(days)</code> returns a range of the same length moved along the timeline.</li>
  <li><code>merge_all(ranges)</code> is a <code>classmethod</code>. It folds overlapping and touching ranges into the fewest ranges that cover the same days, earliest first.</li>
  <li><code>format()</code> returns the bounds in half open notation, such as <code>'[3,7)'</code>.</li>
  <li><code>__eq__</code> and <code>__hash__</code> make two ranges with the same bounds one value, so a range can be a dictionary key.</li>
</ul>

<h3>Union across a gap</h3>
<p><code>[1,3)</code> and <code>[8,9)</code> are five days apart. No single range covers both without also covering days that belong to neither, so <code>union</code> returns <code>None</code> rather than widening. <code>merge_all</code> is the method for a list that has gaps in it, and it returns several ranges.</p>

<h3>Validation</h3>
<ul>
  <li>An end at or before the start: <code>ValueError('end must be after start: 5..5')</code>. An empty range is never built.</li>
  <li>A start that is not a whole number: <code>ValueError('start must be a whole day')</code>, and the matching message for <code>end</code> and for the argument to <code>shift</code>.</li>
</ul>

<h3>Output format</h3>
<pre><code>format -> f'[{start},{end})'</code></pre>

<h3>Constraints</h3>
<ul>
  <li>Every number is an <code>int</code>. Days may be negative, and a range may sit entirely below zero.</li>
  <li>Comparing a range to something that is not a range returns <code>False</code> rather than raising.</li>
  <li>Writing to an instance after construction must not quietly succeed.</li>
  <li><code>merge_all</code> receives ranges in any order, and may receive an empty list.</li>
</ul>
`

export const dateRange: Problem = {
  slug: 'date-range',
  title: 'Half Open Date Range',
  difficulty: 'Easy',
  category: 'classic',
  group: 'invariants',
  topics: ['Value object', 'Immutability', 'Intervals', 'Equality'],
  oopFocus: [
    'Pick a representation that removes a whole class of off by one bugs',
    'Refuse an impossible state at construction',
    'Return new values instead of editing in place',
  ],
  summary:
    'Build an immutable half open day range with intersect, union, difference and a merge that folds a list into the fewest spans.',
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
  <li><strong>Half open or closed?</strong> Ask, and then argue for half open. With <code>[start, end]</code> the length is <code>end - start + 1</code>, neighbours differ by one, and every comparison grows a <code>+1</code> or a <code>-1</code> that someone eventually gets wrong.</li>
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
  <li>Two half open spans share a day exactly when each starts strictly before the other ends. That is the whole rule, and it is symmetric, so <code>a.overlaps(b)</code> and <code>b.overlaps(a)</code> agree by construction.</li>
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

<h3>Follow ups the interviewer will reach for</h3>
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
