import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './decagon-function-exclusive-time.leetcode.json'
import referenceJavaScript from './decagon-function-exclusive-time.reference.js?raw'
import referencePython from './decagon-function-exclusive-time.reference.py?raw'
import starterJavaScript from './decagon-function-exclusive-time.starter.js?raw'
import starterPython from './decagon-function-exclusive-time.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>You are given the log of a single threaded CPU that runs functions that
call each other. It writes a log line every time a function starts or ends.
Compute the time per function: first the time spent in each function's own
body, then the time each function was on the call stack at all. Each level
adds one method to <code>class Solution</code> in Python, or one function in
JavaScript.</p>
<p>Level 1 is LeetCode 636, Exclusive Time of Functions.</p>
`

const source = `
<p>InterviewDB's
<a href="https://interviewdb.io/question/decagon" target="_blank" rel="noreferrer">Decagon list</a>
has "Function Time" as its most reported coding question: 20 reports,
tagged phone screen, last reported in June 2026. Its body is locked. PracHub
lists the same problem as
<a href="https://prachub.com/coding-questions/compute-exclusive-cpu-time-from-nested-logs" target="_blank" rel="noreferrer">Compute exclusive CPU time from nested logs</a>,
a Software Engineer technical screen question dated March 2026. It carries
the LeetCode 636 task: start and end logs, inclusive end times, exclusive
time per function. The statement and examples on this page are our own.
PracHub's
<a href="https://prachub.com/coding-questions/implement-csat-tracking-and-call-timing" target="_blank" rel="noreferrer">CSAT tracking and call timing</a>
(onsite, January 2026) pairs it with the CSAT tracker. Neither source gives a
level, and none of the reports is from an intern loop.</p>
<p>Level 2 is not from a report. It is the follow-up a profiler raises next:
how long each function was on the stack, without counting recursion
twice.</p>
<p>LinkedIn has asked it too: an
<a href="https://leetcode.com/discuss/post/7246767/linkedin-interview-experience-3-yoe-link-kuug/" target="_blank" rel="noreferrer">Applications candidate</a>
with 3 years of experience (October 2025) got a stack problem on the
inclusive and exclusive times of nested, timestamped calls in the first
coding round, and the
<a href="https://www.1point3acres.com/interview/company/linkedin" target="_blank" rel="noreferrer">1point3acres LinkedIn bank</a>
lists it with 2 onsite sources from November 2025.</p>
<p>Meta asks it too: a Meta software engineer phone screen on
<a href="https://www.interviewdb.io/warren/company/meta" target="_blank" rel="noreferrer">InterviewDB</a>,
dated 12 January 2026, opened with exclusive running time per function
from begin and end logs.</p>
`

export const decagonFunctionExclusiveTime: Problem = {
  slug: 'decagon-function-exclusive-time',
  title: 'Exclusive Time of Functions',
  difficulty: 'Medium',
  budgetMinutes: 30,
  companies: ['decagon', 'linkedin', 'meta'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Stack', 'Parsing', 'Simulation'],
  oopFocus: [
    'Let a stack say which call is running, since calls nest',
    'Keep one cursor for the first unit nobody has been charged for',
    'Charge a recursive function only for its outermost call',
  ],
  summary:
    'Parse start and end logs from a single threaded CPU and return the exclusive time of each function, then the inclusive time without counting recursion twice.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 20,
      title: 'Exclusive time',
      goal: 'A stack and a cursor, one pass',
      description: 'LeetCode 636: time spent in each function itself.',
      statement: `
<p>You are given <code>n</code> functions with ids <code>0</code> to
<code>n - 1</code>, and <code>logs</code>. Each entry of <code>logs</code> is
<code>"id:start:timestamp"</code> or <code>"id:end:timestamp"</code>, in the
order they happened.</p>
<ul>
  <li><code>start</code> means the function begins at the <em>start</em> of <code>timestamp</code>.</li>
  <li><code>end</code> means it finishes at the <em>end</em> of <code>timestamp</code>. So a function that starts and ends at 3 ran for 1 unit.</li>
  <li>Calls nest: the last function to start is the first to end. While a function is running, the function that called it is paused.</li>
</ul>
<p>The <strong>exclusive time</strong> of a function is the time spent in
its own body, not in the functions it calls. If it is called more than once,
the times add up.</p>
<p>Implement <code>exclusiveTime(n, logs)</code>. Return an array whose
<code>i</code>-th entry is the exclusive time of function
<code>i</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= n &lt;= 100</code></li>
  <li><code>2 &lt;= logs.length &lt;= 2 * 10<sup>4</sup></code></li>
  <li><code>0 &lt;= id &lt; n</code>, <code>0 &lt;= timestamp &lt;= 10<sup>9</sup></code></li>
  <li>Every start has a matching end, and the log is in time order. No two starts share a timestamp, and no two ends do.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case is a single chain of 2,500
nested calls (5,000 log lines), with a 250 ms limit. An O(n<sup>2</sup>)
solution is too slow. Can you do it in O(logs.length)?</p>
`,
    },
    {
      level: 2,
      minutes: 10,
      title: 'Inclusive time',
      goal: 'Count a recursive function once',
      description: 'Time each function was on the stack, recursion counted once.',
      statement: `
<p>Implement <code>inclusiveTime(n, logs)</code>. The log format and rules
are the same as level 1. Return an array whose <code>i</code>-th entry is
the <strong>inclusive time</strong> of function <code>i</code>: every unit
during which the function was on the stack, running or waiting for a
function it called.</p>
<ul>
  <li>A function that calls itself, directly or through other functions, is on the stack once for those units, not twice. Count each unit at most once per function.</li>
  <li>Separate calls that do not overlap add up.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The level 1 constraints hold.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case is one function recursing
2,500 deep, with a 250 ms limit, and timestamps can reach 10<sup>9</sup>.
Can you do it in O(logs.length)?</p>
`,
    },
  ],
  hints: [
    'Level 1: the function on top of the stack is the one running. Push on start, pop on end.',
    'Keep prev, the first time unit that has not been charged to anyone yet. On a start at t, the function on top (if any) ran from prev to t - 1: charge it t - prev, then set prev = t.',
    'On an end at t, the popped function ran from prev through t: charge it t - prev + 1, then set prev = t + 1, because the end is inclusive.',
    'An end can be followed by the caller ending at the same timestamp. Then the caller gets t - (t + 1) + 1 = 0 more units, which is right.',
    'Level 2: a call spans end - start + 1 units. Push (id, start) on start, and on end you know the whole span.',
    'Keep a count of how many calls of each function are on the stack. Add a call\'s span only if, after popping it, no other call of the same function is still on the stack.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Are end timestamps inclusive?</strong> Yes: start at the start of a unit, end at the end of one. <code>"0:start:3"</code> then <code>"0:end:3"</code> is 1 unit.</li>
  <li><strong>Is the log well formed?</strong> Here yes. In the real round, ask what to do with an end that does not match the top of the stack: raise, skip, or report.</li>
  <li><strong>Can a function call itself?</strong> Yes, and level 2 is about exactly that.</li>
  <li><strong>How are the logs given?</strong> As strings. Split on <code>:</code>. Ids can have more than one digit, so do not read single characters.</li>
</ul>

<h3>Level 1: a stack and a cursor</h3>
<pre><code>def exclusiveTime(self, n, logs):
    result = [0] * n
    stack = []
    prev = 0
    for log in logs:
        fid, kind, time = log.split(":")
        fid, time = int(fid), int(time)
        if kind == "start":
            if stack:
                result[stack[-1]] += time - prev
            stack.append(fid)
            prev = time
        else:
            result[stack.pop()] += time - prev + 1
            prev = time + 1
    return result</code></pre>
<p><code>prev</code> always points at the first unit nobody has been charged
for. Every log line charges the function that was running up to that point
and moves <code>prev</code> on. Each line is handled once: O(L) time and
O(depth) space for L lines.</p>
<p>The other common way is to charge each call its whole span and subtract
the span from its caller. It gives the same answer and is a good check by
hand.</p>

<h3>Level 2: count the outermost call only</h3>
<pre><code>def inclusiveTime(self, n, logs):
    result = [0] * n
    stack = []
    open_calls = [0] * n
    for log in logs:
        fid, kind, time = log.split(":")
        fid, time = int(fid), int(time)
        if kind == "start":
            stack.append((fid, time))
            open_calls[fid] += 1
        else:
            fid, start = stack.pop()
            open_calls[fid] -= 1
            if open_calls[fid] == 0:
                result[fid] += time - start + 1
    return result</code></pre>
<p>Calls nest, so an inner call of a function lies entirely inside its outer
call. The outer call's span already covers it. Counting only the call that
leaves no other call of the same function on the stack counts each unit
once. O(L) time, O(n + depth) space.</p>

<h3>Common traps</h3>
<ul>
  <li>Forgetting the <code>+ 1</code> on an end, or adding it on a start too.</li>
  <li>Setting <code>prev = time</code> after an end instead of <code>time + 1</code>, which charges the end unit twice.</li>
  <li>Charging the caller on a start with <code>time - prev + 1</code>. The callee owns unit <code>time</code>.</li>
  <li>Parsing <code>log[0]</code> as the id, which breaks at id 10.</li>
  <li>Level 2: adding every call's span, so a function that recursed 2,500 deep is charged about 2,500 times over.</li>
  <li>Level 2: filling a set with every unit. Correct for tiny inputs, hopeless for timestamps near 10<sup>9</sup>.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Several threads.</strong> Logs carry a thread id. Keep one stack and one <code>prev</code> per thread.</li>
  <li><strong>Malformed logs.</strong> An end for a function that is not on top. Decide whether to raise or to close everything above it, and say why.</li>
  <li><strong>Logs arrive out of order.</strong> Sort by timestamp first. A start and an end can share a timestamp, so the sort needs a tie rule, and that is worth asking about.</li>
  <li><strong>Streaming.</strong> The log never ends. The same loop works on a stream; report running totals for the functions still on the stack by charging up to "now".</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./decagon-function-exclusive-time.tests.json').then((module) => module.default as TestCase[]),
}
