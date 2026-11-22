import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './servicenow-next-greater.leetcode.json'
import referenceJavaScript from './servicenow-next-greater.reference.js?raw'
import referencePython from './servicenow-next-greater.reference.py?raw'
import starterJavaScript from './servicenow-next-greater.starter.js?raw'
import starterPython from './servicenow-next-greater.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>You are given a server's load, sampled once a minute and stored in order,
oldest first. For each reading, find when the load next went higher.</p>
<p>Implement the following methods in the provided <code>Solution</code> class
(top-level functions in JavaScript). Each level adds one method.</p>
<p>Level 1 is the next greater element to the right. Level 2 is LeetCode 739
(how long until the load goes higher). Level 3 is LeetCode 503 (the readings
repeat every day, so the search wraps around). Level 4 is LeetCode 1944, the
same stack on a line of people instead of load readings.</p>
`

const source = `
<p>A ServiceNow Software Engineer (IC2) candidate wrote up their first
technical round on
<a href="https://leetcode.com/discuss/post/6814375/" target="_blank" rel="noreferrer">LeetCode Discuss</a>
in June 2025. Their first question was the next greater element to the
right of every array entry, with -1 where nothing to the right is bigger.
They wrote the stack solution in JavaScript in a shared editor. A ServiceNow
Software Engineer (UI) IC2 candidate
<a href="https://leetcode.com/discuss/post/6508672/" target="_blank" rel="noreferrer">reported</a>
the same question in March 2025, one of three problems in their first
round.</p>
<p>Both are IC2 reports, a level above new grad. No intern report found so far
names this question. It is here because it is the stack question that comes
up most in ServiceNow write-ups, and the
<a href="https://raw.githubusercontent.com/snehasishroy/leetcode-companywise-interview-questions/master/servicenow/all.csv" target="_blank" rel="noreferrer">ServiceNow LeetCode company list</a>
(snapshot updated August 2026) tags LeetCode 503 and 739 as well. Levels 2
and 3 are those two problems with the story painted on. They are not from
the reports.</p>
<p>Morgan Stanley: Daily Temperatures (LeetCode 739, the waiting time
question here) is in Morgan Stanley's all-time list in the <a href="https://github.com/liquidslr/leetcode-company-wise-problems" target="_blank" rel="noreferrer">liquidslr scrape of LeetCode's company tags</a> (October
2026), and Next Greater Element II (LeetCode 503) is in the <a href="https://github.com/snehasishroy/leetcode-companywise-interview-questions" target="_blank" rel="noreferrer">snehasishroy company-wise snapshot</a>. No dated
report names either.</p>
<p>Level 4 is LeetCode 1944, and ServiceNow has asked it directly. In
<a href="https://www.reddit.com/r/leetcode/comments/1ahw3xz/" target="_blank" rel="noreferrer">an r/leetcode thread</a>
of February 2024 about ServiceNow's first round for a full time Seattle SWE
role (0 to 2 years of experience, a 60 minute live HackerRank interview, not
an online assessment), a candidate who had just sat that round wrote that
they got a variation of Number of Visible People in a Queue. The first 15
minutes or so went to their resume, and the question took the rest. They
did not say how the variation differed.</p>
<p>PracHub also files it, as
<a href="https://prachub.com/interview-questions/count-visible-people-to-the-right-2" target="_blank" rel="noreferrer">Count Visible People to the Right</a>,
a Google question reported on 10 August 2026, and lists ServiceNow among the
companies that also asked it, with no round or level. The statement and the
examples here are this version's own.</p>
`

export const servicenowNextGreater: Problem = {
  slug: 'servicenow-next-greater',
  title: 'Next Higher Reading, Around the Clock, Then People in Line',
  difficulty: 'Medium',
  budgetMinutes: 50,
  companies: ['servicenow', 'morganstanley'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Stack', 'Arrays'],
  oopFocus: [
    'Keep the readings still waiting for an answer on a stack instead of scanning forward from each one',
    'Store indices on the stack, not values, so the same loop can report a value, a distance or a count',
    'Wrap around by walking the array twice, not by copying it',
  ],
  summary:
    'For each load reading, find the next higher one, then how many minutes until it, then the next higher one when the day wraps around, then how many people each person in a line can see.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 10,
      title: 'Next higher reading',
      goal: 'A stack of readings still waiting',
      description: 'The next greater element to the right of every reading.',
      statement: `
<p><code>readings[i]</code> is the load at minute <code>i</code>.</p>
<p>Implement <code>nextGreater(readings)</code>. For every minute, return the
first later reading that is strictly higher.</p>
<ul>
  <li>Strictly higher: an equal reading does not count.</li>
  <li>If no later reading is higher, the answer for that minute is <code>-1</code>.</li>
  <li>Return an array the same length as <code>readings</code>.</li>
  <li>The last reading has nothing after it, so its answer is always <code>-1</code>.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>There are 1 to 10<sup>5</sup> readings.</li>
  <li>Each reading is a whole number from 0 to 10<sup>9</sup>, so <code>-1</code> can never be a real reading.</li>
</ul>
<p><strong>Follow-up:</strong> hidden cases have 8,000 falling readings and a
tight time limit. Can you solve it in O(n) time?</p>
`,
    },
    {
      level: 2,
      minutes: 10,
      title: 'How long until it goes higher',
      goal: 'The same stack, a distance instead of a value',
      description: 'LeetCode 739: minutes until a strictly higher reading.',
      statement: `
<p>Implement <code>waitTime(readings)</code>. For every minute <code>i</code>,
return how many minutes you wait for a strictly higher reading:
<code>j - i</code> for the first <code>j &gt; i</code> with
<code>readings[j] &gt; readings[i]</code>.</p>
<ul>
  <li>If no later reading is higher, the answer is <code>0</code>.</li>
  <li>An equal reading still does not count.</li>
  <li>The answer at the last minute is always <code>0</code>.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>There are 1 to 10<sup>5</sup> readings, each a whole number from 0 to 10<sup>9</sup>.</li>
</ul>
<p><strong>Follow-up:</strong> can you compute the level 1 and level 2
answers in the same single pass?</p>
`,
    },
    {
      level: 3,
      minutes: 15,
      title: 'Around the clock',
      goal: 'Wrap around without copying the array',
      description: 'LeetCode 503: the readings repeat, so the search wraps.',
      statement: `
<p><code>readings</code> is now one day of a load pattern that repeats every
day. After the last reading comes the first one again.</p>
<p>Implement <code>nextGreaterCircular(readings)</code>. For every minute,
return the first strictly higher reading going forward, wrapping past the end
back to the start if needed.</p>
<ul>
  <li>If no reading in the whole day is higher, the answer is <code>-1</code>.</li>
  <li>The search never needs more than one full lap, since the readings repeat after that.</li>
  <li>Every copy of the day's highest reading gets <code>-1</code>.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>There are 1 to 10<sup>5</sup> readings, each a whole number from 0 to 10<sup>9</sup>.</li>
</ul>
<p><strong>Follow-up:</strong> can you solve it in O(n) time without building
a second copy of <code>readings</code>?</p>
`,
    },
    {
      level: 4,
      minutes: 15,
      title: 'Who can see whom',
      goal: 'Count the pops, plus the first taller person',
      description: 'LeetCode 1944: how many people each person in a line can see.',
      statement: `
<p>This level leaves the load readings for a line of people, a classic that
runs on the same stack. <code>heights[i]</code> is the height of person
<code>i</code>. Everyone faces right, and no two people have the same
height.</p>
<p>Person <code>i</code> can see person <code>j</code> to their right
(<code>i &lt; j</code>) when everyone standing between them is shorter than
both of them. Two people standing next to each other always see each
other.</p>
<p>Implement <code>canSeePersonsCount(heights)</code>. Return an array where
entry <code>i</code> is how many people person <code>i</code> can see.</p>
<ul>
  <li>Only people to the right count, so the last person always gets <code>0</code>.</li>
  <li>Return an array the same length as <code>heights</code>.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>There are 1 to 10<sup>5</sup> people.</li>
  <li>Heights are distinct whole numbers from 1 to 10<sup>5</sup>.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case has 8,000 people whose heights
only fall, then one person taller than all of them. Checking every pair is
about 32 million steps. Can you do it in O(n)?</p>
`,
    },
  ],
  hints: [
    'Level 1: a reading only needs an answer once something higher arrives. Keep the minutes that are still waiting on a stack.',
    'When a new reading comes in, pop every waiting minute whose reading is lower: the new reading is their answer. Then push the new minute.',
    'The waiting readings never increase from the bottom of the stack to the top, which is why one comparison with the top is enough to stop popping.',
    'Each index is pushed once and popped at most once, so the whole thing is O(n) even though there is a loop inside a loop.',
    'Level 2: push indices instead of values. When index j is popped by index i, its answer is i - j.',
    'Level 3: loop i from 0 to 2n - 1 and read readings[i % n]. Push only while i < n. Whatever is still on the stack at the end is a day high and keeps -1.',
    'Level 4: once someone taller than person i stands to their right, i sees nobody past that person. So walk left to right and keep the people who can still see someone new on the same kind of stack.',
    'When person j arrives, every shorter person on the stack sees j and is hidden behind j from then on: add 1 to each and pop them. If someone is left on the stack, that taller person sees j over the ones just popped, so add 1 to them as well.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Strictly greater or greater or equal?</strong> Strictly. An equal reading is not an answer, and it changes the pop condition from <code>&lt;</code> to <code>&lt;=</code> if the interviewer says otherwise.</li>
  <li><strong>What if nothing is higher?</strong> <code>-1</code> at levels 1 and 3, <code>0</code> at level 2. Safe here because readings are never negative.</li>
  <li><strong>Print or return?</strong> The report says "print". Return the array and offer to print it.</li>
  <li><strong>How big?</strong> Up to 10<sup>5</sup> readings, which rules out the O(n<sup>2</sup>) scan.</li>
  <li><strong>Level 4: can two people be the same height?</strong> Not here. Ask anyway, because an equal height changes who blocks the view.</li>
</ul>

<h3>Level 1: the monotonic stack</h3>
<pre><code>def nextGreater(self, readings):
    answer = [-1] * len(readings)
    waiting = []                      # indices with no answer yet
    for i, value in enumerate(readings):
        while waiting and readings[waiting[-1]] &lt; value:
            answer[waiting.pop()] = value
        waiting.append(i)
    return answer</code></pre>
<p>Every index on the stack is still looking for something higher. If a new
reading is higher than the top, it is the first higher reading for that
index, because everything between them was lower or equal (otherwise the
index would have been popped earlier). So the stack, read from bottom to top,
never increases, and the inner loop stops at the first reading that is not
lower. Each index is pushed once and popped at most once: O(n) time and O(n)
space.</p>
<p>The brute force checks every later reading from every reading. On a load
that only falls, that is n(n - 1) / 2 comparisons. Say it first, then say why
the stack beats it.</p>

<h3>Level 2: indices, not values</h3>
<pre><code>def waitTime(self, readings):
    answer = [0] * len(readings)
    waiting = []
    for i, value in enumerate(readings):
        while waiting and readings[waiting[-1]] &lt; value:
            j = waiting.pop()
            answer[j] = i - j
        waiting.append(i)
    return answer</code></pre>
<p>Nothing new except what is written into the answer. This is why it pays to
push indices at level 1: from an index you can read the value, the distance,
or anything else about that minute.</p>

<h3>Level 3: two laps, one push each</h3>
<pre><code>def nextGreaterCircular(self, readings):
    n = len(readings)
    answer = [-1] * n
    waiting = []
    for i in range(2 * n):
        value = readings[i % n]
        while waiting and readings[waiting[-1]] &lt; value:
            answer[waiting.pop()] = value
        if i &lt; n:
            waiting.append(i)
    return answer</code></pre>
<p>Going around once more lets every index see every other reading. The
second lap only pops, so each index is still pushed once and popped at most
once: O(n). What is left on the stack at the end is every copy of the
highest reading, which correctly keeps <code>-1</code>.</p>

<h3>Level 4: count the pops</h3>
<pre><code>def canSeePersonsCount(self, heights):
    answer = [0] * len(heights)
    waiting = []
    for i, height in enumerate(heights):
        while waiting and heights[waiting[-1]] &lt; height:
            answer[waiting.pop()] += 1
        if waiting:
            answer[waiting[-1]] += 1
        waiting.append(i)
    return answer</code></pre>
<p>The stack holds the people who can still see someone new, the ones no
taller person to their right hides yet. Their heights fall from the bottom
of the stack to the top, and only shorter people stand between one entry and
the next. When person <code>j</code> arrives, each shorter person on top sees
<code>j</code>, because everyone between them is shorter still. They can
never see past <code>j</code>, so they get one more and leave. The first
taller person left sees <code>j</code> over the people just popped and
stays. Everyone below that one is hidden behind it. Each person is pushed
once and popped at most once: O(n).</p>
<p>Walking from the right works too. Keep the heights the current person
could see, pop and count the shorter ones, and add one more if someone taller
is left. Both versions count the pops, plus the first taller person.</p>

<h3>Complexity</h3>
<ul>
  <li>Levels 1 and 2: O(n) time, O(n) space for the stack and the answer.</li>
  <li>Level 3: O(n) time (2n steps), O(n) space, no copy of the array.</li>
  <li>Level 4: O(n) time, O(n) space.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Popping on <code>&lt;=</code>, which gives an equal reading as the answer.</li>
  <li>Storing values on the stack at level 1, then finding at level 2 that you cannot get the distance back.</li>
  <li>Level 3: pushing on the second lap too. The answers happen to stay right, but the stack doubles and an interviewer will ask why. The second lap only has to settle what the first lap left behind.</li>
  <li>Level 3: going around more than twice "to be safe", or copying the array three times.</li>
  <li>Calling it O(n<sup>2</sup>) because of the nested loop. Count pushes and pops, not loops.</li>
  <li>Level 4: forgetting the taller person left on the stack after the pops. They see the newcomer too.</li>
  <li>Level 4: adding one for every taller person on the stack instead of only the top one. Everyone under the top is hidden behind it.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Next smaller element</strong>, or the previous greater one: flip the comparison, or walk right to left.</li>
  <li><strong>Two arrays</strong> (LeetCode 496): answer for a subset of the values using a map from value to its next greater.</li>
  <li><strong>Stock span</strong> (LeetCode 901): the same stack fed one price at a time.</li>
  <li><strong>Largest rectangle in a histogram</strong> (LeetCode 84): previous and next smaller bar from two stack passes.</li>
  <li><strong>Level 4 with repeated heights</strong> (the PracHub follow-up): an equal height blocks the view past it, so pop on <code>&lt;=</code>. The taller person left on the stack then sees the newcomer only if the last person popped was strictly shorter than the newcomer.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./servicenow-next-greater.tests.json').then((module) => module.default as TestCase[]),
}
