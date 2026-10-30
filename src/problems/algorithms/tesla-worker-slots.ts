import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './tesla-worker-slots.leetcode.json'
import referenceJavaScript from './tesla-worker-slots.reference.js?raw'
import referencePython from './tesla-worker-slots.reference.py?raw'
import starterJavaScript from './tesla-worker-slots.starter.js?raw'
import starterPython from './tesla-worker-slots.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>A job on the robot line has <code>k</code> worker <strong>slots</strong>.
At most <code>k</code> workers can be on the job at the same time, and anyone
else waits. In code this is a counting semaphore with <code>k</code> permits:
acquire before you start, release when you finish.</p>
<p>The judge cannot run threads, so you replay the semaphore as a schedule.
You are given <code>workers</code>, where <code>workers[i]</code> describes
worker <code>i</code>: it arrives at time <code>workers[i][0]</code>. Once it
has a slot, it works for <code>workers[i][1]</code> time units and then
leaves. Each method returns the time each worker starts, in input order.</p>
<p>Within one instant, things happen in this order:</p>
<ol>
  <li>Workers whose time is up leave and free their slots.</li>
  <li>Workers arriving now join the waiting line.</li>
  <li>Free slots go to waiting workers, best first.</li>
</ol>
<p>So a slot freed at time 7 can go to a worker that arrives at 7.</p>
<p>Implement the following methods in the provided <code>Solution</code> class
(top-level functions in JavaScript). Each level adds one method and changes
which waiting worker counts as best.</p>
`

const source = `
<p>A Tesla
<a href="https://www.interviewdb.io/warren/tesla-c-generalist-intern-optimus-virtual-coding-interview-3dcd437e" target="_blank" rel="noreferrer">C++ Generalist Intern candidate on the Optimus team</a>
posted their virtual coding interview of 12 September 2025 on InterviewDB.
The public preview, in short: a multithreaded C++ program that lets only a
fixed number of workers (three, say) onto one job at a time. The rest of the
post is locked. A Palo Alto Software Engineer Intern on
<a href="https://www.glassdoor.com/Interview/Tesla-Interview-E43129-RVW103088325.htm" target="_blank" rel="noreferrer">Glassdoor</a>
(January 2026) reports the same theme: a LeetCode medium about threads, and
finding the bugs in a C file.</p>
<p>The judge here runs Python and JavaScript, so it cannot test real threads.
This problem keeps what can be checked: the order in which a semaphore with
<code>k</code> permits lets workers in. The arrival times, durations,
priorities and timeouts are this version's choice, not the report's. In the
real round, expect to write the threaded version; the editorial shows it in
C++ and Python.</p>
`

export const teslaWorkerSlots: Problem = {
  slug: 'tesla-worker-slots',
  title: 'Limited Worker Slots',
  difficulty: 'Medium',
  budgetMinutes: 40,
  companies: ['tesla'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Heap', 'Simulation', 'Concurrency', 'Sorting'],
  oopFocus: [
    'A min-heap of finish times tells you which slot frees next',
    'First come, first served needs no event loop: the next arrival takes the earliest free slot',
    'With priorities, step from event to event and keep the waiting workers in a second heap',
    'Drop workers that gave up lazily, when they reach the top of the heap',
  ],
  summary:
    'Replay a counting semaphore with k permits: start times for first come first served, then by priority, then with workers that give up after a timeout.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'First come, first served',
      goal: 'The next arrival takes the slot that frees first',
      description: 'k slots, a FIFO waiting line, return every start time.',
      statement: `
<p>Each worker is <code>workers[i] = [arrive, duration]</code>.</p>
<p>Implement <code>startTimes(k, workers)</code>. Return <code>start</code>,
where <code>start[i]</code> is the time worker <code>i</code> gets a
slot.</p>
<ul>
  <li>Waiting workers get a slot in arrival order.</li>
  <li>Workers that arrive at the same time go in index order, lower index first.</li>
  <li>Workers are given in any order.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= k &lt;= 10<sup>5</sup></code></li>
  <li><code>1 &lt;= workers.length &lt;= 10<sup>5</sup></code></li>
  <li><code>0 &lt;= arrive &lt;= 10<sup>9</sup></code> and <code>1 &lt;= duration &lt;= 10<sup>6</sup></code></li>
</ul>
<p><strong>Follow-up:</strong> times go up to 10<sup>9</sup>, and hidden
cases spread arrivals that far. Can you solve it in O(n log n) time?</p>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'Priority',
      goal: 'Step from event to event with two heaps',
      description: 'A free slot goes to the waiting worker with the highest priority.',
      statement: `
<p>Each worker is now <code>workers[i] = [arrive, duration, priority]</code>.</p>
<p>Implement <code>startTimesByPriority(k, workers)</code>. Return
<code>start</code> as in level 1.</p>
<ul>
  <li>A free slot goes to the waiting worker with the highest <code>priority</code>.</li>
  <li>Ties go to the earlier arrival, then to the lower index.</li>
  <li>A worker that has a slot keeps it until its time is up. Nobody is pushed off the job.</li>
  <li>The order inside one instant still applies: a worker arriving at the moment a slot frees competes for it with everyone already waiting.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>Same as level 1.</li>
  <li><code>0 &lt;= priority &lt;= 10<sup>9</sup></code></li>
</ul>
<p><strong>Follow-up:</strong> a hidden case puts 3,000 workers in line for
one slot. Can you solve it in O(n log n) time?</p>
`,
    },
    {
      level: 3,
      minutes: 10,
      title: 'Timeouts',
      goal: 'Skip the workers that gave up when they reach the top',
      description: 'A worker that waits too long gives up and never starts.',
      statement: `
<p>Each worker is now
<code>workers[i] = [arrive, duration, priority, patience]</code>. All level 2
rules still apply.</p>
<p>Implement <code>startTimesWithTimeout(k, workers)</code>. Return
<code>start</code> as in level 1.</p>
<ul>
  <li>A worker waits at most <code>patience</code> time units. It can still start at time <code>arrive + patience</code>.</li>
  <li>If it has no slot by then, it gives up and leaves. A worker that gave up never takes a slot, and its <code>start</code> is <code>-1</code>.</li>
  <li>A <code>patience</code> of <code>0</code> means the worker only starts if a slot is free when it arrives, like <code>try_acquire</code>.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>Same as level 2.</li>
  <li><code>0 &lt;= patience &lt;= 10<sup>9</sup></code></li>
</ul>
`,
    },
  ],
  hints: [
    'Level 1: sort the workers by (arrive, index). Keep a min-heap of the times the busy slots free up.',
    'With FIFO order, the next worker in arrival order always gets the next free slot. If the heap has fewer than k entries a slot is free now; otherwise pop the earliest finish time and start at max(arrive, that time).',
    'Level 2: the next worker to start is no longer the next to arrive, so simulate events. Keep a second heap of waiting workers keyed by (-priority, arrive, index).',
    'At each event time: pop finished workers, push every arrival up to now into the waiting heap, then give free slots to the top of the waiting heap. The next event is the next arrival or, if someone is waiting, the next finish time.',
    'Level 3: do not search the waiting heap for workers that gave up. When you pop a worker whose arrive + patience is before now, throw it away and pop again.',
  ],
  editorial: `
<h3>Clarify first</h3>
<ul>
  <li><strong>Can a slot freed at time t go to a worker arriving at t?</strong> Yes. Releases happen before arrivals within an instant.</li>
  <li><strong>Can a high priority arrival push a running worker off?</strong> No. Priority only decides who waits less.</li>
  <li><strong>Is the input sorted?</strong> No. Sort indices by arrival, but answer in input order.</li>
  <li><strong>How large are the times?</strong> Arrivals up to 10<sup>9</sup>, so step from event to event. Never loop over every time unit.</li>
</ul>

<h3>Level 1: one heap, no event loop</h3>
<pre><code>def startTimes(self, k, workers):
    order = sorted(range(len(workers)), key=lambda i: (workers[i][0], i))
    busy_until, start = [], [0] * len(workers)
    for i in order:
        arrive, duration = workers[i]
        begin = arrive
        if len(busy_until) == k:
            begin = max(arrive, heappop(busy_until))
        start[i] = begin
        heappush(busy_until, begin + duration)
    return start</code></pre>
<p>With a FIFO line, workers start in arrival order, so the worker after
this one cannot get a slot before this one does. The slot this worker gets is
the one that frees first. If that slot freed before the worker arrived, the
worker starts on arrival. O(n log n) for the sort and the heap.</p>

<h3>Level 2: two heaps and an event loop</h3>
<p>A late arrival with a high priority can now start before an earlier
worker, so the trick above breaks. Simulate instead, jumping between the only
instants that matter: arrivals and finish times.</p>
<pre><code>now = first arrival
while arrivals remain or someone waits:
    pop every finish time &lt;= now from busy_until
    push every arrival &lt;= now into waiting, keyed (-priority, arrive, index)
    while a slot is free and waiting is not empty:
        start the top of waiting at now
    now = min(next arrival, busy_until[0] if anyone waits)</code></pre>
<p>Every worker enters and leaves each heap once, so it is O(n log n). If
nobody is waiting, the next finish time does not matter: jump to the next
arrival.</p>

<h3>Level 3: lazy deletion</h3>
<p>A worker gives up at <code>arrive + patience</code>. Removing it from the
middle of a heap at that moment is awkward, and not needed: a worker that
gave up never takes a slot, so it only matters when it reaches the top. Pop
it then, see that <code>arrive + patience &lt; now</code>, drop it, and pop
again. Its start stays <code>-1</code>.</p>

<h3>The round itself: real threads</h3>
<p>The report asked for a multithreaded C++ program. A counting semaphore is
the whole answer, and C++20 has one:</p>
<pre><code>#include &lt;semaphore&gt;
#include &lt;thread&gt;
#include &lt;vector&gt;

std::counting_semaphore&lt;&gt; slots(3);   // 3 workers at a time

void work(int id) {
    slots.acquire();                    // blocks while 3 are inside
    // ... do the job ...
    slots.release();
}

int main() {
    std::vector&lt;std::thread&gt; crew;
    for (int id = 0; id &lt; 10; ++id) crew.emplace_back(work, id);
    for (auto&amp; t : crew) t.join();
}</code></pre>
<p>Before C++20, or if the interviewer asks you to build it, use a mutex and
a condition variable:</p>
<pre><code>class Slots {
 public:
  explicit Slots(int k) : free_(k) {}
  void acquire() {
    std::unique_lock&lt;std::mutex&gt; lock(m_);
    cv_.wait(lock, [this] { return free_ &gt; 0; });   // loops on spurious wakeups
    --free_;
  }
  void release() {
    { std::lock_guard&lt;std::mutex&gt; lock(m_); ++free_; }
    cv_.notify_one();
  }
 private:
  std::mutex m_;
  std::condition_variable cv_;
  int free_;
};</code></pre>
<p>In Python it is <code>threading.Semaphore(3)</code> used as
<code>with slots: ...</code>, and level 3 is
<code>slots.acquire(timeout=patience)</code>, which returns
<code>False</code> when time runs out. In C++20 the same is
<code>try_acquire_for</code>.</p>

<h3>What the interviewer probes</h3>
<ul>
  <li><strong>Is it fair?</strong> Neither a condition variable nor <code>std::counting_semaphore</code> promises FIFO wakeups. For level 1 order, hand out tickets: a counter of tickets issued and a counter now serving, and each thread waits for its own number.</li>
  <li><strong>Release on every path.</strong> If the job throws, the permit is lost forever. Wrap acquire and release in an RAII guard, or use <code>with</code> in Python.</li>
  <li><strong>Why the predicate in <code>wait</code>?</strong> Spurious wakeups, and another thread may grab the slot between the notify and your wakeup.</li>
  <li><strong>Mutex or semaphore?</strong> A mutex is owned by the thread that locked it and allows one holder. A semaphore is a counter anyone may release, and allows k.</li>
  <li><strong>Priority inversion.</strong> A low priority worker holding a slot can block a high priority one for its whole duration. That is level 2's rule here, and real time systems fix it with priority inheritance.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Answering in sorted order instead of input order.</li>
  <li>Level 1: starting a worker at the freed slot time even when it arrived later than that. Take the max.</li>
  <li>Level 2: adding arrivals after assigning slots, so a high priority worker arriving exactly when a slot frees loses it.</li>
  <li>Level 2: when nobody waits, jumping to the next finish time instead of the next arrival, which can loop forever or skip arrivals.</li>
  <li>Level 3: treating <code>arrive + patience</code> as already too late. The worker can still start at that instant.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./tesla-worker-slots.tests.json').then((module) => module.default as TestCase[]),
}
