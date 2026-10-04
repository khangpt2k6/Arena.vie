import type { Problem, TestCase } from '../types'
import referencePython from './build-scheduler.reference.py?raw'
import runnerPython from './build-scheduler.runner.py?raw'
import starterPython from './build-scheduler.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Build the scheduler for a build pipeline. Steps are submitted by name. The
scheduler picks which step runs next and runs one step at a time to
completion. The requirements come in four levels. Each level adds methods and
rules to the same class.</p>

<p>You are given a clock by the test harness. You must use this clock as-is:</p>

<pre><code>clock.now()            # returns the current time, an int
clock.advance(units)   # moves time forward by units, returns the new time</code></pre>

<p>Time starts at <code>0</code> and moves only when the scheduler calls
<code>clock.advance</code>. <code>clock.advance</code> raises
<code>ValueError</code> for a negative number of units. There is no other
clock.</p>

<p>Implement the following class:</p>

<pre><code>class BuildScheduler:
    def __init__(self, clock)</code></pre>

<p>Each level lists the methods it adds.</p>

<p class="note">Levels 1 to 3 are the core. Level 4 is stretch: interviewers
usually only talk it through. Code it afterwards for extra practice.</p>

<h3>Steps</h3>
<ul>
  <li>A step has a name, a duration and a priority.</li>
  <li>No two steps have the same name. Names are compared exactly.</li>
  <li>A larger priority number is more urgent.</li>
</ul>

<h3>Errors</h3>
<p>A method that looks up a step by name raises
<code>ValueError("unknown job")</code> when no step has that name.</p>

<h3>Constraints</h3>
<ul>
  <li>Durations are <code>int</code>s of <code>0</code> or more. Priorities are <code>int</code>s.</li>
  <li>Names are non-empty strings without spaces.</li>
  <li>At most a few thousand steps are submitted.</li>
</ul>
`

const source = `
<p>This follows the four level format of the 90 minute CodeSignal assessment,
where clearing levels 1 and 2 plus part of level 3 is a typical pass.</p>
`

export const buildScheduler: Problem = {
  slug: 'build-scheduler',
  title: 'Build Scheduler',
  difficulty: 'Hard',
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
<h3>Objective</h3>
<p>Queue steps and run them one at a time, most urgent first.</p>

<p>This level adds:</p>

<pre><code>class BuildScheduler:
    def submit(self, name: str, duration: int, priority: int) -&gt; int
    def step(self) -&gt; str
    def status(self, name: str) -&gt; str
    def report(self) -&gt; list</code></pre>

<h3>Rules</h3>
<ul>
  <li>A step is <code>"waiting"</code> until it runs. After it runs it is <code>"done"</code>. A step runs once.</li>
  <li>The next step to run is the waiting step with the largest priority. Between equal priorities, the step submitted first runs first.</li>
  <li>Running a step advances the clock by the step's duration. Nothing else advances the clock.</li>
  <li>Steps can be submitted at any time, including after other steps have run.</li>
</ul>

<h3>BuildScheduler.submit(name, duration, priority)</h3>
<p>Add a waiting step and return the number of submitted steps that are not
done, the new step included.</p>
<p>Requirements:</p>
<ul>
  <li>Raise <code>ValueError("duplicate job")</code> if a step with this name was already submitted.</li>
</ul>

<h3>BuildScheduler.step()</h3>
<p>Run the next step to completion and return what happened.</p>
<p>Requirements:</p>
<ul>
  <li>Advance the clock by the step's duration, then mark the step done.</li>
  <li>Return <code>f"run {name} {finished_at}"</code>, where <code>finished_at</code> is the clock time after the step ran.</li>
  <li>If no step is waiting, return <code>"idle"</code> and leave the clock alone.</li>
</ul>

<h3>BuildScheduler.status(name)</h3>
<p>Return the state of the step: <code>"waiting"</code> or
<code>"done"</code>.</p>

<h3>BuildScheduler.report()</h3>
<p>Return one entry per step, in the order the steps were submitted.</p>
<p>Requirements:</p>
<ul>
  <li>Each entry is <code>f"{name} {state}"</code>, for example <code>"compile done"</code>.</li>
  <li>With no steps, return <code>[]</code>.</li>
</ul>

<h3>Important</h3>
<p>The tests check every return value, the clock time, and how many times
<code>clock.advance</code> was called (against an upper limit).</p>
<p><code>submit</code> returns the number of steps that are not done, not the
number of steps submitted. The two differ once a step has run.</p>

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
<h3>Objective</h3>
<p>Let a step wait for other steps to finish before it runs.</p>

<p>This level adds:</p>

<pre><code>class BuildScheduler:
    def require(self, name: str, prerequisite: str) -&gt; int
    def ready(self) -&gt; list</code></pre>

<h3>Prerequisites</h3>
<ul>
  <li>A step can have any number of prerequisites. It can run only when every prerequisite is done.</li>
  <li>A step that is not done and has a prerequisite that is not done is <code>"blocked"</code>. <code>step()</code> never runs a blocked step, whatever its priority.</li>
  <li>A done step stays done. Adding a prerequisite to it does not change its state.</li>
  <li><code>submit</code> still returns the number of steps that are not done. Blocked steps count.</li>
  <li><code>status</code> and <code>report</code> now show one of <code>"waiting"</code>, <code>"blocked"</code> or <code>"done"</code>.</li>
</ul>

<h3>BuildScheduler.require(name, prerequisite)</h3>
<p>Record that <code>name</code> cannot run until <code>prerequisite</code> is
done. Return the number of distinct prerequisites <code>name</code> now
has.</p>
<p>Requirements:</p>
<ul>
  <li>Raise <code>ValueError("unknown job")</code> if either name does not exist.</li>
  <li>Raise <code>ValueError("cycle")</code> if <code>prerequisite</code> is <code>name</code> itself.</li>
  <li>Raise <code>ValueError("cycle")</code> if <code>prerequisite</code> already waits on <code>name</code>, directly or through other steps.</li>
  <li>Recording the same prerequisite again changes nothing. It is counted once.</li>
</ul>

<h3>BuildScheduler.ready()</h3>
<p>Return the names of the steps that can run now, in the order
<code>step()</code> would run them.</p>
<p>Requirements:</p>
<ul>
  <li>A step can run now when its state is <code>"waiting"</code>.</li>
  <li>Sort by priority, largest first, then by submission order.</li>
  <li>If no step can run, return <code>[]</code>.</li>
</ul>

<h3>Important</h3>
<p>The tests check every return value.</p>
<p>A cycle can close through several steps. When <code>c</code> waits on
<code>b</code> and <code>b</code> waits on <code>a</code>,
<code>require("a", "c")</code> raises <code>ValueError("cycle")</code>.</p>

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
<h3>Objective</h3>
<p>Retry a step that fails after a growing wait, and give up after three
runs.</p>

<p>This level adds:</p>

<pre><code>class BuildScheduler:
    def flaky(self, name: str, failures: int) -&gt; int
    def attempts(self, name: str) -&gt; int</code></pre>

<h3>Failing runs</h3>
<ul>
  <li><code>flaky</code> sets how many of a step's coming runs fail. Each run that starts while that number is above <code>0</code> fails and lowers it by <code>1</code>. Any other run succeeds.</li>
  <li>A failed run still advances the clock by the step's duration.</li>
  <li>After a failed run, let <code>n</code> be the number of runs the step has had. If <code>n</code> is <code>3</code>, the step is <code>"failed"</code> and never runs again.</li>
  <li>Otherwise the step waits <code>2 ** (n - 1)</code> units: <code>1</code> after its first run, <code>2</code> after its second. It can run again once the clock reaches the clock time after the failed run plus the wait.</li>
  <li>A step in its wait is <code>"backoff"</code>. It stays <code>"backoff"</code> until its next run starts, even after the wait is over.</li>
</ul>

<h3>Skipped steps</h3>
<ul>
  <li>A step that is not done and not failed checks its prerequisites in the order they were recorded. The first prerequisite that is not done decides its state. If that prerequisite is <code>"failed"</code> or <code>"skipped"</code>, the step is <code>"skipped"</code>. Otherwise it is <code>"blocked"</code>.</li>
  <li>If every prerequisite is done, the step is <code>"waiting"</code> or <code>"backoff"</code> as described above.</li>
  <li>A skipped step never runs.</li>
  <li><code>submit</code> now returns the number of steps that are not done, not failed and not skipped.</li>
</ul>

<h3>Choosing the next run</h3>
<ul>
  <li>A step can run now when it is <code>"waiting"</code>, or when it is <code>"backoff"</code> and its wait is over. <code>ready()</code> returns these steps.</li>
  <li>Steps that can run now are ordered as before: priority, largest first, then submission order.</li>
  <li>A step in <code>"backoff"</code> whose wait is not over does not hold up other steps.</li>
</ul>

<h3>BuildScheduler.step()</h3>
<p>Run the next step and return what happened.</p>
<p>Requirements:</p>
<ul>
  <li>If a step can run now, run the first one in <code>ready()</code> order.</li>
  <li>If no step can run now but a step is in <code>"backoff"</code>, advance the clock to the earliest time a wait ends, in one call to <code>clock.advance</code>. Then run the first step that can run at that time.</li>
  <li>A successful run returns <code>f"run {name} {finished_at}"</code>.</li>
  <li>A failed run that will be retried returns <code>f"retry {name} {next_run_at}"</code>, where <code>next_run_at</code> is the time the wait ends.</li>
  <li>A failed third run returns <code>f"fail {name} {finished_at}"</code>.</li>
  <li>If no step can run and none is in <code>"backoff"</code>, return <code>"idle"</code>.</li>
</ul>

<h3>BuildScheduler.flaky(name, failures)</h3>
<p>Set the number of coming runs of the step that fail, replacing any earlier
value, and return <code>failures</code>.</p>

<h3>BuildScheduler.attempts(name)</h3>
<p>Return how many times the step has run, failed runs included.</p>

<h3>Constraints</h3>
<ul>
  <li><code>failures</code> is an <code>int</code> of <code>0</code> or more.</li>
  <li>The clock can reach tens of millions of units.</li>
</ul>

<h3>Important</h3>
<p>The tests check every return value, the clock time, and how many times
<code>clock.advance</code> was called (against an upper limit).</p>
<p>Moving the clock to a wait's end one unit at a time reaches the right time
and still fails, because the number of <code>clock.advance</code> calls is
over the limit.</p>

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
<h3>Objective</h3>
<p>Take the retry rule for a step from an object the caller hands in.</p>

<p>The tests hand in rule objects of classes you have not seen. A rule has one
method, and it is the only thing you may use:</p>

<pre><code>rule.next_delay(attempt)   # returns an int, or None</code></pre>

<p><code>attempt</code> is the number of runs the step has had. The result is
the number of units to wait before the next run, or <code>None</code> for no
more runs.</p>

<p>This level adds:</p>

<pre><code>class BuildScheduler:
    def policy(self, name: str, rule) -&gt; int
    def plan(self, name: str) -&gt; list</code></pre>

<h3>Rules</h3>
<ul>
  <li>After a failed run, the scheduler calls <code>next_delay(n)</code> on the step's rule, where <code>n</code> is the number of runs the step has had.</li>
  <li>If it returns <code>None</code>, the step is <code>"failed"</code> and <code>step()</code> returns <code>f"fail {name} {finished_at}"</code>.</li>
  <li>Otherwise the step is <code>"backoff"</code> for that many units, and <code>step()</code> returns <code>f"retry {name} {next_run_at}"</code>.</li>
  <li>A step that was never given a rule uses the level 3 rule: <code>next_delay(n)</code> is <code>None</code> when <code>n &gt;= 3</code>, and <code>2 ** (n - 1)</code> otherwise.</li>
  <li>Do not rely on anything about a rule object except <code>next_delay</code>: not its class, not its fields.</li>
</ul>

<h3>BuildScheduler.policy(name, rule)</h3>
<p>Give the step a rule and return the number of distinct steps that have been
given a rule.</p>
<p>Requirements:</p>
<ul>
  <li>A new rule replaces the step's earlier rule.</li>
  <li>Giving the same step a rule again does not change the count.</li>
</ul>

<h3>BuildScheduler.plan(name)</h3>
<p>Return the waits the step's rule asks for, starting from its first run.</p>
<p>Requirements:</p>
<ul>
  <li>Call <code>next_delay(1)</code>, <code>next_delay(2)</code> and so on, and collect the results.</li>
  <li>Stop at the first <code>None</code>. It is not part of the list.</li>
  <li>Stop after <code>8</code> values even if the rule has not returned <code>None</code>.</li>
  <li>If <code>next_delay(1)</code> is <code>None</code>, return <code>[]</code>.</li>
</ul>

<h3>Important</h3>
<p>The tests check every return value, the clock time, and how many times
<code>clock.advance</code> was called (against an upper limit).</p>
<p>A step without a rule behaves exactly as at level 3. Its
<code>plan</code> is <code>[1, 2]</code>.</p>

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
  loadTests: () =>
    import('./build-scheduler.tests.json').then((module) => module.default as TestCase[]),
}
