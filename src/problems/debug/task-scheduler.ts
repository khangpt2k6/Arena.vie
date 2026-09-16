import type { Problem, TestCase } from '../types'
import referencePython from './task-scheduler.reference.py?raw'
import runnerPython from './task-scheduler.runner.py?raw'
import starterPython from './task-scheduler.starter.py?raw'

const description = `
<p>This editor already holds a complete task scheduler. It runs, and it is
wrong.</p>

<p>Four bugs are planted in it, spread across two of its three classes. Some of the tests
pass right now and have to keep passing, which is the part that makes this harder
than writing the class from scratch: the fix must not break what already
works.</p>

<h3>What the scheduler is supposed to do</h3>
<pre><code>add(name, priority, after) -&gt; how many of 'after' it is still waiting on.
                              A name that is unknown, done or cancelled does not block.
pop()                      -&gt; the next runnable task name, or None when there is none.
                              Lower priority number runs first. Ties run in the order added.
complete(name)             -&gt; mark it done, release what was waiting on it,
                              return how many that released.
cancel(name)               -&gt; True if it was cancelled now, False if it was already
                              cancelled, already done, or unknown. A cancelled task
                              releases its dependents too, because it will never run.
pending()                  -&gt; how many tasks are neither done nor cancelled.
order()                    -&gt; the names popped so far, in the order they came out.</code></pre>

<h3>Also name them</h3>
<p>Fixing the code is half of it. Fill in the <code>BUGS</code> list at the top of
the file, one entry per bug, as a tuple of the method name and one line on the
root cause. Methods are written <code>Class.method</code>. The
<code>Declare</code> test reads that list back, and the names are judged.</p>

<pre><code>BUGS = [
    ('MinHeap._sift_down', 'one line on why this was wrong'),
]</code></pre>

<p class="note">The reasons are never compared against anything. They are there
because naming a bug is the thing a debugging round is actually asking for.</p>

<h3>One of these only shows up at size</h3>
<p>The ordering scripts that only ever hold a task or two pass on the code as it
stands. One of the four bugs cannot fire until the structure is big enough to
have a shape, so reaching for the smallest possible reproduction will hide it
rather than find it. When a small case passes and a large one fails, the size is
the clue.</p>

<h3>And one bug hides another</h3>
<p>Two of the four sit on the same code path. Fixing one can leave a test just as
red as it was. Change one thing, re-read the failure, and resist stacking a
second guess on top of the first.</p>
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
