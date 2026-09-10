import type { Problem, TestCase } from '../types'
import referencePython from './atm-cash-dispenser.reference.py?raw'
import runnerPython from './atm-cash-dispenser.runner.py?raw'
import starterPython from './atm-cash-dispenser.starter.py?raw'

const description = `
<p>Design a cash machine that holds notes in a fixed set of denominations. It pays exact amounts only, and it reaches for the largest note it can.</p>

<p>Implement the <code>ATM</code> class:</p>
<pre><code>ATM(denominations: list[int])
def load(self, denomination: int, count: int) -> int
def count(self, denomination: int) -> int
def total(self) -> int
def notes(self) -> int
def inventory(self) -> list[str]
def can_dispense(self, amount: int) -> bool
def withdraw(self, amount: int) -> list[str]
def empty(self) -> int</code></pre>
<ul>
  <li><code>ATM(denominations)</code> builds a machine that accepts those denominations and holds no notes yet.</li>
  <li><code>load(denomination, count)</code> adds notes of one denomination and returns how many of it the machine now holds.</li>
  <li><code>count(denomination)</code> returns how many notes of that denomination are held.</li>
  <li><code>total()</code> returns the cash held, as an amount.</li>
  <li><code>notes()</code> returns how many notes are held, across every denomination.</li>
  <li><code>inventory()</code> returns one entry per denomination the machine holds at least one of, largest first.</li>
  <li><code>can_dispense(amount)</code> returns whether a withdrawal of that amount would succeed. It changes nothing.</li>
  <li><code>withdraw(amount)</code> hands out the notes for that amount and returns them, largest first.</li>
  <li><code>empty()</code> removes every note and returns the amount removed.</li>
</ul>

<h3>Dispensing</h3>
<ul>
  <li>A withdrawal is exact. The machine either finds a combination of notes it holds that sums to the amount, or it pays nothing.</li>
  <li>Among the combinations that work, the machine takes as many of the largest denomination as it can. Where that ties, as many of the next largest, and so on down.</li>
  <li>Taking the largest note is not always part of an answer. A machine holding one 4 and two 3s can pay 6, and only the two 3s do it.</li>
  <li>This rule is not the same as paying in the fewest notes. Holding one 6, two 5s and ten 1s, paying 10 takes the 6 and four 1s.</li>
  <li>A refused withdrawal leaves the machine exactly as it was.</li>
</ul>

<h3>Validation</h3>
<ul>
  <li>No denominations at all: <code>ValueError('there must be at least one denomination')</code>.</li>
  <li>A denomination of zero or less: <code>ValueError('denominations must be positive')</code>.</li>
  <li>The same denomination twice: <code>ValueError('denominations must not repeat')</code>.</li>
  <li>A denomination that is not a whole number: <code>ValueError('denominations must be whole numbers')</code>.</li>
  <li>A denomination the machine does not accept, on <code>load</code> or <code>count</code>: <code>ValueError('unknown denomination')</code>.</li>
  <li>A count of zero or less on <code>load</code>: <code>ValueError('count must be positive')</code>.</li>
  <li>An amount of zero or less, on <code>withdraw</code> or <code>can_dispense</code>: <code>ValueError('amount must be positive')</code>.</li>
  <li>A count or an amount that is not a whole number: <code>ValueError('count must be a whole number')</code> and <code>ValueError('amount must be a whole number')</code>.</li>
  <li>An amount no combination of held notes reaches: <code>ValueError('cannot dispense that amount')</code>.</li>
</ul>

<h3>Output format</h3>
<pre><code>inventory and withdraw entry -> f'{denomination} x{count}'</code></pre>
<ul>
  <li>Three fifties is <code>'50 x3'</code>. Both lists run largest denomination first, and neither ever carries a count of zero.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li>Denominations are positive whole numbers, each given once, and fixed for the life of the machine.</li>
  <li>Amounts and note counts are positive whole numbers. There is no fractional note and no float anywhere in this problem.</li>
  <li>The machine holds no accounts, no cards and no limits. Notes are the only scarce thing in it.</li>
  <li>An empty machine returns <code>[]</code> from <code>inventory()</code> and <code>0</code> from <code>total()</code>, <code>notes()</code> and <code>empty()</code>.</li>
</ul>
`

export const atmCashDispenser: Problem = {
  slug: 'atm-cash-dispenser',
  title: 'ATM Cash Dispenser',
  difficulty: 'Medium',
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
    'A machine holding one 4 and two 3s has to pay 6 with the two 3s. Taking the 4 is the natural first move and it is a dead end, so the search has to be able to hand it back.',
    'Remember the dead ends. A remainder the denominations from here down could not finish will not finish the next time it comes up either, and without that memory the search walks the same tail over and over.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Does the machine have to pay exactly?</strong> Ask. Exact payment is what makes this more than a subtraction, and it is the assumption everything else rests on.</li>
  <li><strong>Which combination when several work?</strong> Pin it down before writing anything. Largest notes first and fewest notes are two different rules that disagree on real inputs, and a suite written against one fails the other.</li>
  <li><strong>Is a refused withdrawal an error or a zero?</strong> An error here. A caller who asked for 130 and silently got nothing has no way to tell that apart from a machine that is working.</li>
  <li><strong>Can the machine dispense partially?</strong> No, and saying so is what forces the plan to exist before any note moves.</li>
  <li><strong>Are denominations fixed?</strong> Fixing them at construction is worth stating, because a machine that grows a new denomination mid life invalidates nothing here but changes what <code>load</code> has to accept.</li>
</ul>

<h3>What kind of problem is this</h3>
<ul>
  <li>A small object wrapped around a search. The modelling is a dict of tallies and eight methods that read it. The interesting half is the ninth thing, which is not a method the statement names: the routine that decides whether an amount can be paid at all.</li>
  <li>Most people write the greedy loop first, and the greedy loop is wrong. Noticing that on your own, before the interviewer offers the counterexample, is most of what this problem is asking.</li>
  <li>It is also a clean example of separating a decision from its effect. <code>can_dispense</code> and <code>withdraw</code> want exactly the same answer, and only one of them is allowed to change anything.</li>
</ul>

<h3>Plan, then apply</h3>
<pre><code>plan = self._plan(amount)
if plan is None:
    raise ValueError('cannot dispense that amount')
for denomination, count in plan.items():
    self._held[denomination] -= count</code></pre>
<ul>
  <li>Nothing is deducted until the whole combination is known to exist. That single ordering is what makes a refused withdrawal a true no op, and it is why <code>can_dispense</code> costs one line.</li>
  <li>The alternative, deducting as you search and putting notes back when you back off, is correct too and much easier to get wrong. Every early return has to restore, and one that forgets leaves the drawer short.</li>
  <li><code>_plan</code> returning <code>None</code> rather than raising keeps the decision reusable. A query that raises cannot be asked speculatively.</li>
</ul>

<h3>Why greedy needs to back off</h3>
<pre><code>most = min(self._held[denomination], left // denomination)
for count in range(most, -1, -1):
    ...</code></pre>
<ul>
  <li>Starting at <code>most</code> and counting down is what makes the answer the large note heavy one. The first combination the search completes is the one the rule asks for, so it can return immediately.</li>
  <li>Denominations of 4 and 3 paying 6 is the smallest counterexample worth carrying into an interview. Greedy takes the 4, cannot make 2, and has nowhere to go. Real note sets rarely do this, which is exactly why a greedy solution passes a casual test and fails in production.</li>
  <li>Note sets where greedy always works are called canonical. Most currencies are, which is why the bug survives. The machine here does not get to assume it.</li>
</ul>

<h3>What the memo is for</h3>
<ul>
  <li>Without it the search is exponential. The same remainder gets reached by many different prefixes, and each one re-walks the entire tail of denominations below it.</li>
  <li>Recording a failed <code>(index, left)</code> pair collapses that to one visit per pair, so the work is bounded by the number of pairs rather than by the number of paths.</li>
  <li>Only failures need remembering. A success returns straight out through every frame, so it is never asked twice.</li>
</ul>

<h3>Complexity</h3>
<ul>
  <li><code>load</code> and <code>count</code>: O(1), one dict lookup.</li>
  <li><code>total</code>, <code>notes</code>, <code>inventory</code> and <code>empty</code>: O(d) in the number of denominations, since each reads every tally.</li>
  <li><code>can_dispense</code> and <code>withdraw</code>: bounded by the number of distinct <code>(denomination index, remainder)</code> pairs, which is O(d times amount), with each pair trying up to as many notes of that denomination as are held.</li>
  <li>Memory is O(d) for the tallies, plus the dead end set for the length of one search.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>A pure greedy loop, which is right on every ordinary note set and wrong on the one the interviewer asks about.</li>
  <li>Deducting notes during the search and forgetting to restore them on one of the paths back out.</li>
  <li>Letting <code>can_dispense</code> mutate anything, so asking the question twice gives two answers.</li>
  <li>Dropping the memo, which turns a fast search into one that hangs on a drawer full of small notes.</li>
  <li>Leaving a zero count in the inventory, so a denomination the machine ran out of still appears.</li>
  <li>Returning the internal tally dict, letting a caller load notes without going through <code>load</code>.</li>
  <li>Validating the amount after searching for a plan, so a negative amount does a pointless search first.</li>
</ul>

<h3>Follow ups the interviewer will reach for</h3>
<ul>
  <li><strong>Fewest notes instead of largest first.</strong> This is the most likely follow up and it is a different algorithm: bounded coin change, solved with a table over amounts rather than a search over denominations. Worth naming even if there is no time to write it.</li>
  <li><strong>Keep the drawer balanced.</strong> A real machine avoids spending its small notes, because the next customer may need them. That turns one right answer into a scoring function over several.</li>
  <li><strong>Accounts and limits.</strong> The moment a card and a daily limit arrive, the machine stops being one object and the cash drawer becomes a collaborator rather than the whole thing.</li>
  <li><strong>Two withdrawals at once.</strong> The plan and the deduction stop being safe together, and the gap between deciding and applying becomes a lock or a compare and swap.</li>
  <li><strong>A jammed cassette.</strong> Notes that are held but not dispensable split one tally into two, which is the point where a <code>Cassette</code> class earns its place.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./atm-cash-dispenser.tests.json').then((module) => module.default as TestCase[]),
}
