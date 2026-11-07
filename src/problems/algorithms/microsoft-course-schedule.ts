import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './microsoft-course-schedule.leetcode.json'
import referenceJavaScript from './microsoft-course-schedule.reference.js?raw'
import referencePython from './microsoft-course-schedule.reference.py?raw'
import starterJavaScript from './microsoft-course-schedule.starter.js?raw'
import starterPython from './microsoft-course-schedule.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Three problems about events that must happen in order. Levels 1 and 2 are
deploy jobs on a fleet of servers, where a job can run only after the jobs it
depends on. Level 3 is a race where you only know who beat whom.</p>
<p>Implement the following methods in the provided <code>Solution</code>
class (top-level functions in JavaScript). Each level adds one method.</p>
`

const source = `
<p>A Microsoft SWE intern candidate in Redmond wrote on
<a href="https://www.glassdoor.com/Interview/Microsoft-Interview-E1651-RVW99053321.htm" target="_blank" rel="noreferrer">Glassdoor</a>
(July 2025) that the final round asked Course Schedule, LeetCode 207. A
Dublin intern candidate wrote on
<a href="https://www.glassdoor.com/Interview/Microsoft-Interview-E1651-RVW101324958.htm" target="_blank" rel="noreferrer">Glassdoor</a>
(November 2025) that they got "topological sort on server scheduling",
which is why the jobs here run on servers. Level 2 is LeetCode 210, the
usual follow-up: return an order, not just yes or no.</p>
<p>Level 3 is from an India on-campus intern report on
<a href="https://leetcode.com/discuss/post/8526095/" target="_blank" rel="noreferrer">LeetCode Discuss</a>
(September 2026), asked by a Principal Engineer: given results of the form
"A finished before B", is the data valid, is it complete, and who came
first and last. The report gives the question in a sentence, so the return
shape here is this version's choice. It is close to LeetCode 444, Sequence
Reconstruction.</p>
<p>Google asks dependency ordering as well. In a 1point3acres thread of 7
October 2025,
<a href="https://www.1point3acres.com/interview/thread/1149091" target="_blank" rel="noreferrer">a Google Summer 2026 SDE intern video round</a>,
the poster pointed readers to LeetCode 2050, which adds a duration to every
job and asks for the finishing time. The
<a href="https://www.1point3acres.com/interview/problems/company/google" target="_blank" rel="noreferrer">1point3acres Google bank</a>
lists course schedule variants with 5 reports, last on 4 October 2026, no
level given.</p>
<p>LinkedIn asks Course Schedule II variants as well: a
<a href="https://leetcode.com/discuss/post/8475477/linkedin-senior-software-engineer-bangal-2htf/" target="_blank" rel="noreferrer">senior loop</a>
used one as a bonus question (August 2026), and an
<a href="https://leetcode.com/discuss/post/7246767/linkedin-interview-experience-3-yoe-link-kuug/" target="_blank" rel="noreferrer">Applications loop</a>
had one in the second coding round (October 2025). Both are full time.</p>
<p>Tesla asks it too. A Tesla Software Engineer Intern wrote on
<a href="https://leetcode.com/discuss/post/5571563/tesla-software-engineer-intern-interview-1ijr/" target="_blank" rel="noreferrer">LeetCode Discuss</a>
in August 2024 that their 45 minute round had an introduction, database
questions and one LeetCode medium close to Course Schedule but simpler.</p>
<p>Adobe asks the same shape. PracHub lists
<a href="https://prachub.com/coding-questions/determine-task-order-with-prerequisites" target="_blank" rel="noreferrer">an Adobe question</a>
that orders tasks by their prerequisites, and links it from its
<a href="https://prachub.com/resources/adobe-swe-intern-oa-guide-coding-questions-resume-screening-and-what-comes-next" target="_blank" rel="noreferrer">Adobe SWE intern OA guide</a>
of 16 August 2026. Neither page says the level.</p>
<p>Amazon asks it under other names. An SDE intern candidate on
<a href="https://leetcode.com/discuss/post/7637397/" target="_blank" rel="noreferrer">LeetCode Discuss</a>
(March 2026) got a dependency problem with no example ready, drew one with
the interviewer, and found it was a topological sort. The input was
promised to have no cycles.</p>
<p>LeetCode 210 is also on MongoDB's LeetCode company list (the
<a href="https://github.com/snehasishroy/leetcode-companywise-interview-questions/tree/master/mongodb" target="_blank" rel="noreferrer">GitHub snapshot</a>
updated in August 2026), with no dated report or level.</p>
<p>Intuit asks level 2 in another shape. PracHub lists
<a href="https://prachub.com/interview-questions/produce-valid-student-lineup-from-parent-array" target="_blank" rel="noreferrer">"Produce valid student lineup from parent array"</a>
as an Intuit Software Engineer online assessment question dated 11 February
2026: a parent array with <code>-1</code> for the roots, every parent ahead
of its children, and the lexicographically smallest valid order. That is
level 2 where each job waits on at most one other, so the same min-heap
answers it. A
<a href="https://www.1point3acres.com/interview/thread/1163280" target="_blank" rel="noreferrer">1point3acres summary</a>
of a US new grad Intuit OA (30 January 2026) mentions a Student Arrangement
question that may be the same one. Both are full time OAs, and the full
statement is locked.</p>
`

export const microsoftCourseSchedule: Problem = {
  slug: 'microsoft-course-schedule',
  title: 'Job Dependencies, Then Race Results',
  difficulty: 'Medium',
  budgetMinutes: 40,
  companies: ['microsoft', 'google', 'linkedin', 'tesla', 'adobe', 'amazon', 'mongodb', 'intuit'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Graphs', 'Topological sort', 'BFS', 'Heap'],
  oopFocus: [
    'Turn the dependency list into an adjacency list and an in-degree count first',
    'Detect a cycle by counting what got processed, not by searching for it',
    'Know what makes a topological order unique: one ready node at every step',
  ],
  summary:
    'Can every deploy job run given its dependencies (LeetCode 207), the order to run them with the smallest ready id first (LeetCode 210), then whether race results contradict each other or fix one finishing order.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'Can every job run?',
      goal: 'Find out if the dependencies have a cycle',
      description: 'LeetCode 207 with jobs on servers.',
      statement: `
<p>A deploy has <code>numJobs</code> jobs, numbered <code>0</code> to
<code>numJobs - 1</code>. You are given <code>dependencies</code>, where
<code>dependencies[i] = [a, b]</code> means job <code>a</code> can start
only after job <code>b</code> has finished.</p>
<p>Implement <code>canFinish(numJobs, dependencies)</code>. Return
<code>true</code> if some order runs every job, and <code>false</code>
otherwise.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= numJobs &lt;= 8000</code></li>
  <li><code>0 &lt;= dependencies.length &lt;= 10<sup>4</sup></code></li>
  <li><code>0 &lt;= a, b &lt; numJobs</code></li>
  <li>A pair may repeat, and <code>a</code> may equal <code>b</code>: a job that waits for itself can never run.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case is a single chain of 8,000
jobs. Python's default recursion limit is 1,000. Can your solution handle
this case?</p>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'The run order',
      goal: 'Return the order, smallest ready job first',
      description: 'LeetCode 210, made deterministic.',
      statement: `
<p>The input is the same as level 1.</p>
<p>Implement <code>jobOrder(numJobs, dependencies)</code>. Return the order
in which the scheduler runs the jobs, or an empty list if no order runs them
all.</p>
<ul>
  <li>The scheduler runs one job at a time.</li>
  <li>Each time it picks the next job, it takes the smallest job id among the jobs whose dependencies have all finished.</li>
  <li>This makes the answer unique, so the judge checks it exactly.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The level 1 constraints hold.</li>
</ul>
<p><strong>Follow-up:</strong> one hidden case has 6,000 jobs and only
3,000 dependencies, so thousands of jobs are ready at once. Scanning every
job to find the smallest ready one at each step is O(n<sup>2</sup>). Can you
find the smallest ready id in O(log n)?</p>
`,
    },
    {
      level: 3,
      minutes: 10,
      title: 'Race results',
      goal: 'Tell a contradiction from a gap from a full answer',
      description: 'Pairwise results: valid, complete, and the finishing order.',
      statement: `
<p>A race is over, and the results are given as pairs.
<code>results[i] = [x, y]</code> means racer <code>x</code> finished before
racer <code>y</code>. The racers are exactly the names that appear in
<code>results</code>, and there were no ties.</p>
<p>Implement <code>finishOrder(results)</code>. Return:</p>
<ul>
  <li><code>["INVALID"]</code> if the results contradict each other, so that no finishing order agrees with all of them.</li>
  <li>Otherwise, <code>["INCOMPLETE"]</code> if more than one finishing order agrees with all of them.</li>
  <li>Otherwise, the one finishing order, first place first.</li>
</ul>
<p>A contradiction takes priority: results that are both contradictory and
incomplete return <code>["INVALID"]</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= results.length &lt;= 5000</code></li>
  <li>Names are 1 to 10 lowercase English letters, so they never clash with the two uppercase answers.</li>
  <li>In each pair the two names differ. A pair may repeat.</li>
</ul>
<p><strong>Follow-up:</strong> who came first and who came last? When the
order is unique, those are its two ends. When it is not, can you still name
the winner?</p>
`,
    },
  ],
  hints: [
    'Build two things from the pairs: for every job, the list of jobs that wait on it, and a count of how many jobs it still waits for.',
    'Start with every job whose count is zero. Run one, then lower the count of each job that waited on it. A job whose count hits zero is ready.',
    'You never have to look for the cycle. Count the jobs you ran: if it is less than numJobs, the rest are stuck waiting on each other.',
    'Level 2: swap the queue for a min-heap (heapq in Python, a small heap by hand in JavaScript) so the smallest ready id always comes out first.',
    'Level 3: the order is unique exactly when there is one ready racer at every step. If two are ready at once, nothing says which of them finished first.',
    'Level 3: do not stop at the first sign of a gap. A contradiction later on still has to win, so finish the pass, check the count, and only then report the gap.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Which way does a pair point?</strong> <code>[a, b]</code> means b runs first, the LeetCode convention. Say it back to the interviewer, because half the bugs here are an edge drawn backwards.</li>
  <li><strong>Can a pair repeat, or point at itself?</strong> Both, here. A repeat is harmless if it is counted on both sides. A self loop is a cycle of length one.</li>
  <li><strong>Are the jobs connected?</strong> Not necessarily. Jobs with no edges at all still have to show up in the order.</li>
  <li><strong>Which order, when several work?</strong> At level 2 the smallest ready id first. On LeetCode 210 any valid order is accepted. Ask, because it decides queue or heap.</li>
  <li><strong>Level 3: what counts as a racer?</strong> Every name in a pair. A racer who never appears is not in the race.</li>
</ul>

<h3>Kahn's algorithm</h3>
<p>Count, for each job, how many dependencies it still waits for. The jobs
at zero can run now. Running one lowers the count of every job that waited
on it, and any job that drops to zero joins the ready set. When the ready set
is empty you have run every job you ever will.</p>
<pre><code>from collections import deque

def canFinish(self, numJobs, dependencies):
    dependents = [[] for _ in range(numJobs)]
    waiting = [0] * numJobs
    for job, before in dependencies:
        dependents[before].append(job)
        waiting[job] += 1

    ready = deque(j for j in range(numJobs) if waiting[j] == 0)
    done = 0
    while ready:
        job = ready.popleft()
        done += 1
        for after in dependents[job]:
            waiting[after] -= 1
            if waiting[after] == 0:
                ready.append(after)
    return done == numJobs</code></pre>
<p>A job on a cycle waits, through the cycle, on itself. Its count can only
drop when a job before it runs, and none of them ever runs first, so it never
reaches zero. Counting <code>done</code> finds every cycle without looking
for one. The same goes for jobs that are not on a cycle but wait on one:
they are stuck too, and they are not counted either.</p>

<h3>DFS works too</h3>
<p>Color each node white, gray (on the current path) or black (finished).
Reaching a gray node means a back edge, which is a cycle. The reverse of the
order nodes turn black is a valid order. It is the same O(V + E), and many
people reach for it first. Two catches: in Python the recursion depth is the
longest chain, which the 8,000 job case pushes past the default limit of
1,000, and it does not give the smallest-id-first order of level 2 without
extra work. Kahn's algorithm has neither problem.</p>

<h3>Level 2: a heap instead of a queue</h3>
<p>Replace the deque with <code>heapq</code>. Push the ready jobs, and
always pop the smallest. Return the list you popped, or <code>[]</code> if it
is shorter than <code>numJobs</code>. Note what "smallest ready" means: on
<code>numJobs = 4, [[0, 3]]</code> the answer is <code>[1, 2, 3, 0]</code>,
not <code>[0, ...]</code>, because job 0 is not ready until 3 runs.</p>
<p>JavaScript has no heap, so write a small one: an array, push with a
sift up, pop by moving the last item to the top and sifting it down. Sorting
the ready list on every step works but costs O(n log n) per step.</p>

<h3>Level 3: when is the order unique?</h3>
<p>Build the graph from the names (a map from name to the set of racers it
beat, and a count of how many racers beat each one), then run the same pass.
The order is unique exactly when the ready set has one racer in it at every
step. If it ever holds two, neither has to come before the other, so both
orders agree with every result. In a unique order each racer beat the next
one directly: if no result said so, they could swap.</p>
<pre><code>ambiguous = False
while ready:
    if len(ready) &gt; 1:
        ambiguous = True       # keep going: a contradiction outranks this
    racer = ready.pop()
    order.append(racer)
    for slower in after[racer]:
        waiting[slower] -= 1
        if waiting[slower] == 0:
            ready.append(slower)

if len(order) &lt; len(after):
    return ["INVALID"]
if ambiguous:
    return ["INCOMPLETE"]
return order</code></pre>
<p>The trap is returning <code>"INCOMPLETE"</code> the moment two racers are
ready. A cycle further down would make the data invalid, and invalid wins.
Finish the pass first.</p>
<p>Store each racer's beaten set as a set, not a list. A result reported
twice should be one edge. If it were two edges, the count would go up twice
and down twice, which happens to still work, but deduplicating keeps the
counts honest.</p>

<h3>Complexity</h3>
<ul>
  <li>Level 1: O(V + E) time and space.</li>
  <li>Level 2: O(V log V + E). Each job is pushed and popped once.</li>
  <li>Level 3: O(R + P) for R racers and P results, plus hashing the names.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Building the edge backwards: <code>dependents[job].append(before)</code>. The code still runs and gives wrong orders.</li>
  <li>Forgetting jobs with no edges. They have count zero and must start in the ready set.</li>
  <li><code>queue.shift()</code> in JavaScript inside the loop. It is O(n), so the whole pass becomes O(V<sup>2</sup>). Keep a read index into an array.</li>
  <li>Level 2: sorting only the jobs that are ready at the start, then appending newly ready ones to the end. A job freed later can have a smaller id than everything still waiting.</li>
  <li>Level 3: counting racers as the number of distinct first names, or as results + 1. Count every distinct name.</li>
  <li>Level 3: treating a gap in one part of the race and a contradiction in another as a gap.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Which jobs can run in parallel?</strong> Process the ready set level by level: everything ready at once is one wave. The number of waves is the length of the longest chain, the shortest possible deploy time with unlimited servers (LeetCode 1136).</li>
  <li><strong>Jobs take different times.</strong> Then the finish time of a job is its own time plus the max finish time of its dependencies, computed in topological order (LeetCode 2050). That is the critical path.</li>
  <li><strong>Report the cycle.</strong> After the pass, every job with a count above zero is on a cycle or waits on one. To print one cycle, run DFS from any of them and stop at the first gray node.</li>
  <li><strong>Dependencies arrive over time.</strong> Adding an edge can only create a cycle if the new dependency already depends on the new dependent. Check that with a DFS from it before you accept the edge.</li>
  <li><strong>Who came first and last at level 3?</strong> The winner is the only racer with count zero, if there is exactly one. The last place is the only racer who beat nobody, if there is exactly one. Both can be known while the middle is not.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./microsoft-course-schedule.tests.json').then((module) => module.default as TestCase[]),
}
