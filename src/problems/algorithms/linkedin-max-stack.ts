import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './linkedin-max-stack.leetcode.json'
import referenceJavaScript from './linkedin-max-stack.reference.js?raw'
import referencePython from './linkedin-max-stack.reference.py?raw'
import starterJavaScript from './linkedin-max-stack.starter.js?raw'
import starterPython from './linkedin-max-stack.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Build a stack that always knows its largest value (level 1), then one that
can also remove that largest value from wherever it sits (level 2). This is
LeetCode 716, Max Stack, split at the method that makes it hard.</p>
<p>It is a design problem: one class, <code>MaxStack</code>, that the judge
builds and then calls in sequence. Each case is two lines, the operations and
then their arguments. The answer is what each call returned, with
<code>null</code> for the constructor and for <code>push</code>.</p>
`

const source = `
<p>Max Stack is number 2 on LinkedIn's 30 day tagged list in the
<a href="https://github.com/liquidslr/leetcode-company-wise-problems/tree/main/LinkedIn" target="_blank" rel="noreferrer">liquidslr company-wise lists</a>,
and the
<a href="https://www.1point3acres.com/interview/company/linkedin" target="_blank" rel="noreferrer">1point3acres LinkedIn bank</a>
has 4 SWE sources from November 2025 to 17 October 2026, in phone screens
and onsites. On LeetCode Discuss, an
<a href="https://leetcode.com/discuss/post/7418491/linkedin-ic2-systems-infra-interview-pro-qjjd/" target="_blank" rel="noreferrer">IC2 Systems Infra candidate in the US</a>
(December 2025) got Max Stack in the second coding round, then how to make it
safe for multithreaded use. A
<a href="https://leetcode.com/discuss/post/7375529/linkedin-swe-infra-decision-pending-by-s-uq0q/" target="_blank" rel="noreferrer">SWE Infra candidate</a>
(November 2025, offer) and an
<a href="https://leetcode.com/discuss/post/7602797/linkedin-sse-infrastructure-team-rejecte-k2qz/" target="_blank" rel="noreferrer">SSE Infrastructure candidate</a>
(February 2026) had it in onsite coding. A
<a href="https://leetcode.com/discuss/post/7368132/staff-software-engineer-linkedin-us-by-t-q07b/" target="_blank" rel="noreferrer">staff candidate</a>
(November 2025) was asked for every function in O(1) or O(log n) worst case,
and a
<a href="https://leetcode.com/discuss/post/7553995/linkedin-phone-screening-rejected-by-san-ik09/" target="_blank" rel="noreferrer">staff phone screen</a>
(February 2026) was turned down even with working optimal code, and the
feedback was that the candidate never wrote down the invariant the algorithm
relies on.</p>
<p>These are IC2 to staff loops, mostly infrastructure; no intern report names
the question, and it is a LeetCode Hard. Level 1, the stack without
its hardest method, is this version's lead-in, the way interviewers usually
open it.</p>
`

export const linkedinMaxStack: Problem = {
  slug: 'linkedin-max-stack',
  title: 'Max Stack',
  difficulty: 'Hard',
  budgetMinutes: 45,
  companies: ['linkedin'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Stack', 'Heap', 'Design', 'Lazy deletion'],
  oopFocus: [
    'Keep a second stack of running maxima so peekMax never searches',
    'Hold one set of entries in two orders and keep them consistent',
    'Delete lazily: mark an entry dead and skip it when it reaches a top',
  ],
  summary:
    'A stack with peekMax in O(1) using a stack of running maxima, then popMax, removing the topmost largest value, with a heap and lazy deletion so every call is O(log n).',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'Peek at the max',
      goal: 'A running maximum next to every value',
      description: 'push, pop, top and peekMax, with no searching.',
      statement: `
<p>Write a class <code>MaxStack</code> with these methods:</p>
<ul>
  <li><code>MaxStack()</code> creates it with nothing on it.</li>
  <li><code>void push(int x)</code> puts <code>x</code> on top.</li>
  <li><code>int pop()</code> takes the top value off and gives it back.</li>
  <li><code>int top()</code> gives back the top value and leaves it in place.</li>
  <li><code>int peekMax()</code> gives back the largest value anywhere on the stack and leaves it in place.</li>
</ul>
<p>The judge never calls <code>pop</code>, <code>top</code> or
<code>peekMax</code> while the stack is empty.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>-10<sup>7</sup> &lt;= x &lt;= 10<sup>7</sup></code></li>
  <li>At most 10<sup>5</sup> calls in the real problem; the hidden cases here have up to 1,500.</li>
</ul>
<p><strong>Follow-up:</strong> scanning the stack in <code>peekMax</code>
is O(n) per call. The hidden cases here are small enough that the judge will
not catch it, but the interviewer will. Can <code>push</code>,
<code>pop</code>, <code>top</code> and <code>peekMax</code> all be O(1)?</p>
`,
    },
    {
      level: 2,
      minutes: 30,
      title: 'Pop the max',
      goal: 'Two orders over the same values, deleted lazily',
      description: 'LeetCode 716: also remove the largest value from the middle.',
      statement: `
<p>Add one method:</p>
<ul>
  <li><code>int popMax()</code> takes the largest value off the stack, wherever it sits, and gives it back. When that value is on the stack more than once, take the copy nearest the top and leave the rest.</li>
</ul>
<p>Everything else stays in its order. The judge never calls
<code>popMax</code> on an empty stack.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The level 1 constraints hold.</li>
</ul>
<p><strong>Follow-up:</strong> the level 1 stack of running maxima cannot
lose a value from the middle without rebuilding, and finding and deleting the
max in a list is O(n). The judge does not time this level, so hold yourself
to the interview target: can <code>top</code> stay O(1) and
<code>push</code>, <code>pop</code>, <code>peekMax</code> and
<code>popMax</code> be O(log n)?</p>
`,
    },
  ],
  hints: [
    'Level 1: next to every value, store the largest value at or below it. That is one more stack, pushed and popped together with the first.',
    'peekMax is then the top of the second stack, and pop needs no extra work because the maximum below is already stored.',
    'Level 2: you need the values in two orders at once, push order for pop and top, value order for peekMax and popMax.',
    'Give every pushed value an id that increases. Among equal values the larger id is closer to the top, so order the heap by value, then by id.',
    'Removing from the middle of a heap or a stack is the slow part. Do not: record the id as removed, and skip removed ids when they come to the top of the other structure.',
    'With a balanced tree (TreeMap in Java) and a doubly linked list you can delete for real instead. Either is accepted.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Which max does popMax take when there are ties?</strong> The one closest to the top. Ask: it changes which entry you remove.</li>
  <li><strong>Calls on an empty stack?</strong> Not here. Say what you would do: raise, or return a sentinel.</li>
  <li><strong>Which complexity?</strong> LeetCode asks O(1) for top and O(log n) for the rest. One staff report was asked for worst case, not amortised, which rules out the lazy heap below and needs the tree.</li>
  <li><strong>Threads?</strong> One report's follow-up. Both structures must change together, so one lock around every method is the honest answer; a reader-writer lock lets <code>top</code> and <code>peekMax</code> run together.</li>
</ul>

<h3>Level 1: a stack of running maxima</h3>
<pre><code>class MaxStack:
    def __init__(self):
        self.values, self.maxes = [], []

    def push(self, x):
        self.values.append(x)
        self.maxes.append(x if not self.maxes else max(x, self.maxes[-1]))

    def pop(self):
        self.maxes.pop()
        return self.values.pop()

    def top(self):
        return self.values[-1]

    def peekMax(self):
        return self.maxes[-1]</code></pre>
<p>The invariant: <code>maxes[i]</code> is the largest of
<code>values[0..i]</code>. Push keeps it, pop keeps it. Write that sentence
down in the interview: one staff candidate lost the round for leaving the
invariant out.</p>

<h3>Level 2: a heap next to the stack, with lazy deletion</h3>
<p>The running maxima break as soon as a value leaves from the middle. Keep
two views of the same entries instead: the stack in push order, and a max
heap by value, then by id, so the newest of equal values comes first. Every
entry is in both.</p>
<pre><code>def push(self, x):
    self.stack.append((x, self.next_id))
    heappush(self.heap, (-x, -self.next_id))
    self.next_id += 1

def popMax(self):
    self._clean_heap()                       # drop entries already popped
    neg_x, neg_id = heappop(self.heap)
    self.dead.add(-neg_id)                   # still in the stack: skip it later
    return -neg_x

def pop(self):
    self._clean_stack()                      # drop entries already popMax'd
    x, ident = self.stack.pop()
    self.dead.add(ident)                     # still in the heap: skip it later
    return x

def _clean_stack(self):
    while self.stack[-1][1] in self.dead:
        self.dead.discard(self.stack.pop()[1])</code></pre>
<p>The invariant: an entry is live exactly when its id is not in
<code>dead</code>, and the top of each structure is cleaned before it is
read. Every entry is pushed once and thrown away once from each structure, so
the cleaning is O(log n) amortised per call. <code>dead</code> never holds
more ids than there are entries.</p>

<h3>The deletion that is not lazy</h3>
<p>In Java the standard answer is a doubly linked list for the stack plus a
<code>TreeMap&lt;Integer, List&lt;Node&gt;&gt;</code> from value to the list
nodes holding it. <code>popMax</code> takes the last node of the largest key
and unlinks it from the list in O(1); the tree update is O(log n), worst
case. Python and JavaScript have no sorted map built in, so the heap version
is the usual choice there. Name the trade-off.</p>

<h3>Complexity</h3>
<ul>
  <li>Level 1: O(1) for every method, O(n) space.</li>
  <li>Level 2, heap: <code>push</code>, <code>pop</code>, <code>peekMax</code>, <code>popMax</code> O(log n) amortised; <code>top</code> O(1) amortised. O(n) space.</li>
  <li>Level 2, tree and list: O(log n) worst case, <code>top</code> O(1).</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Level 1: storing only the single current max. Popping it leaves no way to know the next one.</li>
  <li>Level 2: breaking ties by the oldest entry, so <code>popMax</code> removes a lower copy of the max and the order of the rest changes.</li>
  <li>Level 2: popping from one structure and forgetting to mark the entry for the other, so a value comes back from the dead.</li>
  <li>Level 2: comparing values to recognise dead entries. Equal values are different entries; use ids.</li>
  <li>JavaScript: no heap in the language. Write the sift up and sift down, about 25 lines, and test them on their own first.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./linkedin-max-stack.tests.json').then((module) => module.default as TestCase[]),
}
