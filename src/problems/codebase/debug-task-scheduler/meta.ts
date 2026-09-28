import { defineCodebase } from '../build'
import { hidden, solution, workspace } from './files.gen'

export const debugTaskScheduler = defineCodebase({
  slug: 'debug-task-scheduler',
  title: 'Debug: Task Scheduler',
  difficulty: 'Hard',
  budgetMinutes: 50,
  category: 'debug',
  group: 'debugging',
  topics: ['Debugging', 'Heaps', 'Dependency graphs'],
  oopFocus: [
    'Isolating a bug to one layer: the heap or the scheduler',
    'Building a test that makes a load dependent bug show up',
    'Following state through cancel and complete',
  ],
  summary: 'Four bug reports against a build job scheduler, split across its heap and its dependency logic.',
  hints: [
    'python main.py already shows two of the reports. Start there.',
    'Reports 1 and 2 are about order, so read MinHeap before Scheduler. What does _less compare?',
    'Report 2 needs four or more runnable tasks. How many children does _sift_down look at?',
    'Reports 3 and 4 are in scheduler.py. What happens when complete is called on a cancelled task, and when pop finds the heap empty?',
  ],
  editorial: `
<p>Four bugs across two layers. Deciding which layer a report belongs to is
most of the work: ordering reports live in the heap, lifecycle reports live
in the scheduler.</p>

<h3>Heap: ties and the right child</h3>
<p><code>_less</code> compares only the priority, so equal priorities come
out in whatever order the heap leaves them. The sequence number is already in
the tuple for exactly this; compare it second. <code>_sift_down</code> looks
only at the left child, which is harmless until a node has two children that
matter, which is why the report says "under load".</p>

<h3>Scheduler: cancel then complete</h3>
<p><code>cancel</code> releases the waiting tasks. Completing the same task
later releases them again, so a task with two blockers counts one of them
twice and starts early. A cancelled task has nothing left to release.</p>

<h3>Scheduler: the empty pop</h3>
<p><code>pop</code> loops on <code>while True</code> and asks the heap for
an item that is not there. Loop while the heap has items and return
<code>None</code> after.</p>
`,
  files: workspace,
  solution,
  hidden,
  open: ['README.md', 'scheduler/scheduler.py'],
})
