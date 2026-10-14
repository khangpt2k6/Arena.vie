import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './rippling-org-chart-height.leetcode.json'
import referenceJavaScript from './rippling-org-chart-height.reference.js?raw'
import referencePython from './rippling-org-chart-height.reference.py?raw'
import starterJavaScript from './rippling-org-chart-height.starter.js?raw'
import starterPython from './rippling-org-chart-height.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>A company has <code>n</code> employees labelled <code>1</code> to
<code>n</code>. Employee <code>1</code> is the CEO. The org chart is given as
two arrays of length <code>n - 1</code>: <code>managers[i]</code> is the
direct manager of <code>reportees[i]</code>.</p>

<p>Every employee except the CEO has exactly one manager, and following
managers upwards from anyone reaches the CEO, so the chart is a tree rooted at
employee <code>1</code>. The pairs come in no particular order, and labels say
nothing about rank: employee <code>9</code> may manage employee
<code>2</code>.</p>

<p>Levels count employees, not edges: the CEO is on level 1, the CEO's direct
reports on level 2, their reports on level 3, and so on.</p>
`

const source = `
<p>A Rippling SDE-1 onsite, reported on LeetCode Discuss in August 2025. It
was the candidate's extra DSA round: find the level of the employee farthest
from the CEO, given <code>managers</code> and <code>reportees</code> arrays
with the CEO as 1, which took about 30 minutes. The follow-up capped the
height at <code>h</code>: anyone too deep reports directly to the CEO, their
subtree stays as it was, and the number of employees moved should be as small
as possible. A greedy solution was accepted, though the loop ended in a
reject. PracHub lists the same two parts as a Rippling technical screen in
2026, with levels counted from 1 at the CEO and -1 when no answer exists.</p>
<p>Reported for SDE-1 (new grad), not confirmed for interns.</p>
`

export const ripplingOrgChartHeight: Problem = {
  slug: 'rippling-org-chart-height',
  title: 'Org Chart Height and CEO Promotions',
  difficulty: 'Medium',
  budgetMinutes: 40,
  companies: ['rippling'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Tree', 'BFS', 'Greedy'],
  oopFocus: [
    'Build a tree from an unordered list of parent and child pairs',
    'Walk a deep tree without recursion, in one breadth first order reused both ways',
    'Prove a greedy with an exchange argument before you trust it',
  ],
  summary:
    'Find how many levels deep an org chart goes, then find the fewest employees to move directly under the CEO so it is at most h levels deep.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 10,
      title: 'Height of the org',
      goal: 'Build the tree and find its deepest level',
      description: 'Return the deepest level of the org chart.',
      statement: `
<p>Given <code>n</code>, <code>managers</code> and <code>reportees</code>,
return the height of the org chart: the largest level of any employee.</p>
<p>Write <code>orgHeight(n, managers, reportees)</code>. A company with only
the CEO has height 1.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= n &lt;= 10<sup>4</sup></code></li>
  <li><code>managers.length == reportees.length == n - 1</code></li>
  <li><code>1 &lt;= managers[i], reportees[i] &lt;= n</code>, and the pairs form a tree rooted at employee 1.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case holds a chain 5,000 deep. A
recursive walk in Python stops at its default limit of 1,000 frames, so walk
the tree without recursion.</p>
`,
    },
    {
      level: 2,
      minutes: 30,
      title: 'Capping the height',
      goal: 'Promote as few employees as possible to fit within h levels',
      description: 'Return the fewest promotions that bring the height down to h.',
      statement: `
<p>The CEO wants the org chart to be at most <code>h</code> levels tall. The
only tool is a <strong>promotion</strong>: pick an employee <code>x</code>
other than the CEO and make <code>x</code> report directly to the CEO.
Everyone below <code>x</code> keeps their own manager, so the whole subtree
under <code>x</code> moves up with it.</p>
<p>Return the minimum number of promotions after which every employee's
level is at most <code>h</code>, that is, the height is at most
<code>h</code>. Return <code>-1</code> if no number of promotions can do
it.</p>
<ul>
  <li>Promoting someone who already reports to the CEO changes nothing.</li>
  <li>Only the final chart matters: each promoted employee ends up reporting to the CEO, and everyone else keeps their manager.</li>
  <li>When the chart already fits, the answer is 0.</li>
</ul>
<p>Write <code>minPromotions(n, managers, reportees, h)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= n &lt;= 10<sup>4</sup></code></li>
  <li><code>1 &lt;= h &lt;= n</code></li>
  <li>The chart is a tree rooted at employee 1, as in level 1.</li>
</ul>
<p><strong>Follow-up:</strong> moving every employee who sits on level
<code>h + 1</code> is the obvious rule and it is not optimal. Find a chart
where it promotes more people than it has to.</p>
`,
    },
  ],
  hints: [
    'Turn the pairs into a list of reports per manager, then walk from employee 1 with a queue. The level of a report is its manager\'s level plus one.',
    'Keep the breadth first order you visited employees in. Read backwards, it visits every employee after all of its reports, which is what level 2 needs, still without recursion.',
    'A promoted employee lands on level 2, so its subtree may span at most h - 1 levels. The same limit already applies to the CEO\'s direct reports.',
    'Bottom up, work out how many levels each employee\'s kept subtree spans: one more than the deepest report that was not promoted. Above h - 1 is never allowed.',
    'When an employee\'s span reaches exactly h - 1, promote it, unless it already reports to the CEO. Promoting anyone lower would leave a taller subtree behind for the same one move.',
    'h = 1 means only the CEO may exist. Return -1 when n > 1, and 0 when n = 1.',
  ],
  editorial: `
<p>The base question is a warm up that the candidate finished in about 30
minutes, tests included. The follow-up is the real question: it looks like it
wants a simulation, and the clean answer is one bottom-up pass with a greedy
rule you can defend.</p>

<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Levels or edges?</strong> Levels, with the CEO on level 1. A chain of 5 has height 5.</li>
  <li><strong>Does a promoted employee take their team?</strong> Yes, the subtree moves with them.</li>
  <li><strong>Are the pairs ordered?</strong> No. A manager can appear after their reports, and labels are not ranks.</li>
  <li><strong>What if it cannot be done?</strong> Only <code>h = 1</code> with anyone besides the CEO. Return <code>-1</code>.</li>
</ul>

<h3>Level 1: breadth first</h3>
<pre><code>def orgHeight(self, n, managers, reportees):
    reports = [[] for _ in range(n + 1)]
    for manager, reportee in zip(managers, reportees):
        reports[manager].append(reportee)
    level = [0] * (n + 1)
    level[1] = 1
    queue = [1]
    for employee in queue:          # the list grows as we walk it
        for report in reports[employee]:
            level[report] = level[employee] + 1
            queue.append(report)
    return max(level)</code></pre>
<p>A recursive depth first search is the textbook answer and it is fine in
Java or C++. In Python it dies on a chain of a few thousand employees with
<code>RecursionError</code>, and a real org chart can be that deep in a test.
Say this before the interviewer asks.</p>

<h3>Level 2: promote as high as you can</h3>
<p>A direct report of the CEO, promoted or not, sits on level 2, so the part
of the chart hanging from it may span <code>h - 1</code> levels. Work bottom
up and track, for each employee, how many levels its kept subtree spans:</p>
<pre><code>span = [0] * (n + 1)
promotions = 0
for employee in reversed(order[1:]):     # reports before managers
    span[employee] += 1
    if span[employee] == h - 1 and boss[employee] != 1:
        promotions += 1                 # cut it off, it now hangs from the CEO
    else:
        span[boss[employee]] = max(span[boss[employee]], span[employee])</code></pre>
<p>Why this is optimal: suppose an employee <code>v</code> reaches a span of
exactly <code>h - 1</code> and does not report to the CEO. Then
<code>v</code> is on level 3 or deeper. If nobody on the path from
<code>v</code> down to its deepest kept report is promoted, that report ends
up on level <code>h + 1</code> or deeper. So any valid answer promotes someone
on that path. Swapping that promotion for <code>v</code> itself keeps the
count and leaves less below every manager above <code>v</code>, so it never
hurts. Repeating the swap turns any optimal answer into the greedy one.</p>
<p>The rule as the report words it, moving everyone who is on level
<code>h + 1</code>, is a valid answer but not a minimal one. A manager on
level <code>h</code> with two reports on level <code>h + 1</code> costs two
moves that way, and one move if you promote the manager.</p>

<h3>Complexity</h3>
<ul>
  <li>Both levels: <code>O(n)</code> time and <code>O(n)</code> space.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li><strong>Counting edges.</strong> Returning 4 for a chain of 5 is the usual off-by-one.</li>
  <li><strong>Recursion depth in Python</strong>, on both levels.</li>
  <li><strong>Promoting a direct report of the CEO.</strong> It is already on level 2; counting it is a wasted move.</li>
  <li><strong>Simulating promotions one at a time</strong> and recomputing levels after each one. Correct when it is the greedy, but <code>O(n<sup>2</sup>)</code>.</li>
  <li><strong>Assuming <code>managers[i] &lt; reportees[i]</code></strong> or that the pairs come in level order.</li>
</ul>

<h3>Follow-ups interviewers push</h3>
<ul>
  <li><strong>Which employees?</strong> Return the promoted list instead of the count. Same pass, append instead of add.</li>
  <li><strong>The opposite question.</strong> With at most <code>k</code> promotions, how low can the height go? The count is monotone in <code>h</code>, so binary search <code>h</code> and run the greedy each time, <code>O(n log n)</code>.</li>
  <li><strong>A live org chart.</strong> Hires and transfers arrive one by one. Spans only change on the path to the CEO, so an update touches that path.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./rippling-org-chart-height.tests.json').then((module) => module.default as TestCase[]),
}
