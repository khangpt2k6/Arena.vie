import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './morganstanley-delete-and-earn.leetcode.json'
import referenceJavaScript from './morganstanley-delete-and-earn.reference.js?raw'
import referencePython from './morganstanley-delete-and-earn.reference.py?raw'
import starterJavaScript from './morganstanley-delete-and-earn.starter.js?raw'
import starterPython from './morganstanley-delete-and-earn.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Dynamic programming questions where taking one thing rules out its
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
<p>Level 3 is House Robber II (LeetCode 213). PracHub files it as
<a href="https://prachub.com/interview-questions/maximize-a-nonadjacent-selection-around-a-circle" target="_blank" rel="noreferrer">Maximize a Nonadjacent Selection around a Circle</a>,
a Google question reported on 1 October 2026, and lists ServiceNow among the
companies that also asked it. The page gives no round or level for
ServiceNow.</p>
`

export const morganstanleyDeleteAndEarn: Problem = {
  slug: 'morganstanley-delete-and-earn',
  title: 'House Robber, Delete and Earn, Then Houses in a Circle',
  difficulty: 'Medium',
  budgetMinutes: 45,
  companies: ['morganstanley', 'servicenow'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Dynamic programming', 'Arrays', 'Counting'],
  oopFocus: [
    'Write the take-or-skip recurrence before any code',
    'Shrink a DP table to the two numbers it actually reads',
    'Turn a new problem into one you have solved by changing what you index on',
  ],
  summary:
    'The most you can take from a row when no two neighbours can both be taken (LeetCode 198), then Delete and Earn (LeetCode 740), which is the same DP over values instead of positions, then the same street bent into a circle (LeetCode 213).',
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
    {
      level: 3,
      minutes: 10,
      title: 'Houses in a circle',
      goal: 'Break the circle into two rows',
      description: 'LeetCode 213: the first and last houses are neighbours.',
      statement: `
<p>Back to the street of level 1, but it is now a circle: the last house
stands next to the first one. <code>nums[i]</code> is still the cash in
house <code>i</code>, and no two neighbouring houses can both be taken. So
the first and the last house can no longer both be taken.</p>
<p>Implement <code>robCircle(nums)</code>. Return the most cash you can
take.</p>
<ul>
  <li>With one house there is no neighbour to worry about, so take it.</li>
  <li>LeetCode 213 calls this <code>rob(nums)</code>. Here it gets its own name, so level 1 keeps <code>rob</code>.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>There are 1 to 100 houses.</li>
  <li>Every house holds 0 to 1000.</li>
</ul>
<p><strong>Follow-up:</strong> hidden cases have 100 houses, so trying every
subset is out. Can you solve it in O(n) time with what you wrote for
level 1?</p>
`,
    },
  ],
  hints: [
    'Level 1: look at the last house. Either you take it, and then the best you can add is the best answer for the houses up to two before it, or you skip it, and the answer is the best for the houses up to one before.',
    'best[i] = max(best[i - 1], best[i - 2] + nums[i]). You only ever read the last two values, so keep two variables.',
    'Level 2: once you take one x, taking the other copies of x costs nothing more, because the x - 1s and x + 1s are already gone. So decide per value, not per entry.',
    'Let earn[v] be v times the number of copies of v. Choosing values with no two consecutive is exactly level 1 on the array earn[0..max].',
    'Level 3: the first and last houses cannot both be taken, so every valid choice leaves at least one of them alone. Try each case.',
    'Leaving the last house alone leaves a plain row, houses 0 to n - 2, and leaving the first alone leaves houses 1 to n - 1. Run level 1 on both and keep the larger. A single house needs its own check.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Can a value be zero or negative?</strong> Level 1 allows zeros. Negative cash never helps, since you would just skip that house. Ask if it comes up.</li>
  <li><strong>In level 2, do the removed neighbours earn anything?</strong> No. Only the entry you pick earns its value.</li>
  <li><strong>Must you use every entry?</strong> No. You can stop at any time.</li>
  <li><strong>In level 3, can the circle have one house?</strong> Yes. It has no neighbour, so the answer is that house.</li>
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

<h3>Level 3: break the circle</h3>
<p>The circle adds one rule: house 0 and house n - 1 cannot both be taken.
So every valid choice leaves at least one of them alone. If it leaves house
n - 1 alone, what remains is a plain row, houses 0 to n - 2, and level 1
solves it. If it leaves house 0 alone, the row is houses 1 to n - 1. The
answer is the better of the two rows.</p>
<pre><code>def robCircle(self, nums):
    if len(nums) == 1:
        return nums[0]
    return max(self.rob(nums[:-1]), self.rob(nums[1:]))</code></pre>
<p>One house needs its own line: both rows are empty then, and would give 0.
O(n) time. The two slices cost O(n) space. If the interviewer wants O(1),
run the level 1 loop over an index range instead of a copy.</p>

<h3>Common traps</h3>
<ul>
  <li>Level 1: greedy choices, such as taking every other house, or always the bigger of two neighbours. <code>[6, 2, 1, 8]</code> needs two skips in a row.</li>
  <li>Level 1: plain recursion without memo is O(2<sup>n</sup>) and times out on the big case.</li>
  <li>Level 2: simulating the game, picking the biggest value first. With <code>[3, 4, 4, 5, 3, 3]</code> that takes the 5 and the 4s are gone, but the best answer takes the 3s and the 5.</li>
  <li>Level 2: running level 1 on the sorted distinct values as if they were neighbours, so 2 and 7 block each other.</li>
  <li>Level 3: dropping both end houses at once, <code>rob(nums[1:-1])</code>. With <code>[10, 1, 2, 1]</code> that gives 2, but taking the 10 and the 2 gives 12.</li>
  <li>Level 3: forgetting the single house. Both rows are empty, and the answer comes out 0.</li>
</ul>

<h3>Follow-ups the interviewer may reach for</h3>
<ul>
  <li><strong>The houses form a binary tree</strong> (LeetCode 337). A parent and its child cannot both be taken. Each node returns two totals, the best with itself taken and the best without it, and its parent combines its children's pairs.</li>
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
