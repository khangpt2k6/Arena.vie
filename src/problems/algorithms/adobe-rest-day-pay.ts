import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './adobe-rest-day-pay.leetcode.json'
import referenceJavaScript from './adobe-rest-day-pay.reference.js?raw'
import referencePython from './adobe-rest-day-pay.reference.py?raw'
import starterJavaScript from './adobe-rest-day-pay.starter.js?raw'
import starterPython from './adobe-rest-day-pay.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>A work schedule is a string of <code>1</code> (work) and <code>0</code>
(rest). Each workday pays a base amount, and a workday right after another
workday pays a bonus on top. You may turn up to <code>k</code> rest days into
workdays. Return the most you can earn. One method on
<code>class Solution</code> in Python, or one function in JavaScript.</p>
`

const source = `
<p>PracHub lists this as an Adobe Software Engineer question from a technical
screen, medium difficulty, last updated on 3 August 2026:
<a href="https://prachub.com/coding-questions/maximize-pay-by-flipping-k-rest-days" target="_blank" rel="noreferrer">Maximize pay by flipping k rest days</a>.
PracHub's
<a href="https://prachub.com/resources/adobe-swe-intern-oa-guide-coding-questions-resume-screening-and-what-comes-next" target="_blank" rel="noreferrer">Adobe SWE intern OA guide</a>
(16 August 2026) links it as one of four Adobe questions to practise. The
page does not say whether the candidate was an intern, so treat it as an
Adobe screen question rather than a confirmed intern one.</p>
<p>The rules follow PracHub's version: a workday earns the base pay, a
workday whose previous day is also a workday earns the bonus as well, and
up to <code>k</code> zeros may become ones. The wording and the examples
here are this version's own. PracHub only says the schedule is made of 0s
and 1s, so the limits, including non-negative pay, are this version's too.
Ask about negative values in the real round.</p>
`

export const adobeRestDayPay: Problem = {
  slug: 'adobe-rest-day-pay',
  title: 'Maximize Pay by Flipping Rest Days',
  difficulty: 'Medium',
  budgetMinutes: 30,
  companies: ['adobe'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Greedy', 'Strings', 'Sorting'],
  oopFocus: [
    'Rewrite the pay as base * workdays + bonus * (workdays - runs)',
    'See that the flip count is forced, so only the number of runs is left to choose',
    'Close the shortest inner gaps first, then spend the rest next to any run',
  ],
  summary:
    'Turn up to k rest days into workdays to maximize base pay plus a bonus for every workday that follows a workday: close the shortest gaps between runs first.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 30,
      title: 'Maximum pay',
      goal: 'Fewest runs of work for a fixed number of workdays',
      description: 'The question as PracHub states it.',
      statement: `
<p>A contractor's plan for the next <code>n</code> days is the string
<code>schedule</code>: character <code>i</code> is <code>'1'</code> on a day
they work and <code>'0'</code> on a day off. They are willing to give up at
most <code>k</code> days off and work those days too.</p>
<p>Once the plan is fixed, each day is paid like this:</p>
<ul>
  <li>A day of work pays <code>basePay</code>.</li>
  <li>A day of work that comes right after another day of work pays <code>bonus</code> on top.</li>
</ul>
<p>Which days off should they give up? Return the largest total pay
possible.</p>
<ul>
  <li>Workdays cannot become rest days.</li>
  <li>Using fewer than <code>k</code> changes is allowed, including none.</li>
</ul>
<p>Write <code>maxPay(basePay, bonus, schedule, k)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= n &lt;= 10<sup>5</sup></code>, and <code>schedule</code> holds only <code>'0'</code> and <code>'1'</code>.</li>
  <li><code>0 &lt;= k &lt;= n</code></li>
  <li><code>0 &lt;= basePay, bonus &lt;= 10<sup>4</sup></code></li>
</ul>
<p><strong>Follow-up:</strong> the hint on PracHub is a DP over the day, the
flips used and whether the previous day was worked. That is O(n * k) states,
up to 10<sup>10</sup> here. Hidden cases have 50,000 days with a time
limit. Can you do it in O(n log n)?</p>
`,
    },
  ],
  hints: [
    'Try a few schedules by hand and count the bonuses. In a run of w workdays in a row, w - 1 of them follow a workday. So the bonuses add up to (number of workdays) - (number of runs of work).',
    'Each change adds one workday, and with non-negative pay a workday never lowers the total. So use min(k, number of rest days) changes. That fixes the number of workdays.',
    'With the workdays fixed, the only thing left is to end with as few runs of work as possible. A change right next to a run extends it without adding a run. Filling every rest day between two runs merges them and removes a run.',
    'So collect the gaps of rest days that have work on both sides, sort them, and fill the shortest ones while you can afford them. Any changes left over go next to a run. If the schedule has no workday at all, the first change starts one run.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Can pay or bonus be negative?</strong> Not here. If the bonus could be negative you would want to spread the workdays out instead, which is a different problem.</li>
  <li><strong>Must all k changes be used?</strong> No, up to k. With non-negative pay it never hurts to use them all, as long as there are rest days left.</li>
  <li><strong>Does day 0 get a bonus?</strong> No. It has no previous day.</li>
</ul>

<h3>Rewrite the pay</h3>
<p>Count the bonus per run. A run of w consecutive workdays has w - 1 days
that follow a workday. Summed over all runs, the bonuses are
<code>workdays - runs</code>. So</p>
<pre><code>pay = basePay * workdays + bonus * (workdays - runs)</code></pre>
<p>Every change adds a workday and never adds more than one run, so it
raises <code>workdays - runs</code> by at least 0 and the base pay by
<code>basePay</code>. Use <code>f = min(k, rest days)</code> changes. Now
<code>workdays</code> is fixed, and the problem is: with f changes, how few
runs can be left?</p>

<h3>Few runs: close the short gaps</h3>
<ul>
  <li>A change in an edge gap (before the first run or after the last), or at the edge of an inner gap, extends a run. The number of runs stays the same.</li>
  <li>Filling all g days of an inner gap merges its two runs: one run fewer, for g changes.</li>
  <li>A change that touches no run at all starts a new one. Never needed, as long as some run exists.</li>
</ul>
<p>So spend the changes on whole inner gaps, shortest first, as many as fit.
That closes the largest possible number of gaps. Whatever is left goes next
to a run. If there is no workday at all, the first change has to start a
run, and the rest extend it.</p>
<pre><code>def maxPay(self, basePay, bonus, schedule, k):
    n, work = len(schedule), schedule.count('1')
    f = min(k, n - work)
    runs = [(ch, len(list(g))) for ch, g in groupby(schedule)]
    if work == 0:
        blocks = 1 if f else 0
    else:
        blocks = sum(ch == '1' for ch, _ in runs)
        left = f
        for g in sorted(l for i, (ch, l) in enumerate(runs)
                        if ch == '0' and 0 &lt; i &lt; len(runs) - 1):
            if g &gt; left:
                break
            left -= g
            blocks -= 1
    days = work + f
    return basePay * days + bonus * (days - blocks)</code></pre>
<p>One pass to split the runs, a sort of the gap lengths: O(n log n) time,
O(n) space. Counting sort on the gap lengths makes it O(n).</p>

<h3>Common traps</h3>
<ul>
  <li>Filling the longest gap first, or the first gap from the left.</li>
  <li>Counting the edge gaps as gaps that can be closed. Filling a gap before the first run merges nothing.</li>
  <li>An all rest schedule: the first change earns no bonus, every later one does.</li>
  <li>Spending changes when there are no rest days left: <code>k</code> can be larger than the number of zeros.</li>
  <li>The DP from the PracHub hint is correct, but O(n * k) states will not finish on the large cases.</li>
</ul>

<h3>Follow-ups the interviewer may reach for</h3>
<ul>
  <li><strong>The changes must be consecutive days</strong> (one block of extra shifts). Then it is a sliding window: the longest window with at most k zeros, the shape of LeetCode 1004, scored with the same pay formula.</li>
  <li><strong>Each rest day has a cost to change.</strong> The gap-closing step becomes a knapsack over gaps, and the greedy no longer holds.</li>
  <li><strong>Return which days to change.</strong> Record the gaps you close, then hand out the leftover changes next to the first run.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./adobe-rest-day-pay.tests.json').then((module) => module.default as TestCase[]),
}
