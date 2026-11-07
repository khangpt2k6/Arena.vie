import type { Problem, TestCase } from '../types'
import referencePython from './date-range.reference.py?raw'
import runnerPython from './date-range.runner.py?raw'
import starterPython from './date-range.starter.py?raw'

const description = `
<h3>The idea</h3>
<p>Hotels, calendars and booking sites all work with spans of days: a stay from
day 3 to day 7, a sale from day 10 to day 20. You build a small
<code>DateRange</code> class for one span. It is a <strong>value
object</strong>: once made it never changes, and two ranges with the same days
are equal.</p>

<p>This problem has two parts, like the real interview. Part 1 is the range
itself. Part 2 is the follow-up the interviewer asks next, and it opens once
Part 1 passes.</p>

<pre><code>class DateRange:
    def __init__(self, start, end)
    @property
    def start(self) -&gt; int
    @property
    def end(self) -&gt; int
    def days(self) -&gt; int
    def contains(self, day) -&gt; bool
    def overlaps(self, other) -&gt; bool
    def touches(self, other) -&gt; bool
    def intersect(self, other) -&gt; DateRange | None
    def union(self, other) -&gt; DateRange | None
    def format(self) -&gt; str
    def __eq__(self, other) -&gt; bool
    def __hash__(self) -&gt; int</code></pre>

<h3>Half open ranges</h3>
<ul>
  <li>A day is an integer. Days can be negative.</li>
  <li>The range <code>[start, end)</code> holds every day <code>d</code> with <code>start &lt;= d &lt; end</code>. The end day is not in it, so <code>[3,7)</code> holds 3, 4, 5 and 6.</li>
  <li>A range always holds at least one day.</li>
  <li><code>[1,4)</code> and <code>[4,9)</code> share no day. One ends exactly where the other starts, and we say they <strong>touch</strong>.</li>
</ul>

<h3>Rules for every part</h3>
<ul>
  <li><code>start</code>, <code>end</code> and <code>day</code> are integers. <code>other</code> is always a <code>DateRange</code>.</li>
  <li>A method that makes a range returns a new <code>DateRange</code>. No method changes an existing range.</li>
  <li>The tests print ranges with <code>format()</code> and check the exact <code>ValueError</code> message.</li>
  <li>Methods that answer yes or no must return <code>True</code> or <code>False</code>, not some other truthy value.</li>
</ul>
`

export const dateRange: Problem = {
  slug: 'date-range',
  title: 'Half Open Date Range',
  difficulty: 'Easy',
  budgetMinutes: 25,
  category: 'classic',
  group: 'invariants',
  topics: ['Value object', 'Immutability', 'Intervals', 'Equality', 'Sorting'],
  oopFocus: [
    'Pick a representation that removes a whole class of off-by-one bugs',
    'Refuse an impossible state at construction',
    'Return new values instead of editing in place',
  ],
  summary:
    'Build an immutable half open range of days with overlap, intersect and union. Then merge a whole list of ranges into the fewest spans.',
  description,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'One range',
      goal: 'The value object and its comparisons',
      description: 'Build the range, compare two ranges, and make ranges work as dict keys.',
      statement: `
<h3>Part 1: one range</h3>
<p>Build the class, and the questions you can ask about one range or two.</p>

<h3>DateRange(start, end)</h3>
<p>Make the range <code>[start, end)</code>.</p>
<ul>
  <li>If <code>end &lt;= start</code>, raise <code>ValueError('end must be after start: &lt;start&gt;..&lt;end&gt;')</code>. For <code>DateRange(5, 4)</code> the message is <code>'end must be after start: 5..4'</code>.</li>
</ul>

<h3>Reading one range</h3>
<ul>
  <li><code>start</code> and <code>end</code> are read-only properties. Setting <code>start</code> on a range raises <code>AttributeError</code>, and the range keeps its bounds.</li>
  <li><code>days()</code> returns <code>end - start</code>.</li>
  <li><code>contains(day)</code> returns <code>True</code> when <code>start &lt;= day &lt; end</code>.</li>
  <li><code>format()</code> returns <code>'[start,end)'</code> with no spaces, for example <code>'[3,7)'</code> or <code>'[-5,-1)'</code>.</li>
</ul>

<h3>Comparing two ranges</h3>
<ul>
  <li><code>overlaps(other)</code>: <code>True</code> when they share at least one day, which is when <code>start &lt; other.end</code> and <code>other.start &lt; end</code>.</li>
  <li><code>touches(other)</code>: <code>True</code> when one ends exactly where the other starts: <code>end == other.start</code> or <code>other.end == start</code>. Order does not matter.</li>
  <li><code>intersect(other)</code>: the days in both, from the larger start to the smaller end. <code>None</code> if they do not overlap. Touching is not enough.</li>
  <li><code>union(other)</code>: one range from the smaller start to the larger end. <code>None</code> if they neither overlap nor touch, because one range cannot cover a gap. <code>[1,4)</code> and <code>[4,9)</code> give <code>[1,9)</code>. <code>[1,3)</code> and <code>[8,9)</code> give <code>None</code>.</li>
</ul>

<h3>Equality</h3>
<ul>
  <li>Two ranges are equal when their <code>start</code> and <code>end</code> are both equal. <code>!=</code> is the opposite of <code>==</code>.</li>
  <li>Comparing a range with something that is not a <code>DateRange</code> returns <code>False</code> and does not raise.</li>
  <li>Equal ranges have equal hashes, so they act as the same dict key. A range made by <code>intersect</code> or <code>union</code> is the same key as an equal range made by the constructor.</li>
</ul>

<h3>Example</h3>
<pre><code>a = DateRange(3, 7)
b = DateRange(5, 9)
a.start, a.end            # (3, 7)
a.days()                  # 4
a.format()                # '[3,7)'
a.contains(5)             # True
a.overlaps(b)             # True
a.touches(b)              # False
a.intersect(b).format()   # '[5,7)'
a.union(b).format()       # '[3,9)'
a == DateRange(3, 7)      # True</code></pre>
`,
    },
    {
      level: 2,
      minutes: 10,
      title: 'Merge a list',
      goal: 'merge_all',
      description: 'The follow-up: one more method that works on a whole list of ranges.',
      statement: `
<h3>Part 2: merge a list of ranges</h3>
<p>The interviewer's follow-up: "You have a list of bookings for one room. Many
of them overlap or sit back to back. Turn the list into the fewest ranges that
cover exactly the same days."</p>

<pre><code>@classmethod
def merge_all(cls, ranges) -&gt; list[DateRange]</code></pre>

<h3>What changes</h3>
<ul>
  <li><code>merge_all</code> is a class method, called as <code>DateRange.merge_all(ranges)</code>. <code>ranges</code> is a list of <code>DateRange</code> objects.</li>
  <li>Return the fewest ranges that hold exactly the days of the input, earliest first.</li>
  <li>Ranges that overlap or touch become one range. <code>[1,4)</code> and <code>[4,9)</code> become <code>[1,9)</code>.</li>
  <li>The input can be in any order, and can hold the same range more than once.</li>
  <li>An empty list returns <code>[]</code>.</li>
  <li>The input list and its ranges do not change.</li>
</ul>

<h3>Why this is harder</h3>
<p>Every Part 1 method looked at two ranges. Now there is a whole list, and
merging two ranges can make a bigger range that suddenly reaches a third one.
Comparing every range with every other range misses that, and it is slow. Sort
by start first. Then each range only has to be checked against the last range
you kept.</p>

<h3>Example</h3>
<pre><code>spans = [DateRange(20, 25), DateRange(1, 4), DateRange(22, 30),
         DateRange(4, 9), DateRange(40, 41)]
DateRange.merge_all(spans)   # [1,9), [20,30), [40,41)
spans[0].format()            # '[20,25)', the input is unchanged</code></pre>
`,
    },
  ],
  hints: [
    'Part 1: write overlaps as start < other.end and other.start < end. The < is strict, so ranges that only touch do not overlap.',
    'intersect is the larger start against the smaller end. If that leaves no days, return None before the constructor gets a chance to raise.',
    'union only needs the smaller start and the larger end, once you know the two ranges overlap or touch. Reuse overlaps and touches for that check.',
    'Whenever you define __eq__, define __hash__ too, from the same two numbers. Otherwise equal ranges are different dict keys.',
    'Part 2: sort the ranges by start. Walk them once and compare each one only with the last range you kept. If union gives a range, replace the last one with it. If it gives None, start a new one.',
  ],
  editorial: `
<h3>Part 1: half open does the work</h3>
<p>Half open is not a style choice. With <code>[start, end)</code> the length is
<code>end - start</code>, neighbours share an edge number, and no comparison
needs a <code>+1</code> or <code>-1</code>. With closed ranges every one of those
grows an off-by-one that someone eventually gets wrong.</p>

<pre><code>def overlaps(self, other):
    return self._start &lt; other.end and other.start &lt; self._end

def intersect(self, other):
    start = max(self._start, other.start)
    end = min(self._end, other.end)
    return DateRange(start, end) if start &lt; end else None</code></pre>

<ul>
  <li>Two half open spans share a day exactly when each starts before the other ends. It is symmetric, so <code>a.overlaps(b)</code> and <code>b.overlaps(a)</code> always agree.</li>
  <li>Use a strict <code>&lt;</code>. With <code>&lt;=</code>, <code>[1,4)</code> and <code>[4,9)</code> would overlap with no shared day.</li>
  <li>Do not list the six ways two ranges can sit next to each other. Two comparisons cover all of them.</li>
  <li><code>union</code> refuses a gap instead of widening across it. Widening would claim days that were in neither range.</li>
  <li>The constructor refuses an empty range, so no other method needs an "empty" special case.</li>
  <li>Immutable plus <code>__eq__</code> plus <code>__hash__</code> on the same two numbers is what lets a range be a dict key. A key whose hash could change would get lost in the dict.</li>
</ul>

<h3>Part 2: sort, then sweep</h3>
<pre><code>@classmethod
def merge_all(cls, ranges):
    ordered = sorted(ranges, key=lambda r: (r.start, r.end))
    merged = []
    for span in ordered:
        joined = merged[-1].union(span) if merged else None
        if joined is None:
            merged.append(cls(span.start, span.end))
        else:
            merged[-1] = joined
    return merged</code></pre>

<ul>
  <li>Sorting is what makes one look back enough. Once ranges come in start order, a range can only join the last one you kept. Without the sort, <code>[1,3)</code>, <code>[8,9)</code>, <code>[3,8)</code> stays as two ranges because the last piece links the first two after they were already compared.</li>
  <li><code>union</code> already says "overlap or touch, else None", so the merge rule is written once, in Part 1. Touching ranges join, which is right: <code>[1,4)</code> and <code>[4,9)</code> cover one unbroken stretch.</li>
  <li>The sort is O(n log n) and the sweep is O(n), so the sort is the whole cost.</li>
  <li>Sorting with <code>sorted</code> makes a new list, so the caller's list keeps its order.</li>
</ul>

<h3>What else they might ask</h3>
<ul>
  <li><strong>Subtract one range from another.</strong> The answer is 0, 1 or 2 pieces: what is left before the cut, and what is left after it.</li>
  <li><strong>Find the free days.</strong> Merge the bookings, then the gaps between the merged ranges are the free days.</li>
  <li><strong>Real dates.</strong> Swap day numbers for dates and every method stays the same. The interval logic never knew about calendars.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./date-range.tests.json').then((module) => module.default as TestCase[]),
}
