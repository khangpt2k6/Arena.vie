import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './morganstanley-delete-and-earn.leetcode.json'
import referenceJavaScript from './morganstanley-delete-and-earn.reference.js?raw'
import referencePython from './morganstanley-delete-and-earn.reference.py?raw'
import starterJavaScript from './morganstanley-delete-and-earn.starter.js?raw'
import starterPython from './morganstanley-delete-and-earn.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Two dynamic programming questions where taking one thing rules out its
neighbours. Implement the following methods in the provided
<code>Solution</code> class (top-level functions in JavaScript). Each level
adds one method.</p>
`

const source = `
<p>Delete and Earn (LeetCode 740) leads Morgan Stanley's three and six month
lists in the
<a href="https://github.com/snehasishroy/leetcode-companywise-interview-questions" target="_blank" rel="noreferrer">snehasishroy company-wise snapshot</a>
(August 2026), and it is tenth on the all-time list in the
<a href="https://github.com/liquidslr/leetcode-company-wise-problems" target="_blank" rel="noreferrer">liquidslr scrape</a>
(October 2026). A Technology Apprenticeship candidate for the 2027 batch in
India
<a href="https://leetcode.com/discuss/post/7894986/" target="_blank" rel="noreferrer">posted on LeetCode Discuss</a>
in April 2026 that a variant of it was in their online assessment, which
is likely what drives the recent list.</p>
<p>House Robber (LeetCode 198) was one of three coding questions in the
Code to Give assessment of February 2025, per
<a href="https://leetcode.com/discuss/post/6459303/" target="_blank" rel="noreferrer">another LeetCode Discuss post</a>.
Both reports are from India. In the US, a Technology Summer Analyst review
on Glassdoor (May 2025, read only as a search summary) names a medium DP
question in the interview next to 3Sum. Level 1 is the standard warm-up for
level 2, which becomes the same DP once you see it. The statements and the
examples here are this version's own.</p>
`

export const morganstanleyDeleteAndEarn: Problem = {
  slug: 'morganstanley-delete-and-earn',
  title: 'House Robber, Then Delete and Earn',
  difficulty: 'Medium',
  budgetMinutes: 35,
  companies: ['morganstanley'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Dynamic programming', 'Arrays', 'Counting'],
  oopFocus: [
    'Write the take-or-skip recurrence before any code',
    'Shrink a DP table to the two numbers it actually reads',
    'Turn a new problem into one you have solved by changing what you index on',
  ],
  summary:
    'The most you can take from a row when no two neighbours can both be taken (LeetCode 198), then Delete and Earn (LeetCode 740), which is the same DP over values instead of positions.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'House Robber',
      goal: 'Take this one or skip it, and remember two totals',
      description: 'LeetCode 198: no two neighbours.',
      statement: `
<p>A street has a row of houses, and <code>nums[i]</code> is the cash in
house <code>i</code>. You may take the cash from any set of houses, as long
as no two of them stand next to each other.</p>
<p>Implement <code>rob(nums)</code>. Return the most cash you can take.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>There are 1 to 3 * 10<sup>4</sup> houses.</li>
  <li>Every house holds 0 to 400.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case has 30,000 houses. Trying
every subset is out, and so is recursion without memo. Can you do it in
O(n) time and O(1) extra space?</p>
`,
    },
    {
      level: 2,
      minutes: 20,
      title: 'Delete and Earn',
      goal: 'Group by value, then it is level 1 again',
      description: 'LeetCode 740: taking a value deletes its neighbours.',
      statement: `
<p>You are given an array of positive integers <code>nums</code>. You play
a game. In each move you pick one remaining entry with value
<code>x</code>, earn <code>x</code> points, and remove that entry. Every
remaining entry equal to <code>x - 1</code> or <code>x + 1</code> is removed
too, and earns nothing.</p>
<p>Implement <code>deleteAndEarn(nums)</code>. You may stop at any time.
Return the most points you can earn.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>nums</code> has 1 to 2 * 10<sup>4</sup> entries.</li>
  <li>Every entry is from 1 to 10<sup>4</sup>.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case has 20,000 entries spread
over values up to 10,000. Can you do it in O(n + max value) time?</p>
`,
    },
  ],
  hints: [
    'Level 1: look at the last house. Either you take it, and then the best you can add is the best answer for the houses up to two before it, or you skip it, and the answer is the best for the houses up to one before.',
    'best[i] = max(best[i - 1], best[i - 2] + nums[i]). You only ever read the last two values, so keep two variables.',
    'Level 2: once you take one x, taking the other copies of x costs nothing more, because the x - 1s and x + 1s are already gone. So decide per value, not per entry.',
    'Let earn[v] be v times the number of copies of v. Choosing values with no two consecutive is exactly level 1 on the array earn[0..max].',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Can a value be zero or negative?</strong> Level 1 allows zeros. Negative cash never helps, since you would just skip that house. Ask if it comes up.</li>
  <li><strong>In level 2, do the removed neighbours earn anything?</strong> No. Only the entry you pick earns its value.</li>
  <li><strong>Must you use every entry?</strong> No. You can stop at any time.</li>
</ul>

<h3>Level 1: take or skip</h3>
<p>Look at the houses one at a time. For house <code>i</code> there are
two choices. Take it, and the previous house must be skipped, so the total
is the best for the first <code>i - 1</code> houses with the last one
skipped, plus <code>nums[i]</code>. Or skip it, and the total is the best
for the first <code>i - 1</code> houses. That gives</p>
<pre><code>best[i] = max(best[i - 1], best[i - 2] + nums[i])</code></pre>
<p>Only two earlier values are ever read, so two variables do it:</p>
<pre><code>def rob(self, nums):
    skip, take = 0, 0
    for x in nums:
        skip, take = take, max(take, skip + x)
    return take</code></pre>
<p>After each step, <code>take</code> is the best total for the houses so
far, and <code>skip</code> is the best total for the houses before the
current one, which is exactly what may be added to the next house. O(n)
time, O(1) space.</p>

<h3>Level 2: index by value</h3>
<p>The game looks different, but two facts turn it into level 1:</p>
<ul>
  <li>Once you take one <code>x</code>, the other copies of <code>x</code> are free. Taking them removes only more <code>x - 1</code> and <code>x + 1</code> entries, which are already gone. So for each value, you take all its copies or none.</li>
  <li>Taking value <code>x</code> forbids <code>x - 1</code> and <code>x + 1</code>, and nothing else. On the number line, that is "no two neighbours".</li>
</ul>
<p>So build <code>earn[v] = v * count(v)</code> for every v from 0 to the
largest value, and run level 1 on it:</p>
<pre><code>def deleteAndEarn(self, nums):
    earn = [0] * (max(nums) + 1)
    for x in nums:
        earn[x] += x
    return self.rob(earn)</code></pre>
<p>O(n + m) time and O(m) space, where m is the largest value. When values
can be huge but few are distinct, sort the distinct values instead and
apply the recurrence only between neighbours that differ by exactly 1;
values with a gap between them do not interact.</p>

<h3>Common traps</h3>
<ul>
  <li>Level 1: greedy choices, such as taking every other house, or always the bigger of two neighbours. <code>[6, 2, 1, 8]</code> needs two skips in a row.</li>
  <li>Level 1: plain recursion without memo is O(2<sup>n</sup>) and times out on the big case.</li>
  <li>Level 2: simulating the game, picking the biggest value first. With <code>[3, 4, 4, 5, 3, 3]</code> that takes the 5 and the 4s are gone, but the best answer takes the 3s and the 5.</li>
  <li>Level 2: running level 1 on the sorted distinct values as if they were neighbours, so 2 and 7 block each other.</li>
</ul>

<h3>Follow-ups the interviewer may reach for</h3>
<ul>
  <li><strong>The houses stand in a circle.</strong> The first and last are now neighbours. Run level 1 twice, once without the first house and once without the last, and take the larger (LeetCode 213).</li>
  <li><strong>Return which houses to take.</strong> Keep the full <code>best</code> array and walk back from the end: house i was taken where <code>best[i] != best[i - 1]</code>.</li>
  <li><strong>Values up to 10<sup>9</sup>.</strong> The earn array no longer fits. Sort the distinct values and run the recurrence over them as described above.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./morganstanley-delete-and-earn.tests.json').then((module) => module.default as TestCase[]),
}
