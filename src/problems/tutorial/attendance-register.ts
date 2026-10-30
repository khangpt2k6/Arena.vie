import type { Problem, TestCase } from '../types'
import referencePython from './attendance-register.reference.py?raw'
import runnerPython from './attendance-register.runner.py?raw'
import starterPython from './attendance-register.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Implement a <code>Register</code> class that tracks which names are in a
room. You build it in seven steps. Each step adds methods to the same class. The
next step opens when the current one passes.</p>

<h3>State</h3>
<p>The register stores the names in one private list, <code>self._present</code>.
The starter's <code>__init__</code> already creates it. Code outside the class
must never read or change this list directly.</p>

<h3>Names</h3>
<ul>
  <li>A name is a string with no spaces.</li>
  <li>Names are compared exactly. <code>"Ana"</code> and <code>"ana"</code> are different names, and so are <code>"ana"</code> and <code>"anabel"</code>.</li>
</ul>

<p class="note">After three failed runs on a step, a Show answer button
appears. Using it is recorded. The next step still opens only on a passing
run.</p>
`

export const tutorialAttendanceRegister: Problem = {
  slug: 'tutorial-attendance-register',
  title: 'Tutorial: Attendance Register',
  difficulty: 'Easy',
  budgetMinutes: 30,
  category: 'tutorial',
  group: 'modelling',
  topics: ['Tutorial', 'Encapsulation', 'Collections'],
  oopFocus: [
    'Deciding what state a class owns',
    'Answering a question instead of handing over the data',
    'Returning a copy, so a caller cannot reach back in',
  ],
  summary: 'Build a class from nothing in seven guided steps, and never let its list out.',
  description,
  levels: [
    {
      level: 1,
      title: 'The room, and who walks in',
      goal: 'Hold the names, and add one.',
      description: 'What the register owns, and the method that puts a name in it.',
      statement: `
<h3>Objective</h3>
<p>Let a name check in to the room.</p>
<p>This level adds:</p>
<pre><code>class Register:
    def __init__(self)
    def check_in(self, name) -&gt; bool</code></pre>

<h3>Register()</h3>
<p>Create an empty register (nobody in the room). The starter already does this.</p>

<h3>Register.check_in(name)</h3>
<p>Add <code>name</code> to the room. Return whether it was added.</p>
<p>Requirements:</p>
<ul>
  <li>If <code>name</code> is not in the room, add it and return <code>True</code>.</li>
  <li>If <code>name</code> is already in the room, change nothing and return <code>False</code>.</li>
</ul>

<h3>Example</h3>
<pre><code>register = Register()
register.check_in("ana")   # True
register.check_in("ben")   # True</code></pre>`,
      why: `
<p>Before any behaviour, decide what this class is the owner of. A register is
the list of who is here. One list, named <code>_present</code>, and the leading
underscore is a promise that nothing outside reads it.</p>
<p>A list and not a set, because the order people arrived in is something the
register will be asked about later. A list and not a dict, because there is
nothing yet to store against a name.</p>`,
      reveal: `
<pre><code>def __init__(self):
    self._present = []

def check_in(self, name):
    if name in self._present:
        return False
    self._present.append(name)
    return True</code></pre>
<p><code>check_in</code> returns a fact about what it did, not the list itself.
That is the shape every method here will have.</p>`,
    },
    {
      level: 2,
      title: 'Is this person here?',
      goal: 'Answer a question about the room.',
      description: 'The first method that answers instead of changing anything.',
      statement: `
<h3>Objective</h3>
<p>Answer whether a name is in the room.</p>
<p>This level adds:</p>
<pre><code>class Register:
    def is_present(self, name) -&gt; bool</code></pre>

<h3>Register.is_present(name)</h3>
<p>Return <code>True</code> if <code>name</code> is in the room, otherwise
<code>False</code>. Do not change the register.</p>

<h3>Example</h3>
<pre><code>register = Register()
register.check_in("ana")      # True
register.check_in("ben")      # True
register.is_present("ana")    # True
register.is_present("cleo")   # False</code></pre>`,
      why: `
<p>There are two ways to let somebody find out whether a name is here. Hand them
the list and let them search it, or answer the question yourself.</p>
<p>Handing over the list means every caller writes its own search, and the day
the register stops using a list they all break. Answering means the register can
change how it stores things and nobody notices.</p>`,
      reveal: `
<pre><code>def is_present(self, name):
    return name in self._present</code></pre>
<p>One line, and no code outside the class has to know the register uses a list.
Look at what the line itself does not depend on: <code>in</code> reads the same
on a set or a dict, so the day the storage changes, this method does not.</p>`,
    },
    {
      level: 3,
      title: 'How many are here?',
      goal: 'Let the class count, not the caller.',
      description: 'The second question the register answers about itself.',
      statement: `
<h3>Objective</h3>
<p>Report how many names are in the room.</p>
<p>This level adds:</p>
<pre><code>class Register:
    def count(self) -&gt; int</code></pre>

<h3>Register.count()</h3>
<p>Return the number of names in the room. An empty room returns <code>0</code>.
Do not change the register.</p>

<h3>Example</h3>
<pre><code>register = Register()
register.count()             # 0
register.check_in("ana")     # True
register.count()             # 1
register.check_in("ben")     # True
register.check_in("ana")     # False
register.count()             # 2
register.is_present("ben")   # True</code></pre>`,
      why: `
<p>This is the same argument as step 2 with the stakes raised. A caller who wants
a count could ask for the list and take its length. If the register ever started
holding people who have left but had not been removed, that shortcut would count
them anyway, and every caller who took it would be wrong in the same way.</p>
<p>A count that lives inside the class has one definition. A count that lives in
the callers has as many definitions as there are callers.</p>`,
      reveal: `
<pre><code>def count(self):
    return len(self._present)</code></pre>
<p>Trivial today. The point is where it lives, not what it does.</p>`,
    },
    {
      level: 4,
      title: 'Walking out',
      goal: 'Remove a name, and decide what happens when there is nothing to remove.',
      description: 'Returning False instead of raising, and who that decision belongs to.',
      statement: `
<h3>Objective</h3>
<p>Let a name check out of the room.</p>
<p>This level adds:</p>
<pre><code>class Register:
    def check_out(self, name) -&gt; bool</code></pre>

<h3>Register.check_out(name)</h3>
<p>Remove <code>name</code> from the room. Return whether it was removed.</p>
<p>Requirements:</p>
<ul>
  <li>If <code>name</code> is in the room, remove it and return <code>True</code>.</li>
  <li>If <code>name</code> is not in the room, change nothing and return <code>False</code>. Do not raise.</li>
  <li>A name that has checked out can check in again.</li>
</ul>

<h3>Example</h3>
<pre><code>register = Register()
register.check_in("ana")      # True
register.check_in("ben")      # True
register.check_out("ana")     # True
register.count()              # 1
register.is_present("ana")    # False
register.check_out("cleo")    # False
register.count()              # 1</code></pre>`,
      why: `
<p>Somebody checks out who was never here. Is that an error?</p>
<p>The register cannot know. Maybe it is a double-click on a button, which is
routine, and maybe it is a bug in the caller, which is not. So it does not decide:
it reports what happened and lets the caller decide. A method that raises has
made that choice for everybody who will ever call it.</p>
<p>Note what this rules out: <code>self._present.remove(name)</code> on its own
raises <code>ValueError</code> when the name is missing. The guard is the
behaviour, not a safety net around it.</p>`,
      reveal: `
<pre><code>def check_out(self, name):
    if name not in self._present:
        return False
    self._present.remove(name)
    return True</code></pre>
<p>Same shape as <code>check_in</code>: a boolean saying what happened. A pair of
methods that report the same way is easier to use than a pair that do not.</p>`,
    },
    {
      level: 5,
      title: 'The roll',
      goal: 'Hand back the names without handing back the list.',
      description: 'The step this whole tutorial is built around.',
      statement: `
<h3>Objective</h3>
<p>Return the names in the room in arrival order, without giving out the
register's own list.</p>
<p>This level adds:</p>
<pre><code>class Register:
    def roll(self) -&gt; list[str]</code></pre>

<h3>Register.roll()</h3>
<p>Return the names in the room, in the order they checked in.</p>
<p>Requirements:</p>
<ul>
  <li>A name that checked out and checked in again is ordered by its latest check-in.</li>
  <li>An empty room returns an empty list.</li>
  <li>Return a new list. Changing the returned list must not change the register.</li>
</ul>

<h3>Important</h3>
<p>Some tests modify the list returned by <code>roll()</code>, then call
<code>roll()</code> and <code>count()</code> again. Both must still reflect the
register as it was before the modification.</p>

<h3>Example</h3>
<pre><code>register = Register()
register.check_in("ana")     # True
register.check_in("ben")     # True
register.check_in("cleo")    # True
register.check_out("ben")    # True
register.roll()              # ["ana", "cleo"]
register.check_in("ben")     # True
register.roll()              # ["ana", "cleo", "ben"]</code></pre>`,
      why: `
<p><code>return self._present</code> passes the obvious tests and is wrong.</p>
<p>It does not return the names. It returns the register's own list, and from
that moment the caller can append to it, sort it, or empty it, and the register
has no idea. Every guard you wrote in steps 1 and 4 is now optional, because
there is a way around them.</p>
<p>Ownership is not a comment on a field. It is whether anyone else is holding a
reference to it.</p>`,
      reveal: `
<pre><code>def roll(self):
    return list(self._present)</code></pre>
<p><code>list(...)</code> builds a new list with the same names in it. The caller
gets the answer and the register keeps its state. This is the single most
reusable habit in the tutorial: when a method returns a collection the object
owns, copy it on the way out.</p>`,
    },
    {
      level: 6,
      title: 'Emptying the room',
      goal: 'Clear the register and report what was dropped.',
      description: 'A change that also answers a question.',
      statement: `
<h3>Objective</h3>
<p>Empty the room and report how many names were removed.</p>
<p>This level adds:</p>
<pre><code>class Register:
    def reset(self) -&gt; int</code></pre>

<h3>Register.reset()</h3>
<p>Remove every name from the room. Return how many names were in the room just
before the call.</p>
<p>Requirements:</p>
<ul>
  <li>An empty room returns <code>0</code>.</li>
  <li>Names can check in again after a reset.</li>
</ul>

<h3>Example</h3>
<pre><code>register = Register()
register.check_in("ana")    # True
register.check_in("ben")    # True
register.reset()            # 2
register.count()            # 0
register.roll()             # []
register.check_in("cleo")   # True
register.roll()             # ["cleo"]
register.reset()            # 1
register.reset()            # 0</code></pre>`,
      why: `
<p>The caller is about to lose information, so give it to them on the way out.
Returning the number dropped from <code>reset</code> costs one line and saves
every caller from having to call <code>count()</code> first and remember the
answer.</p>
<p>There are two ways to empty a list and they are not the same.
<code>self._present = []</code> points the register at a fresh list.
<code>self._present.clear()</code> empties the one it has. They behave
identically here, and they would not if step 5 had handed the list out.</p>`,
      reveal: `
<pre><code>def reset(self):
    dropped = len(self._present)
    self._present = []
    return dropped</code></pre>
<p>Read the number before emptying, not after. This is the most common way to get
this method wrong.</p>`,
    },
    {
      level: 7,
      title: 'Who is missing',
      goal: 'Answer a question about data the caller brought.',
      description: 'The caller hands in a roster, the register answers, and the list still never leaves.',
      statement: `
<h3>Objective</h3>
<p>You are given a roster. Return the names on it that are not in the room.</p>
<p>This level adds:</p>
<pre><code>class Register:
    def absent(self, roster) -&gt; list[str]</code></pre>

<h3>Register.absent(roster)</h3>
<p>Return the names in <code>roster</code> that are not in the room.</p>
<p>Requirements:</p>
<ul>
  <li><code>roster</code> is a list of names.</li>
  <li>Keep the order of <code>roster</code>, not the order the names checked in.</li>
  <li>If every name in <code>roster</code> is in the room, return an empty list.</li>
  <li>Do not change the register.</li>
</ul>

<h3>Example</h3>
<pre><code>register = Register()
register.check_in("ben")                          # True
register.check_in("ana")                          # True
register.absent(["ana", "ben", "cleo", "dane"])   # ["cleo", "dane"]
register.check_out("ana")                         # True
register.absent(["ana", "ben", "cleo", "dane"])   # ["ana", "cleo", "dane"]</code></pre>`,
      why: `
<p>This is the shape everything so far has been building toward. The caller owns
the roster. The register owns who is here. Neither one hands its list to the
other: the caller passes its data in, and the register passes an answer back.</p>
<p>Now look back at the finished class. Seven methods, and not one of them returns
<code>self._present</code>. That is what encapsulation actually is, and it is not
the underscore in the field name.</p>`,
      reveal: `
<pre><code>def absent(self, roster):
    return [name for name in roster if name not in self._present]</code></pre>
<p>Roster order, not room order, because the caller asked about their list and an
answer is easier to read when it lines up with the question.</p>`,
    },
  ],
  hints: [],
  editorial: `
<p>One private list and seven methods, and the argument runs through all of
them.</p>

<h3>The list never leaves</h3>
<p>Steps 2, 3 and 7 all answer questions the caller could have answered for
itself if it had the list. Step 5 is where it would have got the list, and it
does not, because <code>roll</code> copies on the way out. Take away any one of
those and the private field stops meaning anything.</p>

<h3>Booleans over exceptions</h3>
<p><code>check_in</code> and <code>check_out</code> both report what happened
rather than raising. The register does not know whether a duplicate check-in is a
bug or a double-click, and a method that raises has decided that for every caller
it will ever have.</p>

<h3>Where to go next</h3>
<p><a href="/problem/shopping-cart">Shopping Cart</a> is this same lesson with
the guide rails taken off: one class, its own lines, and a statement that tells
you what it must do without telling you how to get there.</p>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./attendance-register.tests.json').then(
      (module) => module.default as TestCase[],
    ),
}
