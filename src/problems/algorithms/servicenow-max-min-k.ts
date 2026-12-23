import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './servicenow-max-min-k.leetcode.json'
import referenceJavaScript from './servicenow-max-min-k.reference.js?raw'
import referencePython from './servicenow-max-min-k.reference.py?raw'
import starterJavaScript from './servicenow-max-min-k.starter.js?raw'
import starterPython from './servicenow-max-min-k.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Two shops sell the same <code>n</code> items, numbered <code>0</code> to
<code>n - 1</code>. <code>shop1[i]</code> is the value of item <code>i</code>
at the first shop, and <code>shop2[i]</code> is its value at the second
shop.</p>
<p>Choose exactly <code>k</code> different items. Add up their values at the
first shop, and separately add up their values at the second shop. The score
of your choice is the <strong>smaller</strong> of those two totals.</p>
<p>Implement <code>findMaxMinValueUsingKElements(shop1, shop2, k)</code> as a
method of the provided <code>Solution</code> class (a top-level function in
JavaScript). Return the largest score any choice of <code>k</code> items can
get.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= n &lt;= 50</code>, where <code>n == shop1.length == shop2.length</code></li>
  <li><code>1 &lt;= k &lt;= n</code></li>
  <li><code>1 &lt;= shop1[i], shop2[i] &lt;= 50</code></li>
</ul>
<p><strong>Follow-up:</strong> there are about 1.26 &times; 10<sup>14</sup>
ways to choose 25 items out of 50, so trying every choice is out, and hidden
cases have 50 items. Every value is at most 50. Can you put that small bound
to use?</p>
`

const source = `
<p><a href="https://www.fastprep.io/problems/service-now-find-max-minimum-value-using-k-elements" target="_blank" rel="noreferrer">FastPrep</a>
lists Find Max Minimum Value Using K Elements as a ServiceNow online
assessment question (one report, last seen March 2024). FastPrep gives the
two shops, the rule (the same <code>k</code> indices in both arrays, and the
smaller of the two sums is the value), the function name and the limits used
here: up to 50 items with values from 1 to 50. It shares nothing about the
assessment beyond that.</p>
<p>FastPrep rates it Easy and tags it Sorting and Greedy. Ranking the items
and taking the best <code>k</code> does not give the exact answer, though:
Example 2 is a case where it fails. The exact answer needs a knapsack that
tracks both totals at once, so this site rates it Hard. The wording and the
examples here are this site's own.</p>
`

export const servicenowMaxMinK: Problem = {
  slug: 'servicenow-max-min-k',
  title: 'Find Max Minimum Value Using K Elements',
  difficulty: 'Hard',
  budgetMinutes: 35,
  companies: ['servicenow'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Dynamic programming', 'Knapsack', 'Arrays'],
  oopFocus: [
    'Break a greedy idea with a tiny counterexample before you trust it',
    'Fix one total in the DP state and maximise the other',
    'Walk the count from high to low so each item is used at most once',
  ],
  summary:
    'Choose exactly k items sold at two shops so that the smaller of the two shop totals is as large as possible. Greedy picks fail, and a knapsack over (count, first shop total) does not.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [],
  hints: [
    'Try a greedy first, then break it: take the k items with the largest min(shop1[i], shop2[i]), or the largest shop1[i] + shop2[i]. Example 2 defeats both.',
    'The score depends on two totals at once, so the state has to remember both. With at most 50 items of value at most 50, a total never passes 2,500.',
    'For a fixed number of items and a fixed shop1 total, a larger shop2 total is never worse. So keep best[c][s]: the largest shop2 total over choices of c items whose shop1 total is exactly s.',
    'Add the items one at a time, like a 0/1 knapsack: best[c][s + a] = max(best[c][s + a], best[c - 1][s] + b). Walk c from high to low so the item you are adding is not used twice.',
    'The answer is the largest min(s, best[k][s]) over every shop1 total s that some choice of k items reaches. Keep unreached states apart from real totals, for example with -1.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Same items at both shops?</strong> Yes. Choosing item <code>i</code> adds <code>shop1[i]</code> to the first total and <code>shop2[i]</code> to the second.</li>
  <li><strong>Exactly k, or at most k?</strong> Exactly k. Every value is at least 1, so an extra item could never lower a total anyway.</li>
  <li><strong>How big?</strong> Up to 50 items and values up to 50. Trying every choice is out (C(50, 25) is about 1.26 &times; 10<sup>14</sup>), but every total is at most 2,500, which is small enough to index an array.</li>
</ul>

<h3>Why greedy fails</h3>
<p>Take <code>shop1 = [10, 1, 6]</code>, <code>shop2 = [1, 10, 6]</code> and
<code>k = 2</code> (Example 2). Item 2 is the best item by any single
measure: its smaller value is 6 and its sum is 12, while items 0 and 1 have a
smaller value of 1 and a sum of 11. Any greedy that takes item 2 scores at
most min(16, 7) = 7. Items 0 and 1 together score min(11, 11) = 11, because
each one covers the other's weak shop. No ranking of single items can see
that, so the choice has to track both totals together.</p>

<h3>The DP: count and first total, best second total</h3>
<pre><code>def findMaxMinValueUsingKElements(self, shop1, shop2, k):
    top = max(shop1)
    # best[c][s]: largest shop2 total over choices of c items
    # whose shop1 total is exactly s, or -1 if none
    best = [[0]] + [[-1] * (top * c + 1) for c in range(1, k + 1)]
    for i, (a, b) in enumerate(zip(shop1, shop2)):
        for c in range(min(i + 1, k), 0, -1):   # high to low: item used once
            fewer, more = best[c - 1], best[c]
            for s, t in enumerate(fewer):
                if t &gt;= 0 and t + b &gt; more[s + a]:
                    more[s + a] = t + b
    return max(min(s, t) for s, t in enumerate(best[k]) if t &gt;= 0)</code></pre>
<p>For a fixed number of items and a fixed shop1 total, keeping only the
largest shop2 total loses nothing. Another choice with the same count and the
same shop1 total but a smaller shop2 total can never score more, now or after
more items join it. So the state is (count, shop1 total), and the value
stored is the best shop2 total.</p>
<p>With 50 items and <code>k = 25</code>, the inner loop runs about half a
million times. That is fine in Python. The reference does the same update a
whole row at a time with a list comprehension and <code>map(max, ...)</code>,
which is a few times faster again.</p>

<h3>Complexity</h3>
<ul>
  <li>Time: O(n &times; V &times; k<sup>2</sup>), where V = 50 is the largest value, because the row for c items has about V &times; c entries. At these limits that is about a million steps.</li>
  <li>Space: O(V &times; k<sup>2</sup>) for all the rows, at most about 64,000 numbers.</li>
  <li>Trying every choice: O(C(n, k) &times; k), hopeless at n = 50.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Ranking items by their smaller value, their sum or their difference, and taking the top k.</li>
  <li>Keeping only the best score so far for each count. Two choices with the same score can grow very differently, so both totals matter.</li>
  <li>Walking the count from low to high, which lets one item join the same choice twice.</li>
  <li>Reading an unreached state as a real total of 0 and adding to it.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Return the chosen items</strong>: keep a table of which item last improved each state, or rerun the DP and walk back from the best final state.</li>
  <li><strong>Three shops</strong>: one more total in the state. Keep (count, shop1 total, shop2 total) and store the best shop3 total.</li>
  <li><strong>Values up to 10<sup>9</sup></strong>: the totals can no longer index an array. Keep, for each count, only the choices that no other choice beats at both shops, and say that the worst case can still grow large.</li>
  <li><strong>Ones and Zeroes</strong> (LeetCode 474): the same knapsack with two budgets in the state.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./servicenow-max-min-k.tests.json').then((module) => module.default as TestCase[]),
}
