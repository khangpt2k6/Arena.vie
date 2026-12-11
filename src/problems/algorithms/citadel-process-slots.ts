import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './citadel-process-slots.leetcode.json'
import referenceJavaScript from './citadel-process-slots.reference.js?raw'
import referencePython from './citadel-process-slots.reference.py?raw'
import starterJavaScript from './citadel-process-slots.starter.js?raw'
import starterPython from './citadel-process-slots.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>A scheduler has <code>nProcesses</code> processes that never finish and
<code>nIntervals</code> time slots, one after another. Every slot is given
to exactly one process.</p>
<p>So that no process waits forever behind another, one rule holds: a
process may not hold two slots in a row. It may come back later, after some
other process has had a slot. A process does not have to get a slot at
all.</p>
<p>Implement <code>countSchedules(nProcesses, nIntervals)</code>. Return the
number of different ways to fill all the slots, modulo
<code>10<sup>9</sup> + 7</code>. Two ways are different when some slot goes
to a different process.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= nProcesses &lt;= 10<sup>9</sup></code></li>
  <li><code>1 &lt;= nIntervals &lt;= 10<sup>9</sup></code></li>
</ul>
<p><strong>Follow-up:</strong> hidden cases have close to
10<sup>9</sup> slots under a time limit, so one step per slot is too slow.
Can you answer in O(log nIntervals)?</p>
`

const source = `
<p>Reported as the other question of the same Citadel software engineer
HackerRank online assessment, two questions in 75 minutes, taken in December
2025
(<a href="https://prachub.com/interview-experiences/citadel-software-engineer-interview-experience-hackerrank-oa-two-coding-problems-in-75-minutes" target="_blank" rel="noreferrer">PracHub interview experience</a>,
published 25 August 2026). The report does not say whether it was the intern
or the full time assessment. The other question of that report is on this
site as Largest Team Around a Core Employee.</p>
<p>The original wraps the task in a story about Grace Hopper and process
synchronization. The task under the story is the one here: count the ways to
give <code>n_intervals</code> time slots to <code>n_processes</code>
processes when no process takes two slots in a row, modulo
10<sup>9</sup> + 7. The report gives no examples and no limits. The examples
and the limits here are ours, and the limits are set high on purpose, so
that the closed form with fast exponentiation is needed. The candidate's
notes mention a table over the slots as a second solution, so the real
limits may have been small enough for a loop.</p>
`

export const citadelProcessSlots: Problem = {
  slug: 'citadel-process-slots',
  title: 'Process Slots With No Repeats in a Row',
  difficulty: 'Medium',
  budgetMinutes: 30,
  companies: ['citadel'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Counting', 'Math', 'Fast exponentiation'],
  oopFocus: [
    'Strip the story and count choices slot by slot before writing any search',
    'Raise to a huge power under a modulus by squaring, not by looping',
    'Keep every product inside the range the language multiplies exactly',
  ],
  summary:
    'Count the ways to hand out time slots when no process gets two in a row: a one line formula, then modular exponentiation for a billion slots.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [],
  hints: [
    'Ignore the story. You are counting sequences of length nIntervals over nProcesses symbols in which no two neighbours are equal.',
    'Fill the slots left to right. How many choices does the first slot have? How many does each later slot have, whatever came before it?',
    'The first slot has n choices and every later slot has n - 1, so the count is n * (n - 1)^(m - 1).',
    'With m near 10^9 you cannot multiply m times. Square the base and halve the exponent: x^m = (x^2)^(m/2), times one more x when m is odd. About 30 steps.',
    'Reduce modulo 10^9 + 7 after every multiplication. In JavaScript two numbers below 10^9 + 7 multiply to about 10^18, which a number cannot hold exactly, so use BigInt for the products.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>May a process come back after a gap?</strong> Yes. Only two slots in a row are forbidden. This is what keeps the count simple.</li>
  <li><strong>Must every process get a slot?</strong> No. That version needs inclusion and exclusion and is a much harder problem, so ask.</li>
  <li><strong>How large are the inputs?</strong> This decides everything. With a few thousand slots a loop is fine. With 10<sup>9</sup> it is not.</li>
</ul>

<h3>The count</h3>
<p>Fill the slots from left to right. The first slot can take any of the
<code>n</code> processes. Each later slot can take any process except the
one in the slot before it, which is <code>n - 1</code> choices no matter
what happened earlier. The choices are independent, so they multiply:</p>
<pre><code>ways = n * (n - 1) ^ (m - 1)</code></pre>
<p>Check it on the edges. One slot gives <code>n</code>. One process and
more than one slot gives <code>1 * 0 = 0</code>. One process and one slot
gives <code>1 * 0<sup>0</sup> = 1</code>, so the power function has to
return 1 for exponent 0 even when the base is 0.</p>
<p>The search and the table that the story invites (try every process for
every slot, or <code>dp[slot][process]</code>) reach the same number, in
O(n<sup>m</sup>) and O(n * m). Notice that every row of that table holds the
same value in every column. That is the formula telling you the table was
never needed.</p>

<h3>The power</h3>
<pre><code>MOD = 1_000_000_007

def power(base, exponent):
    result = 1
    base %= MOD
    while exponent &gt; 0:
        if exponent &amp; 1:
            result = result * base % MOD
        base = base * base % MOD
        exponent &gt;&gt;= 1
    return result

def countSchedules(self, nProcesses, nIntervals):
    return nProcesses % MOD * power(nProcesses - 1, nIntervals - 1) % MOD</code></pre>
<p>Each pass halves the exponent, so 10<sup>9</sup> slots take about 30
passes: O(log m) time, O(1) space. In Python <code>pow(n - 1, m - 1, MOD)</code>
is the same thing built in, and it is fine to use it and say what it does.</p>

<h3>Common traps</h3>
<ul>
  <li>Looping <code>m - 1</code> times. Correct, and it times out on the large cases.</li>
  <li>Computing the power first and reducing at the end. The number has billions of digits.</li>
  <li>JavaScript: <code>result * base % MOD</code> with plain numbers. Both factors are below 2<sup>30</sup>, the product is not below 2<sup>53</sup>, and the low digits are lost without any error. Use BigInt, or split one factor into two 15 bit halves.</li>
  <li>Returning <code>n ^ m</code>, which forgets the rule, or <code>(n - 1) ^ m</code>, which forgets that the first slot is free.</li>
</ul>

<h3>Follow-ups the interviewer may reach for</h3>
<ul>
  <li><strong>No process within the last two slots.</strong> The same argument gives <code>n * (n - 1) * (n - 2)^(m - 2)</code> for m of 2 or more.</li>
  <li><strong>The slots form a ring, so the last and the first also differ.</strong> Now it is colouring a cycle: <code>(n - 1)^m + (-1)^m * (n - 1)</code>.</li>
  <li><strong>Every process must get at least one slot.</strong> Inclusion and exclusion over the set of processes left out, with this formula as the inner count.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./citadel-process-slots.tests.json').then((module) => module.default as TestCase[]),
}
