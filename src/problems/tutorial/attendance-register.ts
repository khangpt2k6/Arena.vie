import type { Problem, TestCase } from '../types'
import referencePython from './attendance-register.reference.py?raw'
import runnerPython from './attendance-register.runner.py?raw'
import starterPython from './attendance-register.starter.py?raw'

const description = `
<p>A guided build. Seven steps, each one small, and the next one does not open
until the current one passes.</p>

<p>You are writing a <code>Register</code>: the list of who is in a room right
now. By the end it has seven methods and one private list, and nothing outside
the class has ever touched that list.</p>

<p>That is the whole lesson. A class owns its data and decides what the outside
is allowed to ask. Every step is one more move in that argument.</p>

<p class="note">Stuck on a step? Run it three times and a button appears that
shows you the answer for that step. Taking it is recorded, and it does not open
the next step: that still takes a green run.</p>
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
<p>Write <code>__init__</code> and <code>check_in(name)</code>.</p>
<p><code>__init__</code> starts with nobody in the room.
<code>check_in(name)</code> adds the name and returns <code>True</code>. If the
name is already in the room it changes nothing and returns
<code>False</code>.</p>`,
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
<p>Write <code>is_present(name)</code>. Return <code>True</code> when that name
is in the room and <code>False</code> otherwise.</p>`,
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
<p>Write <code>count()</code>. Return how many names are in the room.</p>`,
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
<p>Write <code>check_out(name)</code>. Remove the name and return
<code>True</code>. If the name is not in the room, change nothing and return
<code>False</code>.</p>`,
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
<p>Write <code>roll()</code>. Return the names in the room, in the order they
checked in.</p>
<p>Some of this step's tests take what you return, edit it, and then ask the
register what it holds. The register must be unchanged.</p>`,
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
<p>Write <code>reset()</code>. Empty the room and return how many names were
dropped.</p>`,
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
<p>Write <code>absent(roster)</code>. <code>roster</code> is a list of names.
Return the ones that are not in the room, in the order they appear in
<code>roster</code>.</p>`,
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
