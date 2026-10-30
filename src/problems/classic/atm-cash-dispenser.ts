import type { Problem, TestCase } from '../types'
import referencePython from './atm-cash-dispenser.reference.py?raw'
import runnerPython from './atm-cash-dispenser.runner.py?raw'
import starterPython from './atm-cash-dispenser.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>You are building a cash machine that holds notes in a fixed set of denominations. It pays exact amounts only, and it uses as many large notes as possible.</p>

<p>Implement the following methods in the provided <code>ATM</code> class:</p>

<pre><code>class ATM:
    def __init__(self, denominations)
    def load(self, denomination, count) -&gt; int
    def count(self, denomination) -&gt; int
    def total(self) -&gt; int
    def notes(self) -&gt; int
    def inventory(self) -&gt; list[str]
    def can_dispense(self, amount) -&gt; bool
    def withdraw(self, amount) -&gt; list[str]
    def empty(self) -&gt; int</code></pre>

<h3>Note entries</h3>
<p><code>inventory()</code> and <code>withdraw()</code> return a list of <strong>entries</strong>, one per denomination, in this format:</p>
<pre><code>'&lt;denomination&gt; x&lt;count&gt;'</code></pre>
<p>For example, three notes of 50 is <code>'50 x3'</code>.</p>
<ul>
  <li>Both lists are ordered from the largest denomination to the smallest.</li>
  <li>An entry never has a count of 0.</li>
</ul>

<h3>Dispensing rule</h3>
<ul>
  <li>A withdrawal is exact. The machine pays a combination of held notes that sums to the amount, or it pays nothing.</li>
  <li>If several combinations work, take as many notes of the largest denomination as possible. On a tie, take as many of the next largest, and so on down.</li>
  <li>This is not the same as paying with the fewest notes. Holding one 6, two 5s and ten 1s, paying 10 uses the 6 and four 1s.</li>
  <li>The largest note is not always part of a working combination. Holding one 4 and two 3s, paying 6 uses the two 3s.</li>
</ul>

<h3>ATM(denominations)</h3>
<p>Create a machine that accepts the given denominations and holds no notes.</p>
<p>Requirements:</p>
<ul>
  <li>If a denomination appears more than once, raise <code>ValueError('denominations must not repeat')</code>.</li>
  <li>The denominations can be given in any order.</li>
</ul>

<h3>ATM.load(denomination, count)</h3>
<p>Add <code>count</code> notes of <code>denomination</code>. Return how many notes of that denomination the machine now holds.</p>
<p>Requirements:</p>
<ul>
  <li>If the machine does not accept <code>denomination</code>, raise <code>ValueError('unknown denomination')</code>.</li>
  <li>Loading the same denomination again adds to the notes already held.</li>
</ul>

<h3>ATM.count(denomination)</h3>
<p>Return how many notes of <code>denomination</code> the machine holds.</p>
<p>Requirements:</p>
<ul>
  <li>If the machine does not accept <code>denomination</code>, raise <code>ValueError('unknown denomination')</code>.</li>
  <li>A denomination that was never loaded has a count of 0.</li>
</ul>

<h3>ATM.total(), ATM.notes(), ATM.inventory()</h3>
<ul>
  <li><code>total()</code> returns the value of all held notes: the sum of denomination times count.</li>
  <li><code>notes()</code> returns the number of held notes across all denominations.</li>
  <li><code>inventory()</code> returns one entry per denomination with at least one note held, largest first. An empty machine returns <code>[]</code>.</li>
</ul>

<h3>ATM.can_dispense(amount)</h3>
<p>Return <code>True</code> if <code>withdraw(amount)</code> would succeed, otherwise <code>False</code>.</p>
<p>Requirements:</p>
<ul>
  <li>For an amount that cannot be paid, return <code>False</code>. Never raise.</li>
  <li>Do not change the held notes.</li>
</ul>

<h3>ATM.withdraw(amount)</h3>
<p>Remove the notes for <code>amount</code> and return them as entries, largest denomination first.</p>
<p>Requirements:</p>
<ul>
  <li>The notes paid follow the dispensing rule.</li>
  <li>If no combination of held notes sums to <code>amount</code>, raise <code>ValueError('cannot dispense that amount')</code>.</li>
  <li>A refused withdrawal leaves every count unchanged.</li>
</ul>

<h3>ATM.empty()</h3>
<p>Remove every note. Return the value of the notes removed.</p>
<p>Requirements:</p>
<ul>
  <li>An empty machine returns <code>0</code>.</li>
  <li>Afterwards, the machine still accepts the same denominations and can be loaded again.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li>Denominations are positive integers.</li>
  <li>Every <code>count</code> and every <code>amount</code> is a positive integer.</li>
</ul>

<h3>Important</h3>
<p>The tests check the return value of every call and the exact message of every <code>ValueError</code>.</p>
<p>Taking the largest note first does not always work. Holding one 4 and two 3s, taking the 4 leaves 2, which cannot be paid. The correct result for 6 is the two 3s.</p>

<h3>Example</h3>
<pre><code>atm = ATM([50, 20, 10])
atm.load(50, 2)       # 2
atm.load(20, 3)       # 3
atm.load(10, 4)       # 4
atm.total()           # 200
atm.notes()           # 9
atm.inventory()       # ['50 x2', '20 x3', '10 x4']
atm.can_dispense(80)  # True
atm.withdraw(80)      # ['50 x1', '20 x1', '10 x1']
atm.count(50)         # 1
atm.empty()           # 120
atm.total()           # 0</code></pre>
`

export const atmCashDispenser: Problem = {
  slug: 'atm-cash-dispenser',
  title: 'ATM Cash Dispenser',
  difficulty: 'Medium',
  budgetMinutes: 35,
  category: 'classic',
  group: 'modelling',
  topics: ['Modelling', 'Search', 'Backtracking', 'Integer money'],
  oopFocus: [
    'Keep the one scarce resource behind the object that owns it',
    'Decide the whole operation before letting it touch any state',
    'Let a query answer a question without having a side effect',
  ],
  summary:
    'Build a dispenser that pays exact amounts only, reaches for the largest notes, and backs off when the greedy choice leads nowhere.',
  description,
  levels: [],
  hints: [
    'One tally per denomination is the only state worth keeping. Every other answer the machine gives can be derived from it.',
    'Decide the whole withdrawal before taking a single note. A plan that turns out to be impossible half way through has already damaged the drawer.',
    'Work the denominations largest first, and at each one try taking as many as possible, then one fewer, then one fewer again.',
    'A machine holding one 4 and two 3s must pay 6 with the two 3s. Taking the 4 is the natural first move and a dead end. The search has to be able to hand it back.',
    'Remember the dead ends. A remainder the denominations from here down could not finish will not finish later either. Without that memory the search walks the same tail over and over.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Does the machine have to pay exactly?</strong> Ask. Exact payment makes this more than a subtraction. Everything else rests on that answer.</li>
  <li><strong>Which combination when several work?</strong> Pin it down first. Largest notes first and fewest notes are different rules. They disagree on real inputs, and a suite written against one fails the other.</li>
  <li><strong>Is a refused withdrawal an error or a zero?</strong> An error. A caller who asked for 130 and silently got nothing cannot tell that from a working machine.</li>
  <li><strong>Can the machine dispense partially?</strong> No. That answer forces the plan to exist before any note moves.</li>
  <li><strong>Are denominations fixed?</strong> Fix them at construction, and say so. A machine that gains a denomination later invalidates nothing here, but it changes what <code>load</code> must accept.</li>
</ul>

<h3>What kind of problem is this</h3>
<ul>
  <li>A small object wrapped around a search. The modelling is a dict of tallies and eight methods that read it. A ninth routine carries the difficulty, and the statement never names it: the one that decides whether an amount can be paid.</li>
  <li>Most people write the greedy loop first. It is wrong. Noticing that before the interviewer offers the counterexample is most of the exercise.</li>
  <li>The problem also separates a decision from its effect. <code>can_dispense</code> and <code>withdraw</code> need the same answer. Only one of them may change anything.</li>
</ul>

<h3>Plan, then apply</h3>
<pre><code>plan = self._plan(amount)
if plan is None:
    raise ValueError('cannot dispense that amount')
for denomination, count in plan.items():
    self._held[denomination] -= count</code></pre>
<ul>
  <li>Nothing is deducted until the whole combination is known to exist. That ordering makes a refused withdrawal a true no-op, and it drops <code>can_dispense</code> to one line.</li>
  <li>Deducting as you search and restoring on the way back out also works. It is harder to get right. Every early return must restore, and one that forgets leaves the drawer short.</li>
  <li><code>_plan</code> returns <code>None</code> rather than raising. A query that raises cannot be asked speculatively.</li>
</ul>

<h3>Why greedy needs to back off</h3>
<pre><code>most = min(self._held[denomination], left // denomination)
for count in range(most, -1, -1):
    ...</code></pre>
<ul>
  <li>Starting at <code>most</code> and counting down yields the large-note-heavy answer. The first combination the search completes is the one the rule asks for, so it returns immediately.</li>
  <li>Denominations of 4 and 3 paying 6 is the smallest counterexample. Greedy takes the 4, cannot make 2, and stops. Real note sets rarely do this, so a greedy solution passes a casual test and fails in production.</li>
  <li>Note sets where greedy always works are called canonical. Most currencies are canonical, and the bug survives on that. This machine does not get to assume it.</li>
</ul>

<h3>What the memo is for</h3>
<ul>
  <li>Without it the search is exponential. Many prefixes reach the same remainder, and each one re-walks the whole tail of denominations below it.</li>
  <li>Recording a failed <code>(index, left)</code> pair collapses that to one visit per pair. Work is then bounded by the pair count, not by the path count.</li>
  <li>Only failures need recording. A success returns straight out through every frame and is never asked twice.</li>
</ul>

<h3>Complexity</h3>
<ul>
  <li><code>load</code> and <code>count</code>: O(1), one dict lookup.</li>
  <li><code>total</code>, <code>notes</code>, <code>inventory</code> and <code>empty</code>: O(d) in the number of denominations. Each reads every tally.</li>
  <li><code>can_dispense</code> and <code>withdraw</code>: O(d times amount) distinct <code>(denomination index, remainder)</code> pairs. Each pair tries up to as many notes of that denomination as are held.</li>
  <li>Memory: O(d) for the tallies, plus the dead-end set for the length of one search.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>A pure greedy loop. Right on every ordinary note set, wrong on the one the interviewer asks about.</li>
  <li>Deducting notes during the search and forgetting to restore them on one path back out.</li>
  <li>Letting <code>can_dispense</code> mutate anything. Asking twice then gives two answers.</li>
  <li>Dropping the memo. A fast search then hangs on a drawer full of small notes.</li>
  <li>Leaving a zero count in the inventory, so a sold-out denomination still appears.</li>
  <li>Returning the internal tally dict, so a caller can load notes without going through <code>load</code>.</li>
  <li>Validating the amount after the search, so a negative amount searches first for nothing.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Fewest notes instead of largest first.</strong> The most likely follow-up, and a different algorithm: bounded coin change over a table of amounts, not a search over denominations. Worth naming even with no time to write it.</li>
  <li><strong>Keep the drawer balanced.</strong> A real machine hoards its small notes for the next customer. One right answer becomes a scoring function over several.</li>
  <li><strong>Accounts and limits.</strong> Once a card and a daily limit arrive, the machine stops being one object. The cash drawer becomes a collaborator.</li>
  <li><strong>Two withdrawals at once.</strong> Plan and deduction stop being safe together. The gap between deciding and applying becomes a lock or a compare-and-swap.</li>
  <li><strong>A jammed cassette.</strong> Notes held but not dispensable split one tally into two. A <code>Cassette</code> class earns its place there.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./atm-cash-dispenser.tests.json').then((module) => module.default as TestCase[]),
}
