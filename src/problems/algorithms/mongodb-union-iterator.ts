import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './mongodb-union-iterator.leetcode.json'
import referenceJavaScript from './mongodb-union-iterator.reference.js?raw'
import referencePython from './mongodb-union-iterator.reference.py?raw'
import starterJavaScript from './mongodb-union-iterator.starter.js?raw'
import starterPython from './mongodb-union-iterator.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>The interviewer hands you a <code>ListIterator</code> class with two
methods, <code>hasNext()</code> and <code>next()</code>. Each one yields its
values in strictly increasing order, so it never repeats a value. Build an
iterator over the <strong>union</strong> of several of them: it yields every
value that any input holds, once, in strictly increasing order.</p>
<p>The point is to do it lazily. Do not copy the inputs into a list and sort
it. Read each input only through its <code>ListIterator</code>, and do a
small, fixed amount of work per call.</p>
<p>Each case is two lines: the operations, then their arguments. The judge
builds the object with the first one and calls the rest in order. The answer
is what each call returned, with <code>null</code> for the constructor. The
judge only calls <code>next()</code> when <code>hasNext()</code> would
return <code>true</code>.</p>
`

const source = `
<p>A MongoDB SDE-2 tech screen posted on
<a href="https://leetcode.com/discuss/post/7613725/tech-screen-sde-2-mongodb-by-thecodermon-50t9/" target="_blank" rel="noreferrer">LeetCode Discuss</a>
in February 2026 gives the question in full: a <code>ListIterator</code>
class, and a <code>UnionIterator</code> built from two of them whose
<code>next()</code> output is unique and strictly increasing, with
<code>hasNext()</code> and <code>next()</code> in O(1) time and space. The
inputs are strictly increasing. Its examples use integers and strings. Level
1 is that question.</p>
<p>It is the most reported MongoDB coding question of 2026. The
<a href="https://www.1point3acres.com/interview/company/mongodb" target="_blank" rel="noreferrer">1point3acres MongoDB list</a>
has full time phone screen threads titled after it in January, August and
October 2026 (their bodies are locked). The January title adds a version
with k iterators, which is level 2; the body is locked, so level 2 is
reconstructed from that title. InterviewDB's
<a href="https://www.interviewdb.io/question/mongodb" target="_blank" rel="noreferrer">MongoDB list</a>
has "Iterators" for phone screens and onsites, 6 reports, the last on 27
April 2026, and
<a href="https://prachub.com/interview-questions/implement-a-lazy-union-iterator-over-two-strictly-sorted-iterators" target="_blank" rel="noreferrer">PracHub</a>
lists it as a technical screen question from September 2026.</p>
<p>None of these reports is from an intern. A US intern candidate who got an
offer in early 2025
(<a href="https://www.glassdoor.com/Interview/MongoDB-Interview-E433703-RVW95360983.htm" target="_blank" rel="noreferrer">Glassdoor</a>)
describes a final with a 45 minute object oriented programming round next
to a LeetCode round and a behavioral one. A small class like this one fits that
round, so it is worth one timed pass.</p>
`

export const mongodbUnionIterator: Problem = {
  slug: 'mongodb-union-iterator',
  title: 'Union of Sorted Iterators',
  difficulty: 'Medium',
  budgetMinutes: 35,
  companies: ['mongodb'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Iterator', 'Two pointers', 'Heap', 'Design'],
  oopFocus: [
    'Read each input one value ahead so it can be compared before it is taken',
    'Keep hasNext() free of side effects so calling it twice changes nothing',
    'Replace two lookaheads with a heap of k lookaheads when the inputs multiply',
  ],
  summary:
    'Merge two strictly increasing iterators into one lazy iterator with no repeats, then k of them through a heap.',
  source,
  description,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'Two iterators',
      goal: 'One lookahead per input, O(1) per call',
      description: 'The union of two strictly increasing iterators, lazily.',
      statement: `
<p>Implement <code>UnionIterator</code>:</p>
<ul>
  <li>The constructor gets the lists as separate arguments, <code>UnionIterator(list1, list2)</code>. At this level there are always two. The starter wraps each one in a <code>ListIterator</code>; from then on, read the values only through those iterators.</li>
  <li><code>hasNext()</code> returns <code>true</code> if the union has a value that has not been returned yet.</li>
  <li><code>next()</code> returns the smallest value of the union not returned yet. A value that is in both inputs comes out once.</li>
</ul>
<p>Calling <code>hasNext()</code> twice in a row must not skip a value.
<code>hasNext()</code> and <code>next()</code> should each run in O(1)
time, and the object should use O(1) memory beyond the inputs.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>Each list is strictly increasing and holds 0 to 1,000 integers.</li>
  <li>Values fit in a 32 bit signed integer and may be negative.</li>
</ul>
<p><strong>Follow-up:</strong> the reported examples also merge lists of
strings. Does your code still work if the values are strings? It should, as
long as it never uses a number like <code>-1</code> or infinity to mean
"nothing left".</p>
`,
    },
    {
      level: 2,
      minutes: 20,
      title: 'k iterators',
      goal: 'A heap of lookaheads, O(log k) per call',
      description: 'The same iterator over any number of inputs.',
      statement: `
<p>The same <code>UnionIterator</code> now gets <em>k</em> lists instead of
two, each as its own constructor argument:
<code>UnionIterator(*lists)</code> in Python,
<code>new UnionIterator(...lists)</code> in JavaScript.</p>
<ul>
  <li><em>k</em> may be 0, 1, 2 or thousands, and any of the lists may be empty.</li>
  <li><code>hasNext()</code> and <code>next()</code> work as at level 1: every value of every input, once, in strictly increasing order.</li>
</ul>
<p>Comparing the next value of all <em>k</em> inputs on every call costs
O(k) per call. Aim for O(log k) per call and O(k) memory.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>0 &lt;= k &lt;= 2,000</code></li>
  <li>Each list is strictly increasing. The lists hold at most 6,000 values in total.</li>
  <li>A hidden case has 2,000 lists and 2,500 calls to <code>next()</code> with a tight time limit.</li>
</ul>
`,
    },
  ],
  hints: [
    'You cannot look at the next value of a ListIterator without taking it. So take it early: keep one value read ahead from each input, plus a flag for "this input is used up".',
    'hasNext() is true while at least one lookahead holds a value. It reads state and changes nothing, so calling it twice is safe.',
    'next(): compare the two lookaheads. Return the smaller one and refill that side from its iterator. If they are equal, return the value once and refill both sides.',
    'A side that is used up must never win the comparison. Check the flag before comparing values rather than storing a sentinel value.',
    'Level 2: k lookaheads, and you need the smallest one on every call. That is a min-heap of (value, input index) pairs.',
    'Pop the smallest, refill from its input, then keep popping while the top of the heap holds the same value, refilling each input you pop. Every input is strictly increasing, so all copies of a value are at the top together.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Can an input repeat a value?</strong> No, each one is strictly increasing. Ask, because if they could, you would also have to skip repeats inside one input.</li>
  <li><strong>What does <code>next()</code> do when nothing is left?</strong> Here it is never called then. In the real round, say what you would do: throw, the way <code>ListIterator</code> does.</li>
  <li><strong>May I copy the inputs?</strong> No. The question asks for O(1) time and space per call. Merging everything into a list in the constructor gives the right output and misses the point of the question.</li>
  <li><strong>What type are the values?</strong> The report's examples merge integers and then strings. Anything that compares with <code>&lt;</code> works if you never invent a sentinel value.</li>
</ul>

<h3>Level 1: one value read ahead per input</h3>
<p><code>ListIterator</code> has no <code>peek()</code>, so the only way to
compare the next values of both inputs is to take them early and hold
them. Wrap each input in a small lookahead: the value taken, and whether
the input ran out.</p>
<pre><code>class Lookahead:
    def __init__(self, source):
        self._source = source
        self.empty = False
        self.advance()

    def advance(self):
        if self._source.hasNext():
            self.value = self._source.next()
        else:
            self.empty = True

def hasNext(self):
    return not (self.first.empty and self.second.empty)

def next(self):
    a, b = self.first, self.second
    if b.empty or (not a.empty and a.value &lt; b.value):
        value = a.value; a.advance()
    elif a.empty or b.value &lt; a.value:
        value = b.value; b.advance()
    else:                       # equal: return once, move both
        value = a.value; a.advance(); b.advance()
    return value</code></pre>
<p>Here <code>self.first</code> and <code>self.second</code> are the two
lookaheads built in the constructor. Both calls are O(1) and the object
holds two values. The inputs are
strictly increasing, so once a value is returned, everything still ahead
on both sides is larger. No set of "already returned" values is needed.</p>
<p>Reading ahead is also what makes <code>hasNext()</code> honest. A version
that advances inside <code>hasNext()</code> breaks when it is called twice
in a row, and the interviewer will try exactly that.</p>

<h3>Level 2: a heap of lookaheads</h3>
<p>With <em>k</em> inputs, the smallest lookahead is the minimum of
<em>k</em> values, which a min-heap gives in O(log k) per change.</p>
<pre><code>def __init__(self, *lists):
    self._iterators = [ListIterator(values) for values in lists]
    self._heap = []
    for index, source in enumerate(self._iterators):
        if source.hasNext():
            heapq.heappush(self._heap, (source.next(), index))

def next(self):
    value, index = heapq.heappop(self._heap)
    self._refill(index)
    while self._heap and self._heap[0][0] == value:
        _, other = heapq.heappop(self._heap)
        self._refill(other)
    return value</code></pre>
<p>The input index in the tuple breaks ties, so the heap never has to
compare two iterators. Each value of each input goes into the heap once and
comes out once, so reading everything costs O(N log k) for N values, and
the heap holds at most k entries.</p>
<p>This is the merge step of LeetCode 23, Merge k Sorted Lists, with the
duplicates dropped. It also answers the k iterator follow-up from the 2026
reports.</p>

<h3>Complexity</h3>
<ul>
  <li>Level 1: <code>hasNext()</code> and <code>next()</code> O(1) time, O(1) extra memory.</li>
  <li>Level 2: <code>hasNext()</code> O(1). <code>next()</code> O(log k) amortized, since a value held by several inputs pops several entries, but each entry is popped once. O(k) memory.</li>
</ul>

<h3>Where this shows up in MongoDB</h3>
<p>An <code>$or</code> query whose branches each use an index produces one
sorted stream per branch, and the query layer merges them without
duplicates (the <code>SORT_MERGE</code> and <code>OR</code> stages in
<code>explain()</code> output). The WiredTiger storage engine also hands out
data through cursors that step with <code>next()</code> and
<code>prev()</code>, which is why the question is phrased with an iterator
and not an array.</p>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Intersection instead of union.</strong> Advance whichever lookahead is smaller until both are equal, then return that value. See Intersect Two Arrays, Then k Sorted Lists, level 3, for k inputs.</li>
  <li><strong>Inputs that may repeat values.</strong> Remember the last value returned and skip anything equal to it.</li>
  <li><strong>Add <code>peek()</code>.</strong> Free once you read ahead: return the value <code>next()</code> would return, without moving.</li>
  <li><strong>Thread safety.</strong> Two threads calling <code>next()</code> at once can return the same value. Guard <code>next()</code> with a lock, or hand each thread its own iterator. MongoDB loops lean on concurrency, so expect this question.</li>
  <li><strong>Iterate over a Python generator.</strong> <code>heapq.merge(*iterables)</code> is the library version of level 2, minus the deduplication.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Advancing an input inside <code>hasNext()</code>, which loses a value when it is called twice.</li>
  <li>Using <code>-1</code>, <code>0</code> or <code>float('inf')</code> as "this input is empty". The values can be negative, and the report's second example merges strings.</li>
  <li>On equal values, returning one and leaving the other in its lookahead, which returns the value twice.</li>
  <li>Level 2: pushing <code>(value, iterator)</code> into the heap. Two equal values then compare the iterators, which raises a <code>TypeError</code> in Python.</li>
  <li>Level 2: scanning all k lookaheads on every call, O(k) per call. It times out on the hidden case with 2,000 inputs.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./mongodb-union-iterator.tests.json').then((module) => module.default as TestCase[]),
}
