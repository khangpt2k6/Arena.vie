import type { Problem } from '../types'
import { testsFrom } from '../tests'
import referencePython from './build-scheduler.reference.py?raw'
import runnerPython from './build-scheduler.runner.py?raw'
import starterPython from './build-scheduler.starter.py?raw'

const description = `
<h3>Your task</h3>
<p>Build <code>BuildScheduler(clock)</code> for a pipeline such as compile, test, and deploy. It runs one job at a time. Later levels add dependencies, retries, and a replaceable retry policy.</p>
<h3>Jobs and time</h3>
<ul>
<li>A job has a unique name, a non-negative integer duration, and an integer priority. Higher priority runs first; equal priorities use submission order.</li>
<li>Use the supplied <code>clock.now()</code> and <code>clock.advance(units)</code>. Time starts at 0 and moves only when your scheduler advances it. Never advance by a negative amount.</li>
<li>Looking up a missing job raises <code>ValueError("unknown job")</code>. Names are non-empty strings without spaces. There are at most a few thousand jobs.</li>
</ul>
<pre><code>class BuildScheduler:
    def __init__(self, clock)</code></pre>
<p>Each level builds on the earlier levels. Implement the public methods shown in the starter; helper classes and internal structure are your choice.</p>
<p class="note">Levels 1 to 3 are the core. Level 4 is a stretch level.</p>
`

const source = `
<p>This follows the four level format of the 90 minute CodeSignal assessment,
where clearing levels 1 and 2 plus part of level 3 is a typical pass.</p>
`

export const buildScheduler: Problem = {
  slug: 'build-scheduler',
  title: 'Build Scheduler',
  difficulty: 'Advanced',
  budgetMinutes: 60,
  category: 'icf',
  group: 'simulation',
  topics: ['Simulation', 'Scheduling', 'Dependency graph', 'Retry', 'Dependency injection'],
  oopFocus: [
    'Take the clock as a collaborator rather than reaching for one',
    'Grow a queue into a graph without rewriting what already worked',
    'Hand a decision your code was making to an object somebody else wrote',
  ],
  summary:
    'A build queue that runs one step at a time on a clock it was handed, then learns to wait on other steps, to retry the ones that break, and to take its retry rule from the caller.',
  description,
  source,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'The queue',
      goal: 'One step at a time, most urgent first',
      description: 'Run queued steps in priority order and move the clock as they finish.',
      statement: `
<h3>Your task</h3>
<p>Queue jobs and run them one at a time in priority order.</p>
<pre><code>class BuildScheduler:
    def submit(self, name: str, duration: int, priority: int) -&gt; int
    def step(self) -&gt; str
    def status(self, name: str) -&gt; str
    def report(self) -&gt; list</code></pre>
<h3>Methods</h3>
<ul>
<li><code>submit(name, duration, priority)</code>: add a <code>"waiting"</code> job and return the number of unfinished jobs, including it. Reusing any submitted name raises <code>ValueError("duplicate job")</code>. More jobs may be submitted after earlier ones finish.</li>
<li><code>step()</code>: run the highest-priority waiting job, advance the clock by its duration, mark it <code>"done"</code>, and return <code>"run NAME FINISHED_AT"</code>. With no waiting job, return <code>"idle"</code> without advancing time.</li>
<li><code>status(name)</code>: return <code>"waiting"</code> or <code>"done"</code>.</li>
<li><code>report()</code>: return <code>"NAME STATE"</code> for each job in submission order, or <code>[]</code> when empty.</li>
</ul>
<h3>Clock rule</h3>
<ul>
<li>A run advances time by its duration. Other methods do not move time. Tests also limit the number of calls to <code>clock.advance</code>.</li>
</ul>

<h3>Example</h3>
<pre><code>scheduler = BuildScheduler(clock)

scheduler.submit("compile", 3, 5)   # 1
scheduler.submit("lint", 1, 2)      # 2
scheduler.submit("test", 2, 5)      # 3
scheduler.report()                  # ["compile waiting", "lint waiting", "test waiting"]
scheduler.step()                    # "run compile 3"
scheduler.status("compile")         # "done"
scheduler.step()                    # "run test 5"
scheduler.step()                    # "run lint 6"
scheduler.step()                    # "idle"
clock.now()                         # 6</code></pre>
`,
    },
    {
      level: 2,
      minutes: 20,
      title: 'The graph',
      goal: 'A step that cannot run until another one has',
      description: 'Let a step wait on other steps, and refuse a loop.',
      statement: `
<h3>Your task</h3>
<p>Add dependencies: a job may run only after all its prerequisites finish successfully.</p>
<pre><code>class BuildScheduler:
    def require(self, name: str, prerequisite: str) -&gt; int
    def ready(self) -&gt; list</code></pre>
<h3>New methods</h3>
<ul>
<li><code>require(name, prerequisite)</code>: record the dependency and return the job's number of distinct prerequisites. Repeating the same dependency has no effect.</li>
<li>Raise <code>ValueError("unknown job")</code> if either name is missing. Raise <code>ValueError("cycle")</code> if the new dependency leads back to the job, including a dependency on itself. Reject it without changing the graph.</li>
<li><code>ready()</code>: return runnable job names, highest priority first and submission order for ties. Return <code>[]</code> if none can run.</li>
</ul>
<h3>Changes to existing methods</h3>
<ul>
<li>An unfinished job is <code>"blocked"</code> while any prerequisite is unfinished; otherwise it is <code>"waiting"</code>. A done job stays done, even if a prerequisite is added later.</li>
<li><code>step()</code> skips blocked jobs. <code>status</code> and <code>report</code> show the new state, and <code>submit</code> counts blocked jobs as unfinished.</li>
</ul>

<h3>Example</h3>
<pre><code>scheduler = BuildScheduler(clock)

scheduler.submit("compile", 2, 5)      # 1
scheduler.submit("test", 1, 5)         # 2
scheduler.submit("deploy", 1, 9)       # 3
scheduler.require("test", "compile")   # 1
scheduler.require("deploy", "test")    # 1
scheduler.ready()                      # ["compile"]
scheduler.status("deploy")             # "blocked"
scheduler.step()                       # "run compile 2"
scheduler.ready()                      # ["test"]
scheduler.step()                       # "run test 3"
scheduler.step()                       # "run deploy 4"</code></pre>
`,
    },
    {
      level: 3,
      minutes: 25,
      title: 'The bad run',
      goal: 'A step that comes back broken, and a clock that has to skip ahead',
      description: 'Give a broken step another go after a wait, and give up on it eventually.',
      statement: `
<h3>Your task</h3>
<p>Retry failed jobs after a short delay. Stop a job after its third failed attempt.</p>
<pre><code>class BuildScheduler:
    def flaky(self, name: str, failures: int) -&gt; int
    def attempts(self, name: str) -&gt; int</code></pre>
<h3>New methods</h3>
<ul>
<li><code>flaky(name, failures)</code>: set how many upcoming attempts will fail, replacing the old setting, and return <code>failures</code>. It is a non-negative integer.</li>
<li><code>attempts(name)</code>: return how many times the job ran, including failures.</li>
</ul>
<h3>Failure and dependency states</h3>
<ul>
<li>Every attempt uses the full duration. A forced failure consumes one of the job's remaining failures.</li>
<li>After attempt 1 fails, wait 1 time unit; after attempt 2 fails, wait 2. The wait starts when the failed attempt finishes. A third failure makes the job <code>"failed"</code>.</li>
<li>A retrying job remains <code>"backoff"</code> until it runs again, even after its wait expires. It can run once the clock reaches its retry time.</li>
<li>For a job not already done or failed, inspect prerequisites in the order they were added. The first one that is not done determines the state: <code>"skipped"</code> if it failed or was skipped, otherwise <code>"blocked"</code>. If all are done, use waiting or backoff.</li>
<li><code>submit</code> counts jobs except done, failed, and skipped. <code>ready()</code> includes waiting jobs and retries whose wait has ended, using the earlier priority order.</li>
</ul>
<h3>step() now</h3>
<ul>
<li>Run the first ready job. If none is ready but a backoff job exists, jump to the earliest retry time in one clock advance, then choose the first ready job.</li>
<li>Return <code>"run NAME FINISHED_AT"</code> for success, <code>"retry NAME NEXT_RUN_AT"</code> for a retry, or <code>"fail NAME FINISHED_AT"</code> for a final failure. Return <code>"idle"</code> if nothing can run or retry.</li>
<li>Time may reach tens of millions of units. Jump directly to retry times; advancing one unit at a time exceeds the allowed clock-call limit.</li>
</ul>
<h3>Constraints</h3>
<ul>
  <li><code>failures</code> is an <code>int</code> of <code>0</code> or more.</li>
  <li>The clock can reach tens of millions of units.</li>
</ul>
<h3>Example</h3>
<pre><code>scheduler = BuildScheduler(clock)

scheduler.submit("build", 2, 5)   # 1
scheduler.flaky("build", 1)       # 1
scheduler.attempts("build")       # 0
scheduler.step()                  # "retry build 3"
scheduler.status("build")         # "backoff"
scheduler.attempts("build")       # 1
clock.now()                       # 2
scheduler.step()                  # "run build 5"
scheduler.status("build")         # "done"
scheduler.attempts("build")       # 2
clock.now()                       # 5</code></pre>
<p>The second <code>step()</code> finds nothing to run at time 2, moves the
clock to 3, and runs <code>build</code> until 5.</p>
`,
    },
    {
      level: 4,
      minutes: 20,
      stretch: true,
      title: 'A rule from outside',
      goal: 'The waiting rule arrives from outside, as an object',
      description: 'Take the backoff rule from the caller instead of deciding it yourself.',
      statement: `
<h3>Your task</h3>
<p>Stretch: let the caller supply an object that decides when a job retries.</p>
<pre><code>class BuildScheduler:
    def policy(self, name: str, rule) -&gt; int
    def plan(self, name: str) -&gt; list</code></pre>
<h3>The policy interface</h3>
<ul>
<li>The object exposes <code>next_delay(attempt)</code>. Pass the number of attempts so far. It returns a delay in time units, or <code>None</code> to stop retrying.</li>
<li>After failure, use this answer instead of the fixed three-attempt rule. A delay produces backoff and the same retry output; <code>None</code> produces failed and the same failure output.</li>
<li>Use only this method. The tests pass policy objects with different classes and fields. A job without a custom policy keeps the level 3 rule.</li>
</ul>
<h3>New methods</h3>
<ul>
<li><code>policy(name, rule)</code>: install or replace the policy. Return the number of distinct jobs that have received a custom policy.</li>
<li><code>plan(name)</code>: collect <code>next_delay(1)</code>, <code>next_delay(2)</code>, and so on, stopping before the first <code>None</code> or after 8 delays. The default plan is <code>[1, 2]</code>.</li>
</ul>

<h3>Example</h3>
<pre><code>scheduler = BuildScheduler(clock)

scheduler.submit("deploy", 1, 5)    # 1
scheduler.plan("deploy")            # [1, 2]
rule = ConstantBackoff(10, 4)       # next_delay(n): None if n &gt;= 4, else 10
scheduler.policy("deploy", rule)    # 1
scheduler.plan("deploy")            # [10, 10, 10]
scheduler.flaky("deploy", 2)        # 2
scheduler.step()                    # "retry deploy 11"
scheduler.step()                    # "retry deploy 22"
scheduler.step()                    # "run deploy 23"
scheduler.attempts("deploy")        # 3</code></pre>
`,
    },
  ],
  hints: [
    'The constructor takes the clock for a reason. Everywhere you would have written the current time, you are asking an object you were handed, and level 4 is the same move done to something you have not spotted yet.',
    'Level 1 is a list and a sort, and that is a genuinely good answer for level 1. Notice what level 2 does to it: which step can run stops being a property of the step and becomes a property of the step plus everything it waits on.',
    'Resist propagating a failure. If a step reads its own state through the steps it waits on, then blocked and skipped both fall out of one method and there is no bookkeeping pass to forget to run.',
    'Level 3 splits one question into two. What can run at this reading, and what is the earliest reading at which anything could. The second one is what the clock jumps to.',
    'Level 4 asks for no new behaviour at all. Take the 2 ** (attempt - 1) and the limit of three that are buried somewhere in level 3, give them a class with one method, and hold one of those per step. The caller is then handing you something that already fits.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Where does the time come from?</strong> The constructor answers it, but say it out loud anyway. A scheduler that reads a real clock cannot be tested at the moment a retry comes due, and that moment is the only interesting one in the whole problem.</li>
  <li><strong>Does the scheduler run anything, or does it decide what runs?</strong> It decides. No thread, no executor, no work actually performed. Saying so keeps three quarters of the design out of the room.</li>
  <li><strong>What does one call do?</strong> Exactly one step, to completion. An interviewer who wanted concurrency would have said so, and adding it unasked buys nothing and costs the whole state machine.</li>
  <li><strong>What happens downstream of a step that gives up?</strong> Worth pinning down before level 3 arrives. Those steps could be blocked forever or they could be abandoned, and both are defensible. Pick one and say which.</li>
  <li><strong>How far can the clock run?</strong> Ask, because the answer changes the design. A clock that runs to the tens of millions rules out advancing it a unit at a time, and that is the difference between a solution and a timeout.</li>
</ul>

<h3>What kind of problem is this</h3>
<ul>
  <li>The starter hands over ten method signatures and nothing else. No <code>Job</code>, no queue, no rule. The decomposition is the answer, and it is what is actually being marked.</li>
  <li>Because of that there is no single correct class list. What is judged is whether the design survives four rounds of requirements, and the honest measure is how much of level 1 you had to rewrite to reach level 4.</li>
  <li>The class map below is one answer, not the answer. A design that puts the graph in its own class, or the queue in a heap, or the state machine in an enum, is just as good if level 1 still stands underneath it.</li>
</ul>

<h3>The split that does most of the work</h3>
<pre><code>class Retry:      # how many goes a step has had, and when the next one is
class Job:        # what a step costs, what it waits on, what it is doing
class Backoff:    # how long to wait, and when to stop
class BuildScheduler:  # who runs next, and moving the clock to get there</code></pre>
<ul>
  <li><code>BuildScheduler</code> ends up with ten public methods and about eighty lines, which is the ceiling for one class that is still readable. Everything it does is pick, run and report; the rules about any one step live on that step.</li>
  <li><code>Retry</code> exists because attempt counting, the armed failures and the due time all change together and are read together. Three fields that move as one are a class.</li>
  <li><code>Backoff</code> looks like overkill at level 3, where it is four lines wrapping one expression. Level 4 is what it was for.</li>
</ul>

<h3>Deriving state instead of propagating it</h3>
<pre><code>def state(self):
    if self._state in (self.DONE, self.FAILED):
        return self._state
    for need in self._needs:
        upstream = need.state()
        if upstream in (self.FAILED, self.SKIPPED):
            return self.SKIPPED
        if upstream != self.DONE:
            return self.BLOCKED
    return self._state</code></pre>
<ul>
  <li>Nothing is ever pushed downstream. A step that fails is not told to go and mark its dependents, because its dependents work it out for themselves the next time anyone asks.</li>
  <li>That one method is where <code>'blocked'</code> and <code>'skipped'</code> both come from, and the transitive case comes free because <code>need.state()</code> is the same method.</li>
  <li>The alternative is a marking pass that runs after every failure. It is not wrong, but it has to be called from everywhere a step can finish, and the bug it produces is a stale status nobody notices.</li>
</ul>

<h3>Two questions, not one</h3>
<pre><code>def _next(self):
    ready = self._runnable(self._clock.now())
    if ready:
        return ready[0]
    due = [w for w in (job.waking() for job in self._order) if w is not None]
    if not due:
        return None
    self._clock.advance(min(due) - self._clock.now())
    return (self._runnable(self._clock.now()) or [None])[0]</code></pre>
<ul>
  <li>What can run at this reading is one question. What is the earliest reading anything could run at is a different one, and it is the only place the clock is allowed to skip.</li>
  <li>The loop that walks the clock forward a unit at a time gives exactly the right answer and takes thirty seconds on the case where the wait is ten million units. It is the one performance trap in this problem, and it is a design mistake rather than a data structure one.</li>
  <li>Note what is not here: no special case for a retry, no second queue. A step in backoff is just a step that is not runnable yet, and <code>waking()</code> is the only thing that knows why.</li>
</ul>

<h3>Keeping level 1 alive at level 4</h3>
<ul>
  <li>Every later feature is opt in. No prerequisite, no armed failure and no rule from outside means every step is runnable the moment it arrives and the queue is a sorted list, which is exactly what level 1 asked for.</li>
  <li>The rule from the caller is the only place this nearly breaks. A design that treats the built-in behaviour as the normal path and a supplied rule as the exception ends up with two code paths that drift. Making the built-in behaviour one more instance of the same class leaves one path.</li>
  <li>That is the whole refactor level 4 is asking for, and if <code>Backoff</code> already existed at level 3 it is three lines.</li>
</ul>

<h3>Complexity</h3>
<ul>
  <li><code>step</code>, <code>ready</code>: O(n) in the number of queued steps, plus the cost of reading each one's state, which walks its prerequisites. A heap keyed by priority brings the choice down to O(log n), at the price of having to take a step back out of it when it becomes blocked.</li>
  <li><code>submit</code>, <code>flaky</code>, <code>attempts</code>, <code>policy</code>: O(1).</li>
  <li><code>status</code>: O(d) in the depth of what that step waits on, because the answer is derived. Caching it is the obvious follow-up and the obvious source of a stale read.</li>
  <li><code>require</code>: O(e) in the edges already recorded, since it walks the graph to reject a loop.</li>
  <li><code>report</code>, <code>plan</code>: O(n) and O(1) respectively, one entry per step and no more than eight waits.</li>
  <li>Memory is O(n + e) and does not grow as the clock does.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Reading the wall clock somewhere, usually inside whatever computes the next due time. It passes level 1 and fails everything at level 3.</li>
  <li>Advancing the clock one unit at a time until something is due.</li>
  <li>Marking dependents as skipped at the moment of failure and missing the transitive case, so a step two hops downstream stays blocked forever.</li>
  <li>Treating backoff as a separate queue, which then needs its own priority rule and disagrees with the main one.</li>
  <li>Burying <code>2 ** (attempt - 1)</code> and the limit of three inside the method that handles a failure, which is what makes level 4 a rewrite instead of a swap.</li>
  <li>Branching on the class of the supplied rule, or checking whether it came from outside. Nothing about it can be relied on except the one method.</li>
  <li>Letting an un-run prerequisite un-finish a step that already ran.</li>
  <li>Reading a rule that never stops until it stops.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>More than one runner.</strong> Two steps in flight at once turns a single reading into a set of end times, and <code>step</code> stops being the right shape. This is the one that tests whether the state machine was really on the step or secretly on the scheduler.</li>
  <li><strong>Cancellation.</strong> Pulling a step out mid pipeline has to decide what happens to everything downstream, which is the same question failure already answered. If the answer is a new mechanism, the failure path was too specific.</li>
  <li><strong>Jitter.</strong> A rule that randomises its wait breaks a test that pins exact readings, and the fix is to inject the source of randomness the same way the clock was injected.</li>
  <li><strong>Priority inheritance.</strong> An urgent step waiting on a dull one should lift that one's priority, or the urgent step is only nominally urgent.</li>
  <li><strong>Persisting the queue.</strong> A scheduler that survives a restart has to write down the due times, which is where a derived state suddenly costs something and a stored one starts to look better.</li>
</ul>
`,
  classMap: {
    nodes: [
      {
        name: 'BuildScheduler',
        owns: ['every step, by name and in arrival order', 'the clock it was handed'],
        answers: [
          'which step runs next',
          'what reading do we have to skip to',
          'how much is still unfinished',
        ],
      },
      {
        name: 'Job',
        owns: ['its duration and priority', 'the steps it waits on', 'whether it has run'],
        answers: [
          'what am I doing right now',
          'could I run at this reading',
          'when do I come back',
        ],
      },
      {
        name: 'Retry',
        owns: ['how many goes this step has had', 'how many are armed to break', 'when the next go is'],
        answers: ['does this go break', 'is there another go, and when'],
      },
      {
        name: 'Backoff',
        owns: ['how long to wait between goes, and how many goes there are'],
        answers: ['how long after this go, or is that the last one'],
      },
    ],
    edges: [
      { from: 'BuildScheduler', to: 'Job', label: 'owns n' },
      { from: 'Job', to: 'Retry', label: 'owns 1' },
      { from: 'Retry', to: 'Backoff', label: 'owns 1' },
    ],
    flows: {
      submit: ['BuildScheduler', 'Job'],
      step: ['BuildScheduler', 'Job', 'Retry'],
      status: ['BuildScheduler', 'Job'],
      report: ['BuildScheduler', 'Job'],
      require: ['BuildScheduler', 'Job'],
      ready: ['BuildScheduler', 'Job'],
      flaky: ['BuildScheduler', 'Job', 'Retry'],
      attempts: ['BuildScheduler', 'Job', 'Retry'],
      policy: ['BuildScheduler', 'Job', 'Retry'],
      plan: ['BuildScheduler', 'Job', 'Retry', 'Backoff'],
    },
  },
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: testsFrom('build-scheduler'),
}
