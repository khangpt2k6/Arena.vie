import type { Problem, TestCase } from '../types'
import referencePython from './build-scheduler.reference.py?raw'
import runnerPython from './build-scheduler.runner.py?raw'
import starterPython from './build-scheduler.starter.py?raw'

const description = `
<p>Design the scheduler for a build pipeline. Work is handed to it one step at a time, it decides which step runs next, and it runs one step at a time to completion. There is no thread and no wall clock here. The scheduler is given a clock, and time moves only when the scheduler moves it.</p>

<p>Implement the <code>BuildScheduler</code> class:</p>
<pre><code>BuildScheduler(clock)</code></pre>
<ul>
  <li><code>BuildScheduler(clock)</code> builds an empty scheduler that reads and moves time through <code>clock</code>.</li>
</ul>

<h3>The clock</h3>
<p>The clock belongs to the caller and is handed in whole. It answers two things:</p>
<pre><code>clock.now() -&gt; int
clock.advance(units: int) -&gt; int   # moves forward, returns the new reading</code></pre>
<ul>
  <li>Time starts at zero and only ever goes forward.</li>
  <li>Nothing else in your solution tells the time. A scheduler that reaches for a clock of its own is reading a different number from the one it is judged against.</li>
</ul>

<h3>The rule that never breaks</h3>
<ul>
  <li>One step runs at a time and it runs to completion. Every level after this one changes which step is chosen and when, and none of them change that.</li>
  <li>Step names are opaque strings, compared exactly and never parsed.</li>
</ul>

<h3>Validation</h3>
<ul>
  <li>A name that is in use: <code>ValueError('duplicate job')</code>.</li>
  <li>A name the scheduler does not have: <code>ValueError('unknown job')</code>.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li>Durations and priorities are whole numbers. A duration of zero is allowed. A larger priority number is more urgent.</li>
  <li>The scheduler holds at most a few thousand steps, and the clock can run into the tens of millions of units.</li>
  <li>Nothing below the class is given to you. How many classes there are and what each one owns is the question this problem is asking.</li>
</ul>
`

export const buildScheduler: Problem = {
  slug: 'build-scheduler',
  title: 'Build Scheduler',
  difficulty: 'Hard',
  budgetMinutes: 80,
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
  levels: [
    {
      level: 1,
      title: 'The queue',
      goal: 'One step at a time, most urgent first',
      description: 'Run queued steps in priority order and move the clock as they finish.',
      statement: `
<p>This level adds to the <code>BuildScheduler</code> class:</p>
<pre><code>def submit(self, name: str, duration: int, priority: int) -&gt; int
def step(self) -&gt; str
def status(self, name: str) -&gt; str
def report(self) -&gt; list</code></pre>
<ul>
  <li><code>submit(name, duration, priority)</code> queues a step and returns how many queued steps have not finished.</li>
  <li><code>step()</code> runs the next step to completion and returns one line saying what happened.</li>
  <li><code>status(name)</code> returns what that step is doing.</li>
  <li><code>report()</code> returns one entry per step, in the order they were queued.</li>
</ul>

<h3>Choosing what runs</h3>
<ul>
  <li>The largest priority number goes first. A tie goes to whichever was queued first.</li>
  <li>Running a step moves the clock forward by that step's duration. Nothing else moves it.</li>
  <li>A step runs once and is then <code>'done'</code>. Before it runs it is <code>'waiting'</code>.</li>
  <li>A step may be queued at any time, including after other steps have run.</li>
</ul>

<h3>Output format</h3>
<pre><code>step()         -&gt; f'run {name} {finished_at}'  or  'idle'
status()       -&gt; 'waiting' | 'done'
report() entry -&gt; f'{name} {status}'</code></pre>
<ul>
  <li><code>'idle'</code> is what <code>step()</code> gives back when there is nothing left to run.</li>
  <li><code>finished_at</code> is the clock reading once the step has finished.</li>
</ul>
`,
    },
    {
      level: 2,
      title: 'The graph',
      goal: 'A step that cannot run until another one has',
      description: 'Let a step wait on other steps, and refuse a loop.',
      statement: `
<p>This level adds to the <code>BuildScheduler</code> class:</p>
<pre><code>def require(self, name: str, prerequisite: str) -&gt; int
def ready(self) -&gt; list</code></pre>
<ul>
  <li><code>require(name, prerequisite)</code> records that <code>name</code> may not run until <code>prerequisite</code> is done, and returns how many prerequisites <code>name</code> now has.</li>
  <li><code>ready()</code> returns the names that could run at this instant, in the order <code>step()</code> would pick them.</li>
</ul>

<h3>Waiting on other steps</h3>
<ul>
  <li>A step with a prerequisite that is not <code>'done'</code> reads <code>'blocked'</code>, and <code>step()</code> passes over it however urgent it is.</li>
  <li>The same prerequisite recorded twice counts once.</li>
  <li>A prerequisite recorded against a step that has already run leaves that step <code>'done'</code>. Nothing is ever un-run.</li>
</ul>

<h3>Validation</h3>
<ul>
  <li>A prerequisite that would close a loop, a step waiting on itself included: <code>ValueError('cycle')</code>.</li>
</ul>

<h3>Output format</h3>
<pre><code>status() -&gt; 'waiting' | 'blocked' | 'done'</code></pre>
`,
    },
    {
      level: 3,
      title: 'The bad run',
      goal: 'A step that comes back broken, and a clock that has to skip ahead',
      description: 'Give a broken step another go after a wait, and give up on it eventually.',
      statement: `
<p>This level adds to the <code>BuildScheduler</code> class:</p>
<pre><code>def flaky(self, name: str, failures: int) -&gt; int
def attempts(self, name: str) -&gt; int</code></pre>
<ul>
  <li><code>flaky(name, failures)</code> arms a step to come back broken that many more times, and returns the number armed.</li>
  <li><code>attempts(name)</code> returns how many times that step has been run.</li>
</ul>

<h3>A step that breaks</h3>
<ul>
  <li>A broken run still costs its duration. The clock moves whether the step worked or not.</li>
  <li>After the first break the step waits 1 unit before its next go, after the second it waits 2, and it gets three goes in all. The third break is the end of it.</li>
  <li>A step waiting out that delay reads <code>'backoff'</code>. The reading it may next run at is the reading it broke at plus the delay.</li>
  <li>A step that has used up its goes reads <code>'failed'</code>, and every step downstream of it reads <code>'skipped'</code>, however far downstream.</li>
</ul>

<h3>Moving the clock</h3>
<ul>
  <li>While something can run at the current reading, <code>step()</code> runs it. A step in <code>'backoff'</code> sits behind anything that can run now, even a less urgent one.</li>
  <li>When nothing can run now but something is due later, <code>step()</code> moves the clock to the earliest of those times and runs what is due there.</li>
  <li>It moves the clock in one go. Walking forward a unit at a time arrives at the same reading and is not an answer: the clock runs into the tens of millions.</li>
</ul>

<h3>Output format</h3>
<pre><code>step()   -&gt; f'run {name} {finished_at}'
         -&gt; f'retry {name} {next_go_at}'
         -&gt; f'fail {name} {finished_at}'
         -&gt; 'idle'
status() -&gt; 'waiting' | 'blocked' | 'backoff' | 'done' | 'failed' | 'skipped'</code></pre>
`,
    },
    {
      level: 4,
      title: 'A rule from outside',
      goal: 'The waiting rule arrives from outside, as an object',
      description: 'Take the backoff rule from the caller instead of deciding it yourself.',
      statement: `
<p>This level adds to the <code>BuildScheduler</code> class:</p>
<pre><code>def policy(self, name: str, rule) -&gt; int
def plan(self, name: str) -&gt; list</code></pre>
<ul>
  <li><code>policy(name, rule)</code> attaches a waiting rule to a step and returns how many steps now carry one.</li>
  <li><code>plan(name)</code> returns the delays that step's rule asks for, starting from its first go.</li>
</ul>

<h3>The rule</h3>
<p>The deciding requirement of this level is that the rule is written by the caller. It is an object of a class you have never seen, it inherits from nothing you wrote, and it answers exactly one question:</p>
<pre><code>rule.next_delay(attempt: int) -&gt; int | None</code></pre>
<ul>
  <li>Given how many goes a step has had, it says how long to wait before the next one, or <code>None</code> to stop giving it goes.</li>
  <li>A step keeps the rule it was given until another one replaces it.</li>
  <li>A step that was never given one behaves exactly as it did at the previous level. That behaviour is a rule of this same shape with nothing special about it.</li>
  <li>Nothing else about the object can be relied on. Its class name, its fields and how it arrives at an answer are all out of reach.</li>
</ul>

<h3>Reading a rule</h3>
<ul>
  <li><code>plan(name)</code> asks the rule for the wait after go 1, then after go 2, and on, and stops at the first <code>None</code>.</li>
  <li>A rule that never stops is read no further than 8 waits.</li>
</ul>

<h3>Output format</h3>
<pre><code>plan() -&gt; a list of ints, empty when the rule gives no second go</code></pre>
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
  loadTests: () =>
    import('./build-scheduler.tests.json').then((module) => module.default as TestCase[]),
}
