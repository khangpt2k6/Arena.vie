import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './adobe-processing-time.leetcode.json'
import referenceJavaScript from './adobe-processing-time.reference.js?raw'
import referencePython from './adobe-processing-time.reference.py?raw'
import starterJavaScript from './adobe-processing-time.starter.js?raw'
import starterPython from './adobe-processing-time.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>The task of LeetCode 2895, Minimum Processing Time. Machines with four
cores each become free at different times, and four times as many tasks
need to run, one per core. Hand out the tasks so the last one finishes as
early as possible. One method on <code>class Solution</code> in Python, or one
function in JavaScript.</p>
`

const source = `
<p>An Adobe Software Engineer Intern candidate posted on
<a href="https://www.interviewdb.io/warren/adobe-software-engineer-intern-coding-onsite-7a096353" target="_blank" rel="noreferrer">InterviewDB</a>
that their coding interview on 14 October 2025 was LeetCode 2895, Minimum
Processing Time, which they rated medium, with a link to
<a href="https://leetcode.com/problems/minimum-processing-time/description/" target="_blank" rel="noreferrer">the problem</a>.
The post is short: the question, the link, and nothing about follow-ups or
the language. It is readable on the public
<a href="https://www.interviewdb.io/warren/company/adobe" target="_blank" rel="noreferrer">Adobe page</a>
of InterviewDB. The task here is the same as LeetCode 2895. The wording and
the examples are this version's own.</p>
`

export const adobeProcessingTime: Problem = {
  slug: 'adobe-processing-time',
  title: 'Minimum Processing Time',
  difficulty: 'Medium',
  budgetMinutes: 30,
  companies: ['adobe'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Greedy', 'Sorting', 'Arrays'],
  oopFocus: [
    'Notice that four tasks on one processor finish when the longest one does',
    'Sort both lists in opposite directions and pair them up',
    'Prove the pairing with a swap argument before coding it',
  ],
  summary:
    'Give each processor four tasks so the last one finishes as early as possible: the earliest free processor takes the four longest tasks.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 30,
      title: 'Assign the tasks',
      goal: 'Earliest processor, longest tasks',
      description: 'The LeetCode 2895 task.',
      statement: `
<p>A batch job runs on <code>n</code> machines. Machine <code>i</code> is
busy until time <code>processorTime[i]</code>. After that its four cores
are free, and each core will run one task. The batch has exactly
<code>4 * n</code> tasks, and task <code>j</code> keeps a core busy for
<code>tasks[j]</code> time units.</p>
<p>Decide which machine runs which tasks. Every core gets one task, and
the four tasks of a machine all start the moment it is free. Return the
earliest time by which the whole batch can be finished.</p>
<ul>
  <li>A machine takes exactly 4 tasks, no more and no fewer.</li>
  <li>A task on machine <code>i</code> ends at <code>processorTime[i] + tasks[j]</code>.</li>
</ul>
<p>Write <code>minProcessingTime(processorTime, tasks)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>There are 1 to 25,000 machines, and <code>tasks</code> holds exactly four entries per machine.</li>
  <li>Free times are between 0 and 10<sup>9</sup>, task lengths between 1 and 10<sup>9</sup>.</li>
</ul>
<p><strong>Follow-up:</strong> trying assignments, or matching each
processor by scanning every task left, is O(n<sup>2</sup>) or worse. A hidden
case has 20,000 tasks with a time limit. Can you do it with two sorts and
one pass?</p>
`,
    },
  ],
  hints: [
    'Four tasks on one processor start together, so that processor is done when its longest task is done. The three shorter ones are free riders.',
    'So the four longest tasks should share a processor: then only one of them sets that processor\'s finish time, and the other three cost nothing extra.',
    'Which processor should take them? The one that is free first. Then the next four longest go to the next processor, and so on.',
    'Sort processorTime ascending and tasks descending. Processor i gets tasks 4i to 4i + 3, and finishes at processorTime[i] + tasks[4i]. The answer is the largest of those.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Does a processor have to wait for its first task before starting the next?</strong> No. Four cores, four tasks, all at once.</li>
  <li><strong>Can a processor take fewer than 4 tasks?</strong> No. There are exactly 4n tasks for 4n cores, so every core gets one.</li>
  <li><strong>How large is the answer?</strong> Up to 2 * 10<sup>9</sup>, which still fits in a signed 32 bit int (the limit is about 2.147 * 10<sup>9</sup>), but only just. Summing finish times instead of taking the maximum would overflow it.</li>
</ul>

<h3>The idea</h3>
<p>A processor that gets tasks t<sub>1</sub> &gt;= t<sub>2</sub> &gt;=
t<sub>3</sub> &gt;= t<sub>4</sub> finishes at its start time plus
t<sub>1</sub>. So the question is really which task is the longest on each
processor, and the best you can do is to make the long tasks share
processors so that as few of them as possible set a finish time.</p>
<p>Two things are then true of some best assignment:</p>
<ul>
  <li><strong>The longest tasks group together.</strong> Sorted from longest, tasks 0 to 3 go to one processor, 4 to 7 to another, and so on. If a processor's longest task sat in a group with a shorter task while a longer one was on another processor, swapping them cannot raise either finish time.</li>
  <li><strong>The earliest processor takes the longest group.</strong> If processor a starts no later than b, and b has the longer group, swapping the groups gives finish times start<sub>a</sub> + long and start<sub>b</sub> + short, whose maximum is no larger than start<sub>b</sub> + long, the old maximum.</li>
</ul>
<pre><code>def minProcessingTime(self, processorTime, tasks):
    processors = sorted(processorTime)
    tasks = sorted(tasks, reverse=True)
    return max(p + tasks[4 * i] for i, p in enumerate(processors))</code></pre>
<p>Two sorts, O(n log n), and one pass. Only every fourth task is read in
the pass, because the other three on each processor never decide
anything.</p>

<h3>Common traps</h3>
<ul>
  <li>Giving the longest task to the processor that is free first, then the next longest to the next processor, round robin. That spreads the long tasks out and makes several of them set a finish time.</li>
  <li>Sorting both lists the same way, which pairs the latest processor with the longest tasks.</li>
  <li>Taking <code>tasks[4 * i + 3]</code>, the shortest of the group, instead of the longest.</li>
  <li>In JavaScript, <code>sort()</code> without a comparator sorts numbers as strings.</li>
</ul>

<h3>Follow-ups the interviewer may reach for</h3>
<ul>
  <li><strong>k cores instead of 4.</strong> Same idea with groups of k: <code>max(p[i] + tasks[k * i])</code>.</li>
  <li><strong>Each processor has its own number of cores.</strong> The pairing argument breaks. Binary search on the finish time T: processor i can take up to cores[i] tasks of length at most T - p[i]. Hand the longest tasks to the processors that can take the longest ones and check that everything fits.</li>
  <li><strong>Tasks arrive over time.</strong> Now it is a scheduling problem: a min heap of the times at which cores become free, and each task goes to the earliest free core.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./adobe-processing-time.tests.json').then((module) => module.default as TestCase[]),
}
