import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './servicenow-coin-change.leetcode.json'
import referenceJavaScript from './servicenow-coin-change.reference.js?raw'
import referencePython from './servicenow-coin-change.reference.py?raw'
import starterJavaScript from './servicenow-coin-change.starter.js?raw'
import starterPython from './servicenow-coin-change.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>A team buys software licenses from a vendor. The vendor sells licenses
only in <strong>packs</strong> of fixed sizes, and the team needs an exact
number of seats.</p>
<p>Implement the following methods in the provided <code>Solution</code> class
(top-level functions in JavaScript). Each level adds one method.</p>
<p>Level 1 is LeetCode 322 (Coin Change), with packs in place of coins.
Level 2 is LeetCode 518 (Coin Change II). Level 3 asks which packs to
buy. Level 4, a stretch level, is LeetCode 494 (Target Sum), stated without
the license story.</p>
`

const source = `
<p>A ServiceNow Software Engineer candidate in Hyderabad, interviewed in
November 2024, wrote on
<a href="https://www.glassdoor.com/Interview/ServiceNow-Interview-E403326-RVW94165790.htm" target="_blank" rel="noreferrer">Glassdoor</a>
that the loop was a HackerRank test, one technical interview that was all
data structures and algorithms, and a hiring manager round. The questions
they list are two LeetCode problems, Coin Change and Longest Substring
Without Repeating Characters. They accepted the offer. The
<a href="https://raw.githubusercontent.com/snehasishroy/leetcode-companywise-interview-questions/master/servicenow/all.csv" target="_blank" rel="noreferrer">ServiceNow LeetCode company list</a>
(snapshot updated August 2026) tags LeetCode 322 too.</p>
<p>That is a full time report. For interns, a Santa Clara candidate who got
an offer in November 2024
<a href="https://www.glassdoor.com/Interview/ServiceNow-Interview-E403326-RVW92754608.htm" target="_blank" rel="noreferrer">wrote</a>
that three 30 minute interviews covered algorithms, testing and dynamic
programming, without naming a problem. Coin Change is
the dynamic programming question most often used at that length.</p>
<p>Level 1 is LeetCode 322 as reported. Levels 2 and 3 are not from a
report: level 2 is LeetCode 518, and level 3 rebuilds the purchase from the
level 1 table, with a tie rule added so there is one right answer.</p>
<p>Persona's Summer 2022 intern loop asked coin change as well: in the
HackerRank online assessment, two mediums in two hours
(<a href="https://www.1point3acres.com/interview/thread/792197" target="_blank" rel="noreferrer">1point3acres, August 2021</a>),
as an unbounded knapsack variant in
<a href="https://www.1point3acres.com/interview/thread/793662" target="_blank" rel="noreferrer">another OA report</a>
(September 2021), and in the
<a href="https://www.1point3acres.com/interview/thread/792548" target="_blank" rel="noreferrer">technical phone screen</a>
(August 2021). No Persona report since 2021 names it, and only the post
titles and summaries are public.</p>
<p>Morgan Stanley: a Glassdoor review for Morgan Stanley, readable only as a
search summary with no date or location, names Coin Change (LeetCode 322),
and Coin Change II (LeetCode 518) is in Morgan Stanley's LeetCode company
list. Thin evidence.</p>
<p>Level 4 is Target Sum (LeetCode 494). PracHub files it as
<a href="https://prachub.com/coding-questions/count-expressions-reaching-a-target-sum" target="_blank" rel="noreferrer">Count Expressions Reaching a Target Sum</a>,
an Amazon onsite question reported on 8 August 2025, and lists ServiceNow
among the companies that also asked it, with no round or level. It is a
stretch level here because it is a second counting DP after level 2, more
than a short round gets to.</p>
`

export const servicenowCoinChange: Problem = {
  slug: 'servicenow-coin-change',
  title: 'License Packs: Coin Change, Then Count the Ways',
  difficulty: 'Medium',
  budgetMinutes: 40,
  companies: ['servicenow', 'persona', 'morganstanley'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Dynamic programming', 'Arrays'],
  oopFocus: [
    'Fill a table from 0 up to the amount instead of recursing down from it',
    'Put the coin loop outside the amount loop to count combinations, not orderings',
    'Rebuild the answer from the finished table instead of storing a list at every amount',
  ],
  summary:
    'Fewest license packs that add up to an exact seat count, then how many combinations do, then which packs to buy, then how many ways plus and minus signs make a list of numbers add up to a target.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'Fewest packs',
      goal: 'Bottom-up table of fewest packs per amount',
      description: 'LeetCode 322: the fewest packs that make the amount exactly.',
      statement: `
<p>You are given <code>coins</code>, the pack sizes the vendor sells. You can
buy any number of packs of each size.</p>
<p>Implement <code>coinChange(coins, amount)</code>. Return the smallest
number of packs that together hold exactly <code>amount</code> seats.</p>
<ul>
  <li>The total must be exact. Buying more seats than needed is not allowed.</li>
  <li>If no mix of packs totals exactly <code>amount</code>, return <code>-1</code>.</li>
  <li>An <code>amount</code> of 0 needs 0 packs.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>There are 1 to 12 pack sizes, all different, each from 1 to 2<sup>31</sup> - 1 seats.</li>
  <li><code>amount</code> is from 0 to 10<sup>4</sup>.</li>
</ul>
<p><strong>Follow-up:</strong> can you find pack sizes where always taking the
biggest pack that fits gives the wrong answer? Hidden cases also go up to
<code>amount = 10<sup>4</sup></code> with a pack of size 1. Does your solution
handle them?</p>
`,
    },
    {
      level: 2,
      minutes: 10,
      title: 'Count the combinations',
      goal: 'Coins outside, amounts inside',
      description: 'LeetCode 518: how many combinations of packs make the amount.',
      statement: `
<p>Implement <code>countWays(coins, amount)</code>. Return the number of
different <strong>purchases</strong> that give exactly <code>amount</code>
seats.</p>
<ul>
  <li>Two purchases are the same if they buy the same number of packs of every size, in any order: 5 + 10 and 10 + 5 are one purchase.</li>
  <li>An <code>amount</code> of 0 has exactly one purchase: buy nothing.</li>
  <li>If no purchase works, return 0.</li>
  <li>LeetCode calls this <code>change(amount, coins)</code>. Here it takes the arguments in the same order as level 1.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>There are 1 to 300 pack sizes, all different, each from 1 to 5000 seats.</li>
  <li><code>amount</code> is from 0 to 5000.</li>
  <li>The answer fits in a signed 32-bit integer.</li>
</ul>
<p><strong>Follow-up:</strong> how does your solution make sure 5 + 10 and
10 + 5 are counted only once?</p>
`,
    },
    {
      level: 3,
      minutes: 15,
      title: 'Which packs to buy',
      goal: 'Walk back through the level 1 table',
      description: 'Return one fewest-pack purchase, largest packs first.',
      statement: `
<p>Implement <code>fewestPacks(coins, amount)</code>. Return the pack sizes of
a purchase that uses the fewest packs for <code>amount</code>, sorted from
largest to smallest.</p>
<ul>
  <li>If no purchase makes exactly <code>amount</code>, return an empty list.</li>
  <li>Several purchases can tie on the fewest packs. Return the one that is larger at the first position where the two largest-first lists differ.</li>
  <li>With packs <code>[1, 3, 4, 5]</code> and <code>amount = 8</code>, both <code>[5, 3]</code> and <code>[4, 4]</code> use two packs. They first differ at 5 against 4, so the answer is <code>[5, 3]</code>.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>Pack sizes as in level 1: 1 to 12 of them, all different, each from 1 to 2<sup>31</sup> - 1.</li>
  <li><code>amount</code> is from 1 to 10<sup>4</sup>, so an empty list only ever means "impossible".</li>
</ul>
<p><strong>Follow-up:</strong> can you return the purchase using only
O(amount) extra memory?</p>
`,
    },
    {
      level: 4,
      minutes: 15,
      stretch: true,
      title: 'Plus or minus',
      goal: 'Turn the signs into a subset, then count subsets',
      description: 'LeetCode 494: count the sign choices that reach a target.',
      statement: `
<p>This level steps away from the license packs. You are given a list of
whole numbers <code>nums</code> and a number <code>target</code>. Put a
<code>+</code> or a <code>-</code> in front of every number, then add them
all up.</p>
<p>Implement <code>findTargetSumWays(nums, target)</code>. Return how many
ways of choosing the signs give exactly <code>target</code>.</p>
<ul>
  <li>Every number gets exactly one sign.</li>
  <li>Two ways are different when any position gets a different sign, even if the numbers there are equal. With <code>nums = [2, 2]</code> and <code>target = 0</code>, <code>+2 - 2</code> and <code>-2 + 2</code> are two ways.</li>
  <li>That holds for a <code>0</code> too: <code>+0</code> and <code>-0</code> are two different choices.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>nums</code> has 1 to 20 numbers, each from 0 to 1000.</li>
  <li>The numbers add up to at most 1000.</li>
  <li><code>target</code> is from -1000 to 1000.</li>
</ul>
<p><strong>Follow-up:</strong> trying all 2<sup>20</sup> sign choices works
but is slow. Can you count them in O(n * sum) time instead? And how would
you return one choice of signs that works?</p>
`,
    },
  ],
  hints: [
    'Level 1: let best[a] be the fewest packs that make exactly a. best[0] is 0, and best[a] is 1 + the smallest best[a - c] over every pack size c that fits.',
    'Fill best from a = 1 upward, so every best[a - c] you read is already final. Use amount + 1 as "impossible": no answer can need more than amount packs.',
    'Greedy fails: with packs [1, 3, 4] and amount 6, biggest first gives 4 + 1 + 1, three packs, but 3 + 3 is two.',
    'Level 2: ways[0] = 1. For each pack size c, for each a from c up to amount, add ways[a - c] to ways[a]. Packs in the outer loop means each purchase is counted once.',
    'With the loops the other way round, 1 + 2 and 2 + 1 are counted separately. That is LeetCode 377, a different question.',
    'Level 3: fill the level 1 table, then start at amount. Take the largest pack c with best[amount - c] == best[amount] - 1, subtract it, and repeat.',
    'Level 4: call the numbers with a plus P and the rest N. Then P - N = target and P + N = sum(nums), so P = (sum + target) / 2. If that is not a whole number, or |target| > sum, the answer is 0.',
    'Now count the subsets of nums that add up to P. That is the level 2 table, except each number can be used only once, so run the inner loop from P down to the number.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Unlimited packs of each size?</strong> Yes. If the interviewer says each size can be used once, it becomes 0/1 knapsack and the inner loop runs downward.</li>
  <li><strong>Exact amount, or at least the amount?</strong> Exact.</li>
  <li><strong>What does impossible return?</strong> <code>-1</code> at level 1, <code>0</code> ways at level 2, an empty list at level 3.</li>
  <li><strong>Does order matter at level 2?</strong> No. 5 + 10 and 10 + 5 are one purchase.</li>
  <li><strong>Level 4: do <code>+0</code> and <code>-0</code> count as two ways?</strong> Yes. Every position's sign is part of the choice.</li>
</ul>

<h3>Level 1: fewest packs</h3>
<pre><code>def coinChange(self, coins, amount):
    best = [0] + [amount + 1] * amount
    for a in range(1, amount + 1):
        for c in coins:
            if c &lt;= a and best[a - c] + 1 &lt; best[a]:
                best[a] = best[a - c] + 1
    return best[amount] if best[amount] &lt;= amount else -1</code></pre>
<p>The last pack in any optimal purchase has some size <code>c</code>, and
what comes before it must be an optimal purchase of <code>a - c</code>. So
<code>best[a] = 1 + min(best[a - c])</code>. Filling from 0 upward means each
value is final before anything reads it. O(amount &times; packs) time,
O(amount) space.</p>
<p>Say the greedy first and break it: packs <code>[1, 3, 4]</code>, amount
6. Biggest first gives 4 + 1 + 1, but 3 + 3 uses two packs. Then say why the
plain recursion is exponential, and why memoizing it can still crash in
Python at 10,000 levels deep.</p>

<h3>Level 2: count combinations</h3>
<pre><code>def countWays(self, coins, amount):
    ways = [1] + [0] * amount
    for c in coins:
        for a in range(c, amount + 1):
            ways[a] += ways[a - c]
    return ways[amount]</code></pre>
<p>After the outer loop has handled the first k sizes,
<code>ways[a]</code> counts the purchases that use only those sizes. Adding
size <code>c</code> means: the purchases without it, plus those with at least
one <code>c</code>, which are purchases of <code>a - c</code> that may use
<code>c</code> again. Because sizes are added one at a time, every purchase
is built in exactly one order and counted once. O(amount &times; packs) time,
O(amount) space.</p>

<h3>Level 3: walk back through the table</h3>
<pre><code>def fewestPacks(self, coins, amount):
    best = fewest_table(coins, amount)        # the level 1 table
    if best[amount] &gt; amount:
        return []
    packs, left = [], amount
    while left &gt; 0:
        for c in sorted(coins, reverse=True):
            if c &lt;= left and best[left - c] == best[left] - 1:
                packs.append(c)
                left -= c
                break
    return packs</code></pre>
<p>A pack <code>c</code> can start an optimal purchase of <code>left</code>
exactly when <code>best[left - c] == best[left] - 1</code>. Trying sizes from
largest to smallest picks the largest pack any optimal purchase contains,
which is the right first entry for the tie rule. Every pack an optimal
purchase of <code>left - c</code> uses is then at most <code>c</code>
(otherwise <code>c</code> was not the largest), so the list comes out
already sorted and the same argument repeats. O(amount &times; packs) for the
table, O(best[amount] &times; packs) for the walk.</p>

<h3>Level 4: the signs become a subset</h3>
<p>Call the numbers with a plus P and the ones with a minus N. Then
<code>sum(P) - sum(N) = target</code> and <code>sum(P) + sum(N) = total</code>.
Adding the two gives <code>sum(P) = (total + target) / 2</code>. Every choice
of signs is exactly one set of plus positions, so the question becomes: how
many subsets of <code>nums</code> add up to that goal?</p>
<pre><code>def findTargetSumWays(self, nums, target):
    total = sum(nums)
    if abs(target) &gt; total or (total + target) % 2:
        return 0
    goal = (total + target) // 2
    ways = [1] + [0] * goal
    for x in nums:
        for s in range(goal, x - 1, -1):
            ways[s] += ways[s - x]
    return ways[goal]</code></pre>
<p>It is the level 2 table with one change: the inner loop runs downward, so
<code>ways[s - x]</code> still counts only subsets without this number, and
each number is used at most once. Upward, a number could be used again,
which is level 2's question. Zeros need no special case: for
<code>x = 0</code> the loop doubles every count, once for <code>+0</code> and
once for <code>-0</code>. An odd <code>total + target</code>, or a target
beyond <code>total</code>, has no answer. O(n &times; total) time, O(total)
space.</p>
<p>The PracHub write-up asks to compare memoized recursion with the table.
Recursion on (index, running sum) has at most n &times; (2 &times; total + 1)
states, so it is fine at this size. The table needs no call stack and fits
in one row. To return one choice of signs, keep a row per number, then walk
back from the last number: if the numbers before it can still make the
remaining goal, give it a minus; otherwise give it a plus and subtract
it.</p>

<h3>Complexity</h3>
<ul>
  <li>Level 1: O(amount &times; packs) time, O(amount) space.</li>
  <li>Level 2: O(amount &times; packs) time, O(amount) space.</li>
  <li>Level 3: the level 1 table, plus a short walk back.</li>
  <li>Level 4: O(n &times; total) time, O(total) space.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Greedy by largest pack. Right for US coins, wrong in general.</li>
  <li>Using infinity as a float and returning it, or returning <code>amount + 1</code> instead of <code>-1</code>.</li>
  <li>Recursion without memo: exponential. Recursion with memo in Python: fine for small amounts, a <code>RecursionError</code> near 10,000.</li>
  <li>Level 2 with the loops swapped, which counts orderings (LeetCode 377) and gives 3 instead of 2 for amount 3 with packs [1, 2].</li>
  <li>Level 2 starting with <code>ways[0] = 0</code>, which makes every answer 0.</li>
  <li>Level 3: storing the best list at every amount and copying it, O(amount &times; answer length) memory for nothing.</li>
  <li>Level 4: running the inner loop upward, which lets one number count twice.</li>
  <li>Level 4: skipping the odd and out of range checks, which ends in a fractional goal or a negative index.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Each pack size at most once</strong>: run the amount loop downward so a size is not reused. Level 4 counts with exactly that loop.</li>
  <li><strong>Limited stock of each size</strong>: bounded knapsack, or split each stock into powers of two.</li>
  <li><strong>Order matters</strong> (LeetCode 377): amounts in the outer loop.</li>
  <li><strong>Minimum cost instead of minimum count</strong>: the same table with a price per pack instead of 1.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./servicenow-coin-change.tests.json').then((module) => module.default as TestCase[]),
}
