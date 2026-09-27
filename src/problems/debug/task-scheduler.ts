import type { Problem, TestCase } from '../types'
import referencePython from './task-scheduler.reference.py?raw'
import runnerPython from './task-scheduler.runner.py?raw'
import starterPython from './task-scheduler.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>The editor holds a complete task scheduler. It runs, but it has four bugs,
spread across two of its three classes. Fix all four and name them in the
<code>BUGS</code> list.</p>

<p>The scheduler has the following class:</p>

<pre><code>class Scheduler:
    def __init__(self)
    def add(self, name, priority, after) -&gt; int
    def pop(self) -&gt; str | None
    def complete(self, name) -&gt; int
    def cancel(self, name) -&gt; bool
    def pending(self) -&gt; int
    def order(self) -&gt; list[str]</code></pre>

<p>The file also defines <code>MinHeap</code> and <code>Task</code>, which
<code>Scheduler</code> uses. A <code>BUGS</code> entry can name a method of any
class in the file, including a private one such as
<code>MinHeap._sift_down</code>.</p>

<h3>Tasks</h3>
<p>Each task has a name, a priority and a number of blockers. A blocker is an
earlier task that this task waits for.</p>
<p>A task is runnable when it has no blockers left, is not cancelled and has not
been popped yet.</p>
<p>A task is pending until it is completed or cancelled.</p>

<h3>Ordering</h3>
<ul>
  <li><code>pop</code> returns the runnable task with the lowest priority number.</li>
  <li>Tasks with the same priority come out in the order they were added.</li>
</ul>

<h3>Scheduler.add(name, priority, after)</h3>
<p>Add a task and return how many of the names in <code>after</code> it is waiting
on.</p>
<p>Requirements:</p>
<ul>
  <li><code>after</code> is a list of task names. It can be empty.</li>
  <li>A name in <code>after</code> blocks the new task only if that task has been added and is neither done nor cancelled.</li>
  <li>An unknown name, a done task or a cancelled task does not block.</li>
  <li>A task with no blockers is runnable at once.</li>
</ul>

<h3>Scheduler.pop()</h3>
<p>Return the name of the next runnable task, following the ordering rules, or
<code>None</code> when no task is runnable.</p>
<p>Requirements:</p>
<ul>
  <li>A cancelled task is never returned.</li>
  <li>Popping does not complete a task. A popped task stays pending until it is completed or cancelled.</li>
  <li>When no task is runnable, return <code>None</code>. Do not raise.</li>
</ul>

<h3>Scheduler.complete(name)</h3>
<p>Mark the task as done and return how many tasks became runnable because of
it.</p>
<p>Requirements:</p>
<ul>
  <li>If <code>name</code> is unknown or already done, return <code>0</code>.</li>
  <li>If the task was cancelled, release nothing and return <code>0</code>. Its waiting tasks were released when it was cancelled.</li>
  <li>Otherwise every task waiting on <code>name</code> has one blocker fewer. Each of them that now has no blockers and is not cancelled becomes runnable.</li>
  <li>Return the number of tasks that became runnable.</li>
</ul>

<h3>Scheduler.cancel(name)</h3>
<p>Cancel the task. Return whether this call cancelled it.</p>
<p>Requirements:</p>
<ul>
  <li>If <code>name</code> is unknown, already cancelled or already done, change nothing and return <code>False</code>.</li>
  <li>Otherwise mark the task cancelled and release the tasks waiting on it, the same way <code>complete</code> does. Return <code>True</code>.</li>
</ul>

<h3>Scheduler.pending(), Scheduler.order()</h3>
<ul>
  <li><code>pending()</code> returns how many tasks are neither done nor cancelled.</li>
  <li><code>order()</code> returns the names returned by <code>pop</code> so far, in the order they were returned.</li>
</ul>

<h3>BUGS list</h3>
<p>Fill in the <code>BUGS</code> list at the top of the file, one entry per bug.
Each entry is a tuple of the method name and one line on the root cause. Methods
are written <code>Class.method</code>.</p>

<pre><code>BUGS = [
    ('MinHeap._sift_down', 'one line on why this was wrong'),
]</code></pre>

<p>The <code>Declare</code> test prints <code>bug &lt;name&gt;</code> for each entry,
sorted by name. The names are judged. The reasons are not compared.</p>

<h3>Constraints</h3>
<ul>
  <li>Task names are unique strings with no spaces.</li>
  <li><code>priority</code> is an int.</li>
</ul>

<h3>Important</h3>
<p>The tests check the value returned by every call.</p>
<p>Some tests already pass on the starter. They must still pass after the fix.</p>
<p>One bug only shows when four or more tasks are waiting to be popped at the
same time. With three or fewer it has no effect.</p>
<p>Some failing tests are caused by more than one bug. Fixing one of those bugs
leaves such a test failing until the others are fixed too.</p>
<p>Change only the methods that hold a bug. A rewrite of the classes is reported
as a rewrite, not a fix.</p>

<h3>Example</h3>
<pre><code>scheduler = Scheduler()
scheduler.add("build", 1, [])         # 0
scheduler.add("test", 2, ["build"])   # 1
scheduler.pending()                   # 2
scheduler.pop()                       # "build"
scheduler.complete("build")           # 1
scheduler.pop()                       # "test"
scheduler.complete("test")            # 0
scheduler.pending()                   # 0
scheduler.order()                     # ["build", "test"]
scheduler.cancel("build")             # False</code></pre>
`

export const debugTaskScheduler: Problem = {
  slug: 'debug-task-scheduler',
  title: 'Debug: Task Scheduler',
  difficulty: 'Hard',
  budgetMinutes: 45,
  category: 'debug',
  group: 'debugging',
  topics: ['Debugging', 'Heap', 'Scheduling', 'Invariants'],
  oopFocus: [
    'Reading a three layer design you did not write before changing it',
    'Finding a bug that only appears once the data has a shape',
    'Holding an invariant in your head while reading the code that maintains it',
  ],
  summary: 'A priority scheduler with dependencies and four bugs, one of which needs size to show.',
  description,
  levels: [],
  hints: [
    'Pop the last task, then pop again. Read what the scheduler does when the heap is empty, and compare it with what the statement says pop returns. Fix this one first: until it is fixed, every case that drains the scheduler dies on the way and hides whatever else it was going to show you.',
    'Start with the tests that already pass, and notice what they have in common: none of them ever hold more than two runnable tasks at once.',
    'A binary heap node has two children. Read the loop in _sift_down and count how many it is willing to look at.',
    'Two tasks at the same priority have to come out in the order they were added. Read _less and ask what it compares when the priorities are equal.',
    'A cancelled task never runs. Read complete and ask what it does when it is handed a task that was already cancelled.',
    'If fixing the tie-break did not move the ordering tests that need more than three tasks, that is information. Something upstream is putting the wrong node at the front before the tie-break is ever consulted.',
  ],
  editorial: `
<p>Four bugs, one per layer plus a missing guard, which is roughly how a real
codebase distributes them.</p>

<h3>MinHeap._sift_down</h3>
<p>The loop only ever considered the left child. A heap with one child per node
is a linked list, and sinking down it still produces a plausible looking order,
which is why nothing under three elements ever noticed. What breaks is the
invariant: once a node has two children and the right one is smaller, the smaller
one is never swapped up, so the root stops being the minimum and
<code>pop</code> hands back the wrong task. This is the bug that rewards a big
reproduction over a small one, and it is the reason the hint about size is in the
statement.</p>

<h3>MinHeap._less</h3>
<p>It compared priority and stopped. Two tasks at the same priority then compared
as neither less nor greater, so no swap ever happened between them and their
order came down to wherever the array happened to put them. The sequence number
exists precisely so that ties have a total order, and ignoring it turns a
deterministic queue into an arbitrary one.</p>

<h3>Scheduler.complete</h3>
<p>A cancelled task already released its dependents on the way out, in
<code>cancel</code>. Completing it afterwards released them a second time, which
drives a waiting task's blocker count below zero. A task waiting on one thing
survives it, because <code>cancel</code> had already taken the count to zero and
pushed it, so the second release only takes the count to minus one and nothing
visible changes. A task waiting on two does not: the second release takes it to
zero after only one of its dependencies has cleared, so it is pushed onto the
heap while the other is still outstanding and it runs early.
<code>d-two-blockers</code> is the case that shows it, with <code>gamma</code>
coming out before <code>beta</code> has been completed at all. A count that is
allowed to go negative is almost always a missing guard somewhere upstream.</p>

<h3>Scheduler.pop</h3>
<p>The degenerate case. Without the empty check the loop asked the heap for an
item it did not have, and <code>IndexError</code> came out of a method the
statement says returns <code>None</code>. This is the bug that nothing but a
dedicated test finds, and it is worth planting in every debugging round for
exactly that reason.</p>

<h3>Why fixing the tie-break changed nothing</h3>
<p><code>_sift_down</code> and <code>_less</code> both sit on the comparison
path, and the sift runs first. Repair the tie-break on its own and the ordering
tests that need more than three tasks stay exactly as red, because the wrong
node is already at the front by the time the tie-break is consulted. Two bugs
on one path is the most common reason a correct fix looks like a failed one.</p>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./task-scheduler.tests.json').then((module) => module.default as TestCase[]),
}
