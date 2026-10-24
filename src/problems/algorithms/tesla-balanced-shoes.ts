import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './tesla-balanced-shoes.leetcode.json'
import referenceJavaScript from './tesla-balanced-shoes.reference.js?raw'
import referencePython from './tesla-balanced-shoes.reference.py?raw'
import starterJavaScript from './tesla-balanced-shoes.starter.js?raw'
import starterPython from './tesla-balanced-shoes.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Shoes come off a production line in a row, each one a left shoe
<code>'L'</code> or a right shoe <code>'R'</code>. Workers take shoes in
contiguous stretches of the row, and a worker only takes a stretch that holds
as many left shoes as right shoes. Each level adds one method to
<code>class Solution</code> in Python, or one function in JavaScript.</p>
<p>Level 1 is LeetCode 1221, Split a String in Balanced Strings, told as the
shoe line. Level 2 drops the rule that every shoe must be handed out.</p>
`

const source = `
<p>A
<a href="https://www.1point3acres.com/interview/thread/1118971" target="_blank" rel="noreferrer">1point3acres post</a>
of 20 March 2025 shared a Tesla intern online assessment. The post body is
locked, but 1point3acres lists two questions from it: this shoe question and
a URL normalizer. Its
<a href="https://www.1point3acres.com/interview/problems/5e1d0010-049d-468c-834c-11646a37e9d1" target="_blank" rel="noreferrer">Tesla problem page</a>
sums it up: a line of L and R shoes with equal counts, up to 100,000 long,
split into the most contiguous pieces with equal counts, every shoe used.
The samples on that page are hidden cases here; the visible samples are
new.</p>
<p>Level 2 is not from the report. It is the follow-up an interviewer can
reach for once level 1 is done in five minutes: what if the counts are not
equal and some shoes may be left over.</p>
`

export const teslaBalancedShoes: Problem = {
  slug: 'tesla-balanced-shoes',
  title: 'Balanced Shoe Line',
  difficulty: 'Easy',
  budgetMinutes: 20,
  companies: ['tesla'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Strings', 'Greedy', 'Prefix sums', 'Hash set'],
  oopFocus: [
    'Turn the string into a running balance, +1 for L and -1 for R',
    'A stretch is balanced exactly when the balance is the same at both of its ends',
    'Cut as early as you can: the earliest ending piece never costs you a later one',
  ],
  summary:
    'Split a row of left and right shoes into the most balanced pieces, first using every shoe, then allowing leftovers.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 10,
      title: 'Every shoe used',
      goal: 'One pass with a running balance',
      description: 'LeetCode 1221: the most balanced pieces that use every shoe.',
      statement: `
<p><code>s</code> is the row of shoes, and it holds as many
<code>'L'</code> as <code>'R'</code>. Cut it into contiguous pieces so that
every piece holds as many left shoes as right shoes, and every shoe is in
exactly one piece. Each piece goes to one worker.</p>
<p>Return the largest number of workers that can get a piece.</p>
<p>Write <code>maxWorkers(s)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>2 &lt;= s.length &lt;= 10<sup>5</sup></code></li>
  <li><code>s[i]</code> is <code>'L'</code> or <code>'R'</code>.</li>
  <li><code>s</code> holds as many <code>'L'</code> as <code>'R'</code>.</li>
</ul>
<p><strong>Follow-up:</strong> counting the shoes of every candidate piece
again is O(n<sup>2</sup>). Hidden cases have 20,000 shoes and a time limit.
Can you do it in one pass?</p>
`,
    },
    {
      level: 2,
      minutes: 10,
      title: 'Leftovers allowed',
      goal: 'Remember the balances seen since the last cut',
      description: 'The counts may differ now and shoes may stay in the bin.',
      statement: `
<p>Now <code>s</code> may hold any mix of <code>'L'</code> and
<code>'R'</code>, and not every shoe has to be handed out. Pick contiguous
pieces of the row that do not overlap, each holding as many left shoes as
right shoes. Shoes outside every piece stay in the bin.</p>
<p>Return the largest number of pieces you can pick. Return <code>0</code>
when no stretch is balanced.</p>
<p>Write <code>maxBalancedPieces(s)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= s.length &lt;= 10<sup>5</sup></code></li>
  <li><code>s[i]</code> is <code>'L'</code> or <code>'R'</code>.</li>
</ul>
<p><strong>Follow-up:</strong> a DP over every start and end is
O(n<sup>2</sup>). Can you keep it at O(n)?</p>
`,
    },
  ],
  hints: [
    'Level 1: keep balance = (left shoes so far) - (right shoes so far). A piece that starts right after the last cut is balanced when the balance is back to what it was at that cut.',
    'Every shoe is used, so each cut is at a point where the balance is 0. Count those points.',
    'Level 2: the piece between positions i and j is balanced when the balance at i equals the balance at j. Store the balances seen since the last cut in a set.',
    'When the current balance is already in the set, a balanced piece just ended. Take it, count it, and reset the set to hold only the current balance.',
    'Why is taking it at once safe? Among all pieces you could still take, the one that ends first leaves the most room for the rest. It is interval scheduling.',
  ],
  editorial: `
<h3>Clarify first</h3>
<ul>
  <li><strong>Must every shoe be used?</strong> At level 1 yes, and the counts are equal so it is always possible. At level 2 no.</li>
  <li><strong>Can a piece be split further?</strong> You choose the cuts. Two balanced pieces next to each other make a balanced piece, so more cuts is never worse, as long as each part stays balanced.</li>
  <li><strong>Does order inside a piece matter?</strong> No, only the counts. <code>RRLL</code> is as good as <code>LRLR</code>.</li>
</ul>

<h3>Level 1: count the zeros of the balance</h3>
<pre><code>def maxWorkers(self, s):
    balance = workers = 0
    for shoe in s:
        balance += 1 if shoe == 'L' else -1
        if balance == 0:
            workers += 1
    return workers</code></pre>
<p>Since every shoe is used, the pieces tile the row, and a cut can only sit
where the prefix holds as many L as R, which is where the balance is 0. Every
such point can be a cut: the stretch between two zeros is balanced. So the
answer is the number of zeros after the start. O(n) time, O(1) space.</p>

<h3>Level 2: earliest end first</h3>
<pre><code>def maxBalancedPieces(self, s):
    seen, balance, pieces = {0}, 0, 0
    for shoe in s:
        balance += 1 if shoe == 'L' else -1
        if balance in seen:
            pieces += 1
            seen = {balance}
        else:
            seen.add(balance)
    return pieces</code></pre>
<p>The stretch after position i up to position j is balanced when the
balance at i equals the balance at j. Walking left to right, the first time
the balance repeats a value seen since the last cut, the earliest ending
balanced piece has just closed. Taking it is safe by the usual exchange
argument for interval scheduling: any optimal answer can swap its first piece
for this one, which ends no later. Then forget everything before the cut.
O(n) time, and the set holds at most the balances since the last cut.</p>
<p>This is LeetCode 1546, Maximum Number of Non-Overlapping Subarrays With
Sum Equals Target, with L as +1, R as -1 and a target of 0.</p>

<h3>Common traps</h3>
<ul>
  <li>Level 1: counting pairs <code>LR</code> and <code>RL</code> next to each other. <code>LLRR</code> has one piece, not one pair plus leftovers.</li>
  <li>Level 1: counting the balance of 0 before the first shoe as a cut, which gives one worker too many.</li>
  <li>Level 2: forgetting to reset the set after a cut, which lets the next piece overlap the one you just took.</li>
  <li>Level 2: starting the set empty instead of with 0, which misses a piece that starts at the first shoe.</li>
</ul>

<h3>Follow-ups</h3>
<ul>
  <li><strong>Return the pieces, not the count.</strong> Remember the index of the last cut and record each [start, end].</li>
  <li><strong>Three kinds of shoe, or sizes.</strong> The balance becomes a tuple of counts relative to the first kind, and the same set works with tuples as keys.</li>
  <li><strong>The longest single balanced stretch.</strong> Store the first index of every balance in a map instead (LeetCode 525, Contiguous Array).</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./tesla-balanced-shoes.tests.json').then((module) => module.default as TestCase[]),
}
