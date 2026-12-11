import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './citadel-core-team.leetcode.json'
import referenceJavaScript from './citadel-core-team.reference.js?raw'
import referencePython from './citadel-core-team.reference.py?raw'
import starterJavaScript from './citadel-core-team.starter.js?raw'
import starterPython from './citadel-core-team.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>A firm has <code>n</code> employees. Employee <code>i</code> is in the
office from <code>startTime[i]</code> to <code>endTime[i]</code>, both ends
included.</p>
<p>Two employees <strong>overlap</strong> when there is at least one moment
when both are in the office. Hours that only touch count: someone who leaves
at 4 overlaps someone who arrives at 4.</p>
<p>You are building a team. A team needs a <strong>core employee</strong>:
one member whose hours overlap the hours of every other member. The other
members do not have to overlap each other.</p>
<p>Implement <code>maxTeamSize(startTime, endTime)</code>. Return the largest
number of employees a team can have.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= n &lt;= 2 * 10<sup>4</sup></code>, and both arrays have length <code>n</code>.</li>
  <li><code>1 &lt;= startTime[i] &lt;= endTime[i] &lt;= 10<sup>9</sup></code></li>
</ul>
<p><strong>Follow-up:</strong> comparing every pair of employees is
O(n<sup>2</sup>), and a hidden case has 15,000 employees under a time limit.
Can you count each core's team in O(log n)?</p>
`

const source = `
<p>Reported as one of the two questions of a Citadel software engineer
HackerRank online assessment, two questions in 75 minutes, taken in December
2025
(<a href="https://prachub.com/interview-experiences/citadel-software-engineer-interview-experience-hackerrank-oa-two-coding-problems-in-75-minutes" target="_blank" rel="noreferrer">PracHub interview experience</a>,
published 25 August 2026). The report does not say whether it was the intern
or the full time assessment. PracHub's
<a href="https://prachub.com/resources/citadel-swe-oa-2027-hackerrank-questions-difficulty-and-interview-timeline" target="_blank" rel="noreferrer">Citadel OA guide</a>
of 13 August 2026 lists the same question among its Citadel OA records, and
says intern candidates most often describe a HackerRank test with two
questions.</p>
<p>The task is the reported one: office hours as two arrays, a core employee
who overlaps every other member, the largest team. The report gives one
example and says an O(n<sup>2</sup>) answer fails the time limit. It gives no
limits, so the limits here are ours, and so are the examples. The report's
own notes solve it by finding the busiest moment with a sweep line. That
answers a different question (everyone overlapping everyone) and does not
give the answer the report's example expects, so this version follows the
task as worded.</p>
`

export const citadelCoreTeam: Problem = {
  slug: 'citadel-core-team',
  title: 'Largest Team Around a Core Employee',
  difficulty: 'Medium',
  budgetMinutes: 30,
  companies: ['citadel'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Intervals', 'Sorting', 'Binary search'],
  oopFocus: [
    'Read the rule again before reaching for a known pattern: the members only have to overlap the core',
    'Count what is left out instead of what is in: two disjoint groups, each one binary search',
    'Treat touching hours as overlapping, with strict comparisons on the left-out side',
  ],
  summary:
    'Office hours as intervals: pick a core employee and everyone who overlaps them. Sort the starts and the ends once, then two binary searches per employee.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [],
  hints: [
    'Fix one employee as the core. Who can join? Exactly the employees whose hours overlap the core, and nobody needs to be checked against anyone else.',
    'So the answer is the largest number of intervals that overlap any single interval, the interval itself included. Checking every pair is O(n^2), which the last case will not allow.',
    'Turn it around: who cannot join a core with hours [s, e]? The people who left before s (their end < s) and the people who arrive after e (their start > e). Nobody is in both groups.',
    'Sort all end times once and all start times once. Then "how many ends are below s" and "how many starts are above e" are one binary search each.',
    'Team size for a core is n minus those two counts. Take the largest over all cores: O(n log n).',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Do the members have to overlap each other?</strong> No, only the core. This is the whole problem. If everyone had to overlap everyone, the answer would be the busiest moment of the day, a different and more familiar question.</li>
  <li><strong>Do hours that touch count?</strong> Yes, both ends are included. So the left-out tests are strict: <code>end &lt; s</code> and <code>start &gt; e</code>.</li>
  <li><strong>Does the core count?</strong> Yes. A team of one is always possible, so the answer is at least 1.</li>
</ul>

<h3>The slow version</h3>
<p>For each employee, count the employees whose hours overlap theirs. Two
intervals overlap when each one starts no later than the other ends:</p>
<pre><code>best = 0
for i in range(n):
    team = sum(1 for j in range(n)
               if startTime[j] &lt;= endTime[i] and startTime[i] &lt;= endTime[j])
    best = max(best, team)</code></pre>
<p>Correct, and O(n<sup>2</sup>). The report says this is what timed out.</p>

<h3>Count who is left out</h3>
<p>For a core with hours <code>[s, e]</code>, an employee is left out in
exactly one of two ways: they left before the core arrived, or they arrive
after the core has left. An interval cannot do both, since its start is not
after its end. So</p>
<pre><code>team(s, e) = n - (number of ends &lt; s) - (number of starts &gt; e)</code></pre>
<p>Both counts are questions about one sorted list. The starts and the ends
do not have to stay paired for this, so sort each list on its own:</p>
<pre><code>def maxTeamSize(self, startTime, endTime):
    starts, ends = sorted(startTime), sorted(endTime)
    n = len(starts)
    best = 0
    for s, e in zip(startTime, endTime):
        left_before = bisect_left(ends, s)            # ends &lt; s
        arrive_after = n - bisect_right(starts, e)    # starts &gt; e
        best = max(best, n - left_before - arrive_after)
    return best</code></pre>
<p>O(n log n) time for the two sorts and 2n binary searches, O(n) extra
space.</p>

<h3>The trap: the busiest moment</h3>
<p>The tempting shortcut is "find the moment when the most people are in the
office" with a sweep line. That is the answer when every member must overlap
every other member. Here it undercounts. In the first example at most two
people are ever in the office together, but employee 2 overlaps two people
who never meet each other, so the team is 3. If your sweep line passes the
samples you wrote yourself and fails the judge, this is why.</p>

<h3>Other traps</h3>
<ul>
  <li><code>bisect_right(ends, s)</code> or <code>bisect_left(starts, e)</code>: both treat touching hours as not overlapping. The second example catches it.</li>
  <li>Sorting the intervals as pairs and then searching the end times of that order, which is not sorted.</li>
  <li>In JavaScript, <code>sort()</code> with no comparator sorts numbers as text.</li>
</ul>

<h3>Follow-ups the interviewer may reach for</h3>
<ul>
  <li><strong>Return the team, not its size.</strong> Remember the best core, then one pass collects everyone who overlaps it.</li>
  <li><strong>Everyone must overlap everyone.</strong> Now it is the busiest moment: sort the starts and ends as events, process a start before an end at the same time, and track the running count.</li>
  <li><strong>Employees arrive as a stream.</strong> Keep the starts and ends in two balanced trees or Fenwick trees over compressed times, and the same two counts still take O(log n).</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./citadel-core-team.tests.json').then((module) => module.default as TestCase[]),
}
