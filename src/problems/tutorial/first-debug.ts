import type { Problem, TestCase } from '../types'
import referencePython from './first-debug.reference.py?raw'
import runnerPython from './first-debug.runner.py?raw'
import starterPython from './first-debug.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>A guided debugging round in five steps. The editor holds a complete
<code>WordCount</code> class. It runs, but it has two bugs.</p>
<p>Fix the class by changing the existing code. Do not rewrite it.</p>

<p>The class has the following methods:</p>

<pre><code>class WordCount:
    def __init__(self)
    def add_line(self, line) -&gt; int
    def count(self, word) -&gt; int
    def lines(self) -&gt; int
    def total(self) -&gt; int
    def distinct(self) -&gt; int
    def top(self, size) -&gt; list[str]</code></pre>

<h3>Words</h3>
<ul>
  <li>A line is split into words on runs of spaces.</li>
  <li>Words are case insensitive. <code>"Cat"</code>, <code>"cat"</code> and <code>"CAT"</code> are the same word.</li>
  <li>The class stores every word in lowercase.</li>
</ul>

<h3>WordCount.add_line(line)</h3>
<p>Count every word on <code>line</code>. Return how many different words have
been seen so far, over all lines.</p>

<h3>WordCount.count(word)</h3>
<p>Return how many times <code>word</code> has been seen, or <code>0</code> if it
has never been seen. <code>word</code> can be typed in any case:
<code>count("Cat")</code> and <code>count("cat")</code> return the same
number.</p>

<h3>WordCount.lines(), WordCount.total(), WordCount.distinct()</h3>
<ul>
  <li><code>lines()</code> returns how many lines have been added.</li>
  <li><code>total()</code> returns how many words have been seen in all, counting repeats.</li>
  <li><code>distinct()</code> returns how many different words have been seen.</li>
</ul>

<h3>WordCount.top(size)</h3>
<p>Return the <code>size</code> most common words, in lowercase.</p>
<p>Requirements:</p>
<ul>
  <li>A word with a higher count comes first.</li>
  <li>Words with the same count come in alphabetical order.</li>
  <li>If fewer than <code>size</code> words are known, return all of them.</li>
</ul>
`

export const tutorialFirstDebug: Problem = {
  slug: 'tutorial-first-debug',
  title: 'Tutorial: Your First Debugging Round',
  difficulty: 'Easy',
  budgetMinutes: 25,
  category: 'tutorial',
  group: 'debugging',
  topics: ['Tutorial', 'Debugging'],
  oopFocus: [
    'Reproducing a failure before changing anything',
    'Using the tests that pass to narrow where a bug can be',
    'Naming a bug, not just making the red go away',
  ],
  summary: 'Five guided steps through a real debugging round: reproduce, narrow, fix, fix, name.',
  description,
  levels: [
    {
      level: 1,
      title: 'Run it first',
      goal: 'See the code work before you decide it is broken.',
      description: 'Reproduce before you change anything.',
      statement: `
<h3>Objective</h3>
<p>Run the starter without changing it and confirm that this step's tests
pass.</p>

<h3>Rules</h3>
<ul>
  <li>Change nothing in the file.</li>
  <li>This step's tests pass on the starter. Compare each output with the expected output.</li>
</ul>

<h3>Example</h3>
<pre><code>counter = WordCount()
counter.add_line("the cat sat")       # 3
counter.add_line("the dog sat the")   # 4
counter.lines()                       # 2
counter.total()                       # 7
counter.distinct()                    # 4
counter.count("sat")                  # 2
counter.top(2)                        # ["the", "sat"]</code></pre>`,
      why: `
<p>The first move in a debugging round is not reading the code. It is running it.</p>
<p>You need to know two things before a fix can mean anything: that you can make
the program do something at all, and what it looks like when it is behaving. A
fix applied to code you have never run is a guess, and you will not be able to
tell a good guess from a lucky one.</p>
<p>So this step costs you nothing but the act. That is deliberate.</p>`,
      reveal: `
<p>There is nothing to write. Press Run.</p>
<p>If the cases are red, something is wrong with the setup rather than with the
class, because this step's inputs do not reach either bug.</p>`,
    },
    {
      level: 2,
      title: 'Narrow it',
      goal: 'Prove that counting works, so the bug is somewhere else.',
      description: 'Use the tests that pass to shrink where a bug can hide.',
      statement: `
<h3>Objective</h3>
<p>Run the starter again and use this step's passing tests to rule out part of
the class.</p>

<h3>Rules</h3>
<ul>
  <li>Change nothing in the file.</li>
  <li>This step's tests add words in mixed case. Several of them type the same word in more than one case.</li>
  <li>They check <code>lines()</code>, <code>total()</code>, <code>distinct()</code>, <code>top()</code> and <code>count()</code>. Every <code>count()</code> call asks in lowercase.</li>
  <li>They pass on the starter.</li>
</ul>

<h3>Example</h3>
<pre><code>counter = WordCount()
counter.add_line("The cat sat")   # 3
counter.add_line("the cat ran")   # 4
counter.distinct()                # 4
counter.total()                   # 6
counter.count("cat")              # 2</code></pre>`,
      why: `
<p>A passing test is evidence, and most people throw it away.</p>
<p>One of this step's cases feeds in <code>Dog Cat</code>, then
<code>DOG cat</code>, then <code>dog CAT</code>. Three lines, six words, and
<code>distinct()</code> comes back as <code>2</code> while <code>total()</code>
comes back as <code>6</code>. So the counting side already folds case correctly.
Whatever is wrong, it is not in how words go in.</p>
<p>That is half the class eliminated, from a test that is green. Doing this
before reading any code is what stops a debugging round turning into an
hour of reading every line with equal attention.</p>`,
      reveal: `
<p>There is nothing to write. What this step wanted you to notice:</p>
<p><code>add_line</code> lowercases as it counts, and the passing tests prove it.
So the bug is on the reading side, in one of the methods that answers questions
about <code>_counts</code>. Look at <code>count</code> and <code>top</code>.</p>`,
    },
    {
      level: 3,
      title: 'The first bug',
      goal: 'Fix the one that shows when you ask with a capital letter.',
      description: 'Change one thing, then read the failure again.',
      statement: `
<h3>Objective</h3>
<p>Fix the bug that makes a word asked with a capital letter return
<code>0</code>.</p>

<h3>Rules</h3>
<ul>
  <li>This step's tests call <code>count()</code> with words that contain a capital letter. On the starter those calls return <code>0</code>.</li>
  <li><code>count(word)</code> returns the same number whatever case <code>word</code> is typed in.</li>
  <li>Change only the method responsible.</li>
  <li>The tests of steps 1 and 2 must still pass.</li>
</ul>

<h3>Example</h3>
<pre><code>counter = WordCount()
counter.add_line("The cat sat")   # 3
counter.add_line("the cat ran")   # 4
counter.count("The")              # 2
counter.count("Cat")              # 2
counter.count("cat")              # 2
counter.count("CAT")              # 2</code></pre>`,
      why: `
<p>Step 2 narrowed it to the reading side. This step gives you the failure that
points at which reader.</p>
<p><code>Count Cat</code> returns <code>0</code> while <code>Count cat</code>
returns <code>2</code>. Both are asking about the same word, so the difference is
in what the method does to the word before it looks it up.</p>
<p>Resist fixing both bugs at once even if you have already seen the second one.
One change, one run, one reading of what moved. That habit is the whole reason
this tutorial exists.</p>`,
      reveal: `
<pre><code>def count(self, word):
    return self._counts.get(word.lower(), 0)</code></pre>
<p><code>add_line</code> stores keys lowercased, so <code>count</code> has to look
them up lowercased. The two halves of a dictionary have to agree about what a key
is, and only one of them did.</p>`,
    },
    {
      level: 4,
      title: 'The second bug',
      goal: 'Fix the one that only shows when two words tie.',
      description: 'A bug that needs the right input before it says anything.',
      statement: `
<h3>Objective</h3>
<p>Fix the bug that returns words with the same count in the wrong order.</p>

<h3>Rules</h3>
<ul>
  <li>This step's tests call <code>top()</code> on text where several words were seen the same number of times.</li>
  <li>Words with the same count come out in alphabetical order.</li>
  <li>Do not change the method fixed in step 3.</li>
  <li>The tests of steps 1 to 3 must still pass.</li>
</ul>

<h3>Example</h3>
<pre><code>counter = WordCount()
counter.add_line("pear apple pear")   # 2
counter.add_line("fig apple date")    # 4
counter.add_line("date fig")          # 4
counter.top(3)                        # ["apple", "date", "fig"]
counter.top(5)                        # ["apple", "date", "fig", "pear"]</code></pre>`,
      why: `
<p>This bug was there the whole time and nothing you ran in steps 1 to 3 showed
it. Those steps did call <code>top()</code>, and every time they did, the words
that came back sat on different counts, with no tie straddling the place the
list was cut. Some of that text did hold tied words further down, and the
answer never reached them.</p>
<p>That is the normal case, not the exception. A bug does not announce itself: it
waits for input with the right shape. When you are hunting one, the question is
not only what the code does, it is what input would make the code's mistake
visible.</p>
<p>The statement says ties go alphabetically. Read <code>top</code> and ask what
it does when two counts are equal.</p>`,
      reveal: `
<pre><code>def top(self, size):
    ranked = sorted(self._counts.items(), key=lambda item: (-item[1], item[0]))
    return [word for word, _seen in ranked[:size]]</code></pre>
<p>Sorting by <code>-item[1]</code> alone leaves tied words in whatever order
they happened to be in, which is the order they first arrived in and is not the
order the statement promised. Adding <code>item[0]</code> as the second key gives
ties a total order, so the answer no longer depends on something nobody wrote
down.</p>`,
    },
    {
      level: 5,
      title: 'Name them',
      goal: 'Fill in the BUGS list.',
      description: 'Why naming the bug is what the round was actually asking for.',
      statement: `
<h3>Objective</h3>
<p>Name the two bugs in the <code>BUGS</code> list at the top of the file.</p>
<p>This level adds:</p>
<pre><code>BUGS = [
    ('WordCount.count', 'one line on why this was wrong'),
]</code></pre>

<h3>BUGS list</h3>
<ul>
  <li>Add one tuple per bug: the method name, written <code>Class.method</code>, and one line on the root cause.</li>
  <li>The <code>Declare</code> test prints <code>bug &lt;name&gt;</code> for each entry, sorted by name.</li>
  <li>The names are judged. The reasons are not compared.</li>
</ul>

<h3>Important</h3>
<p>This step's other four tests run the whole class with both fixes in place.
They pass once steps 3 and 4 are done. This step does not change the class.</p>

<h3>Example</h3>
<pre><code>BUGS = [
    ('WordCount.count', '...'),
    ('WordCount.top', '...'),
]
# Declare prints:
# bug WordCount.count
# bug WordCount.top</code></pre>`,
      why: `
<p>The tests are green. Why is there another step?</p>
<p>Because "the red went away" and "I know what was wrong" are different states,
and only one of them is worth anything tomorrow. A fix you cannot name is a fix
you cannot explain in review, cannot check for elsewhere in the codebase, and
cannot be sure was a fix rather than a coincidence.</p>
<p>The reasons are never compared against anything, so nothing is stopping you
writing nonsense. The reason to write the real thing is that this is the
sentence you would say out loud in an interview, and the habit of having one
ready is the point.</p>`,
      reveal: `
<pre><code>BUGS = [
    ('WordCount.count', 'looked the word up as typed, so a capital letter missed'),
    ('WordCount.top', 'ranked by count alone, so words that tie came out in any order'),
]</code></pre>
<p>Two entries, both naming a method that exists. A name nobody can act on is
worse than no name.</p>`,
    },
  ],
  hints: [],
  editorial: `
<p>Two bugs, and five steps that were about the method rather than the bugs.</p>

<h3>WordCount.count</h3>
<p><code>add_line</code> lowercases a word before storing it and
<code>count</code> did not lowercase before looking it up. The two sides of a
dictionary disagreed about what a key is. Nothing raises, nothing logs: the
lookup simply misses and reports zero, which is a perfectly plausible answer.</p>

<h3>WordCount.top</h3>
<p>Sorting by count alone leaves tied words in the order they first arrived in,
which is not an order anybody promised. The fix adds the word itself as a second
sort key, giving ties a total order. A comparison that is not total leaves the
answer resting on something nobody wrote down, and here that was the order the
lines happened to be fed in.</p>

<h3>What the five steps were</h3>
<p>Reproduce, narrow, fix one thing, fix the next thing, name them. That sequence
is the whole content of a debugging round, and it is worth more than either of
these two bugs.</p>
<p>Step 2 is the one people skip. A passing test told you the counting side was
sound and cut the search in half before a single line was read.</p>
<p>Step 4's bug is worth one more look. It was in the file the whole time, and
every <code>top()</code> call in steps 1 to 3 handed back words on different
counts, with no tie straddling the cut, so it never had a chance to show. Step 1
even had a tie in its text, between <code>cat</code> and <code>dog</code> on one
each, and a <code>Top 2</code> that stopped above it. Finding a bug like that
means asking what input would make it visible, not staring harder at the
code.</p>

<h3>Where to go next</h3>
<p><a href="/problem/debug-cart-totals">Debug: Cart Totals</a> is the same round
with nobody walking you through it: a small shop repository, two bug reports,
a terminal to run the tests, and no step telling you which method to look at.</p>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./first-debug.tests.json').then((module) => module.default as TestCase[]),
}
