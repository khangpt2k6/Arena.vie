import type { Problem, TestCase } from '../types'
import referencePython from './atm-cash-dispenser.reference.py?raw'
import runnerPython from './atm-cash-dispenser.runner.py?raw'
import starterPython from './atm-cash-dispenser.starter.py?raw'

const description = `
<h3>The idea</h3>
<p>A cash machine holds paper notes, for example 50s, 20s and 10s. A bank
worker loads notes into it. A customer asks for an amount, and the machine
pays it out in notes. It only pays the exact amount, never a bit more or a bit
less.</p>

<p>This problem has two parts, like the real interview. Part 1 is the basic
machine. Part 2 is the follow-up the interviewer asks next, and it opens once
Part 1 passes.</p>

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

<h3>Words used here</h3>
<ul>
  <li>A <strong>denomination</strong> is the value printed on a note, like 50.</li>
  <li>An <strong>entry</strong> describes some notes of one value as
  <code>'&lt;denomination&gt; x&lt;count&gt;'</code>. Three notes of 50 is
  <code>'50 x3'</code>.</li>
  <li><code>inventory()</code> and <code>withdraw()</code> return lists of
  entries, largest value first, and never an entry with a count of 0.</li>
</ul>

<h3>Rules for every part</h3>
<ul>
  <li>Denominations are positive integers.</li>
  <li>Every <code>count</code> and every <code>amount</code> is a positive integer.</li>
  <li>The tests check the return value of every call and the exact message of every <code>ValueError</code>.</li>
</ul>
`

export const atmCashDispenser: Problem = {
  slug: 'atm-cash-dispenser',
  title: 'ATM Cash Dispenser',
  difficulty: 'Medium',
  budgetMinutes: 35,
  category: 'classic',
  group: 'modelling',
  topics: ['Modelling', 'Greedy', 'Backtracking', 'Integer money'],
  oopFocus: [
    'Keep the one scarce resource behind the object that owns it',
    'Decide the whole operation before letting it touch any state',
    'Let a query answer a question without having a side effect',
  ],
  summary:
    'Pay out exact amounts with the biggest notes first, then fix the machine for the amounts where the biggest note leads to a dead end.',
  description,
  levels: [
    {
      level: 1,
      minutes: 20,
      title: 'Load and pay out',
      goal: 'Every method, largest notes first',
      description: 'Load notes, report what is held, and pay with the biggest notes first.',
      statement: `
<h3>Part 1: load and pay out</h3>
<p>Build the machine. It pays with the biggest notes it can, in one pass.</p>

<h3>ATM(denominations)</h3>
<p>Start a machine that accepts these note values and holds no notes yet.</p>
<ul>
  <li>The values can come in any order.</li>
  <li>If a value appears twice, raise <code>ValueError('denominations must not repeat')</code>.</li>
</ul>

<h3>load(denomination, count)</h3>
<p>Add <code>count</code> notes of one value. Return how many notes of that
value the machine holds now.</p>
<ul>
  <li>Loading the same value again adds to what is already there.</li>
  <li>A value the machine does not accept raises <code>ValueError('unknown denomination')</code>.</li>
</ul>

<h3>count(denomination)</h3>
<p>Return how many notes of that value the machine holds.</p>
<ul>
  <li>A value that was never loaded has a count of 0.</li>
  <li>A value the machine does not accept raises the same error as <code>load</code>.</li>
</ul>

<h3>total(), notes(), inventory()</h3>
<ul>
  <li><code>total()</code> returns the money held: each value times its count, added up.</li>
  <li><code>notes()</code> returns how many notes are held, of every value.</li>
  <li><code>inventory()</code> returns one entry per value with at least one
  note held, largest first. An empty machine returns <code>[]</code>.</li>
</ul>

<h3>withdraw(amount)</h3>
<p>Pay out exactly <code>amount</code>. Take those notes out of the machine and
return them as entries, largest value first. Pick the notes like this:</p>
<ul>
  <li>Start with the largest value. Take as many of those notes as you can
  without going over what is still owed, and without taking more than the
  machine holds.</li>
  <li>Move to the next value down with whatever is still owed. Repeat.</li>
  <li>If anything is still owed after the smallest value, refuse: raise
  <code>ValueError('cannot dispense that amount')</code>.</li>
  <li>A refused withdrawal takes nothing out. Every count stays the same.</li>
</ul>
<p>This is not always the fewest notes. Holding one 6, two 5s and ten 1s,
paying 10 gives the 6 and four 1s.</p>

<h3>can_dispense(amount)</h3>
<p>Return <code>True</code> if <code>withdraw(amount)</code> would work right
now, otherwise <code>False</code>. It never raises and never changes what the
machine holds.</p>

<h3>empty()</h3>
<p>Take every note out. Return the money removed, or <code>0</code> if the
machine was already empty. The machine still accepts the same values and can
be loaded again.</p>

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
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'When the big note gets in the way',
      goal: 'Pay whenever some mix of notes works',
      description: 'The follow-up: the same methods, with a smarter rule for picking notes.',
      statement: `
<h3>Part 2: when the big note gets in the way</h3>
<p>The interviewer's follow-up: "A customer asks for 60. The machine holds one
50 and three 20s. Your machine takes the 50, gets stuck on the last 10, and
refuses. Three 20s would have worked. Make the machine pay whenever some mix of
its notes adds up."</p>
<p>The methods stay the same. The rule for picking notes changes.</p>

<h3>What changes</h3>
<ul>
  <li><code>withdraw(amount)</code> pays if any mix of the held notes adds up
  to exactly <code>amount</code>. It refuses, with the same error, only when
  no mix works.</li>
  <li>When several mixes work, pick the one with the most notes of the largest
  value. If that is a tie, the most of the next value, and so on down.</li>
  <li>So the machine still likes big notes. It only gives up as few of them as
  it has to. Holding three 50s and ten 20s, paying 200 gives two 50s and five
  20s, not ten 20s.</li>
  <li><code>can_dispense(amount)</code> follows the new rule too.</li>
  <li>Whenever the Part 1 rule could pay, it already picked this same mix. Only
  the amounts it used to refuse can change.</li>
</ul>

<h3>Why this is harder</h3>
<p>Your Part 1 loop makes one choice per note value and never looks back. Now
that first choice can be wrong: taking the most 50s can leave an amount the
smaller notes cannot make. You have to try a choice, check whether the rest
works out, and if it does not, take one fewer and try again. That is a search
that can back out of a choice (backtracking), not a single pass.</p>

<h3>Example</h3>
<pre><code>atm = ATM([50, 20])
atm.load(50, 1)       # 1
atm.load(20, 3)       # 3
atm.can_dispense(60)  # True
atm.withdraw(60)      # ['20 x3'], the 50 cannot be part of 60 here
atm.inventory()       # ['50 x1']</code></pre>
`,
    },
  ],
  hints: [
    'Keep one count per note value in a dict. total, notes and inventory are all worked out from it.',
    'Part 1: walk the values from largest to smallest. At each one take min(held, owed // value) notes.',
    'Work out the whole list of notes first, and take them out only once it adds up. Then a refused withdrawal changes nothing, and can_dispense can reuse the same planning code.',
    'Part 2: at each value, try the most notes first, then one fewer, then one fewer again, and recurse on what is left. The first full answer you find is the one the rule asks for.',
    'Part 2: remember the (value, amount left) pairs that failed. Many paths reach the same pair, and without that memory the search repeats the same work over and over.',
  ],
  editorial: `
<h3>Part 1: one pass, largest note first</h3>
<p>The only state is one count per note value. Every query reads it:
<code>total</code> adds value times count, <code>notes</code> adds the counts,
<code>inventory</code> lists the non zero ones largest first. Sort the values
once in the constructor, largest first, because every decision is made in that
order.</p>

<pre><code>def _plan(self, amount):
    plan = {}
    for value in self._denominations:       # largest first
        take = min(self._held[value], amount // value)
        if take:
            plan[value] = take
            amount -= take * value
    return plan if amount == 0 else None</code></pre>

<p>The important habit is <strong>plan, then apply</strong>. Work out the whole
list of notes before taking any out:</p>

<pre><code>def withdraw(self, amount):
    plan = self._plan(amount)
    if plan is None:
        raise ValueError('cannot dispense that amount')
    for value, count in plan.items():
        self._held[value] -= count
    return ['%d x%d' % pair for pair in plan.items()]</code></pre>

<ul>
  <li>A refused withdrawal never touched the counts, so there is nothing to undo.</li>
  <li><code>can_dispense</code> is one line: <code>return self._plan(amount) is not None</code>. It shares the logic and cannot change anything.</li>
  <li>The trap is taking notes out inside the loop and then finding a leftover. Now the machine is short and has to put them back.</li>
</ul>

<h3>Part 2: the first choice can be a dead end</h3>
<p>Greedy fails on note sets like 50 and 20. Paying 60 with one 50 and three
20s, it takes the 50 and is left with 10, which no note can make. The fix keeps
the same order but lets a choice be undone: try the most notes of this value,
and if the rest cannot be paid, try one fewer.</p>

<pre><code>def search(index, left):
    if left == 0:
        return True
    if index == len(self._denominations) or (index, left) in dead:
        return False
    value = self._denominations[index]
    most = min(self._held[value], left // value)
    for count in range(most, -1, -1):
        taken.append((value, count))
        if search(index + 1, left - count * value):
            return True
        taken.pop()
    dead.add((index, left))
    return False</code></pre>

<ul>
  <li>Counting down from <code>most</code> means the first full answer found has the most large notes. That is exactly the rule, so the search can stop there.</li>
  <li>When greedy works, the search finds the greedy answer first. That is why Part 1 answers never change.</li>
  <li>The <code>dead</code> set remembers <code>(index, left)</code> pairs that could not be finished. Many choices above reach the same pair, and without the memory the search is exponential. With it, each pair is worked out once.</li>
  <li><code>withdraw</code> and <code>can_dispense</code> do not change at all. Only <code>_plan</code> did, which is what plan, then apply buys you.</li>
</ul>

<p>Cost: <code>load</code> and <code>count</code> are O(1). The queries are
O(d) in the number of values. The Part 2 search visits at most d times amount
pairs, and tries up to the held count of notes at each.</p>

<h3>What else they might ask</h3>
<ul>
  <li><strong>Fewest notes instead.</strong> A different rule and a different algorithm: bounded coin change over a table of amounts.</li>
  <li><strong>Keep the drawer balanced.</strong> A real machine saves its small notes for later customers. One right answer becomes a score over several.</li>
  <li><strong>Two withdrawals at once.</strong> The gap between planning and taking notes needs a lock, or two customers can be promised the same notes.</li>
  <li><strong>A jammed cassette.</strong> Notes that are held but cannot be paid out split one count into two. A <code>Cassette</code> class earns its place there.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./atm-cash-dispenser.tests.json').then((module) => module.default as TestCase[]),
}
