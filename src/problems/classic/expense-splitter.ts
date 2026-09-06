import type { Problem, TestCase } from '../types'
import cases from './expense-splitter.tests.json'
import referencePython from './expense-splitter.reference.py?raw'
import runnerPython from './expense-splitter.runner.py?raw'
import starterPython from './expense-splitter.starter.py?raw'

const description = `
<p>A group shares expenses and wants to know who owes whom. This is the Splitwise design question, and it is really two problems bolted together: a set of interchangeable split rules, and a ledger that never lets a rounding cent go missing.</p>
<p>All money is an <code>int</code> number of cents. Nothing here uses floats, so <code>1000</code> means ten dollars and there is never a fractional cent to round.</p>

<h3>Interface to implement</h3>
<table>
  <tr><th>Signature</th><th>Returns</th></tr>
  <tr><td><code>shares(amount: int, participants: list[str]) -> list[int]</code></td><td>a <code>list</code> of <code>int</code> cents, one per participant, same order as <code>participants</code>, summing to <code>amount</code> exactly.</td></tr>
  <tr><td><code>ExactSplit(values: list[int])</code></td><td>nothing. <code>values</code> is cents, one per participant.</td></tr>
  <tr><td><code>PercentSplit(percentages: list[int])</code></td><td>nothing. <code>percentages</code> is whole percents as <code>int</code>, so <code>[50, 30, 20]</code>, never <code>[0.5, 0.3, 0.2]</code>.</td></tr>
  <tr><td><code>add_user(user_id: str) -> None</code></td><td>nothing. User ids are strings such as <code>'alice'</code>.</td></tr>
  <tr><td><code>add_expense(paid_by: str, amount: int, participants: list[str], strategy) -> None</code></td><td>nothing. <code>strategy</code> is any object with a <code>shares</code> method.</td></tr>
  <tr><td><code>settle(payer: str, payee: str, amount: int) -> None</code></td><td>nothing.</td></tr>
  <tr><td><code>balances(user_id: str) -> str</code></td><td>one <code>str</code>, not a dict and not a list. Shaped <code>'bob=1000 carol=-250'</code>, or <code>'-'</code> when settled up.</td></tr>
  <tr><td><code>net(user_id: str) -> int</code></td><td>a single <code>int</code> in cents, which may be negative.</td></tr>
  <tr><td><code>simplify() -> list[str]</code></td><td>a <code>list</code> of strings shaped <code>'carol pays alice 1000'</code>. Empty list when already settled.</td></tr>
</table>

<h3>Split rules</h3>
<p>Every rule answers one question: <code>shares(amount, participants)</code> returns one integer per participant, in the same order, and they must add up to the amount exactly.</p>
<ul>
  <li><code>EqualSplit()</code> divides evenly. When it does not divide, the leftover cents go one each to the participants at the front of the list.</li>
  <li><code>ExactSplit(values)</code> hands back the values it was given. A count that does not match the participants raises <code>ValueError('wrong number of values')</code>.</li>
  <li><code>PercentSplit(percentages)</code> takes whole percents. If they do not add up to 100 the constructor raises <code>ValueError('percentages must add up to 100')</code>. Each share is <code>amount * pct // 100</code>, and the rounding leftover is handed out from the front, the same way as an equal split.</li>
</ul>

<h3>ExpenseSharing</h3>
<ul>
  <li><code>add_user(user_id)</code> registers someone and returns nothing. A repeat raises <code>ValueError('duplicate user: alice')</code>.</li>
  <li><code>add_expense(paid_by, amount, participants, strategy)</code> asks the strategy for the shares, moves the ledger and returns nothing. The payer does not owe their own share, and the payer does not have to be one of the participants.</li>
  <li><code>settle(payer, payee, amount)</code> records a real payment and returns nothing. It may clear a debt exactly, leave part of it, or overshoot and turn it around. An unknown user raises <code>ValueError('unknown user: dave')</code> and an amount of zero or less raises <code>ValueError('amount must be positive')</code>.</li>
  <li><code>balances(user_id)</code> returns one string, the pairs joined by a space, as in <code>'bob=1000 carol=-250'</code>. Pairs are sorted by the other user id, anyone at zero is left out, and a user who owes nothing and is owed nothing returns the literal string <code>'-'</code>. A positive number means that person owes the user, a negative one means the user owes them.</li>
  <li><code>net(user_id)</code> returns one integer, the sum of those numbers. Positive means the group owes the user.</li>
  <li><code>simplify()</code> returns a list of strings, the transfers that clear every debt in the fewest payments, each shaped <code>'carol pays alice 1000'</code>. A group that is already settled returns an empty list. It reports the transfers without performing them, so the ledger is unchanged.</li>
</ul>

<h3>What add_expense must reject</h3>
<ul>
  <li>An unknown payer or participant: <code>ValueError('unknown user: dave')</code>.</li>
  <li>An amount of zero or less: <code>ValueError('amount must be positive')</code>.</li>
  <li>No participants at all: <code>ValueError('no participants')</code>.</li>
  <li>Shares that do not add up to the amount: <code>ValueError('shares do not add up')</code>. That check belongs to the ledger, not to any one rule, and it is what makes an unknown rule safe to accept.</li>
</ul>
<p>A rejected expense leaves the ledger exactly as it was.</p>

<h3>Simplify</h3>
<p>Work from the net position of each user, not from the pairwise debts. Repeatedly take the largest creditor and the largest debtor, move the smaller of the two amounts between them, and record it. Break a tie on either side by the lower user id, so the output is deterministic.</p>

<h3>The deciding requirement</h3>
<p>The judge supplies its own split rule. It inherits from nothing you wrote and has only <code>shares</code>. If <code>add_expense</code> branches on the kind of rule it was handed, that case fails.</p>
`

export const expenseSplitter: Problem = {
  slug: 'expense-splitter',
  title: 'Shared Expense Ledger',
  difficulty: 'Medium',
  category: 'classic',
  topics: ['Ledger', 'Strategy', 'Integer money'],
  oopFocus: [
    'Keep the split rule out of the object that stores balances',
    'Validate at the boundary so any rule can be plugged in',
    'Store one netted number per pair instead of a list of events',
  ],
  summary:
    'Split expenses three ways, keep a netted ledger in whole cents, and reduce the whole group to the fewest payments.',
  description,
  hints: [
    'Write the leftover cent handout once and let both the equal and the percent rule use it.',
    'Keep the ledger as a debt from one person to another and net it on every write. Then balances is a lookup, not a scan of history.',
    'The payer never owes their own share. Skipping that is the most common cause of a balance that is off by exactly one share.',
    'Check the shares add up inside add_expense. That single line is what lets a rule you have never seen be accepted safely.',
    'Simplify works on net positions. Trying to cancel pairwise debts directly gives more transfers than the minimum.',
  ],
  levels: [],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>What unit is money in?</strong> Integer cents. Say this first, because floats make a three way split fail to balance.</li>
  <li><strong>Who gets the rounding cent?</strong> The participants at the front of the list, one each. Any rule works as long as it is deterministic and the total is exact.</li>
  <li><strong>Does the payer owe their own share?</strong> No. They already paid it.</li>
  <li><strong>Must the payer be a participant?</strong> No. Paying for other people is a normal case.</li>
  <li><strong>Do we store history or net balances?</strong> Net, and it changes what balances costs. Ask, because an auditable system wants both.</li>
  <li><strong>Can a settlement overshoot?</strong> Yes, and the debt reverses direction. That has to be one code path, not two.</li>
</ul>

<h3>What kind of problem is this</h3>
<ul>
  <li>Two problems bolted together. A set of interchangeable split rules, which is <strong>Strategy</strong>, and a ledger that must never lose a cent.</li>
  <li>The strategy half is what makes an unknown rule safe to accept. The ledger half is where the correctness lives.</li>
  <li>Simplify is a small optimisation problem on top: given a net position per person, clear everybody in the fewest transfers.</li>
</ul>

<h3>Entities and who owns what</h3>
<table>
  <tr><th>Class</th><th>Owns</th><th>Answers</th></tr>
  <tr><td>SplitStrategy (contract)</td><td>nothing</td><td>shares(amount, participants)</td></tr>
  <tr><td>EqualSplit</td><td>nothing</td><td>even division plus the leftover rule</td></tr>
  <tr><td>ExactSplit</td><td>the given amounts</td><td>hand them back, check the count</td></tr>
  <tr><td>PercentSplit</td><td>whole percents</td><td>scale, then hand out the rounding leftover</td></tr>
  <tr><td>ExpenseSharing</td><td>the users and one netted debt per pair</td><td>who owes whom, and how few payments clear it</td></tr>
</table>
<p>The ledger never computes a share and no strategy ever sees a balance. That separation is what the interviewer is looking for.</p>

<h3>The thinking process, in order</h3>
<ol>
  <li>Fix the unit and say it out loud. Everything downstream depends on it.</li>
  <li>Write the leftover cent rule once, as a helper, and let both the equal and the percent rule use it.</li>
  <li>Decide the ledger representation. One netted number per ordered pair makes balances a read and makes a reversal impossible to double count.</li>
  <li>Put the sum check in add_expense, not in a strategy. That one line is what makes an unfamiliar rule safe.</li>
  <li>Make settle the same operation as spending with the sign flipped, so overshoot needs no special case.</li>
  <li>Do simplify from net positions, never from pairwise debts.</li>
</ol>

<h3>The rounding cent</h3>
<ul>
  <li>Three people splitting 10.00 owe 3.34, 3.33 and 3.33.</li>
  <li>Rounding each share independently either loses or invents money, and a ledger that does not balance is worse than no ledger.</li>
  <li>Compute the floor for everybody, then hand the remainder out one cent at a time in a fixed order. It is deterministic, it always adds up, and it is what real systems do.</li>
</ul>

<h3>The code that carries the idea</h3>
<pre><code>def spread(amount, raw):
    leftover = amount - sum(raw)                       # always 0 &lt;= leftover &lt; len(raw)
    return [v + (1 if i &lt; leftover else 0) for i, v in enumerate(raw)]

def _transfer(self, debtor, creditor, amount):
    net = self._owes[debtor].get(creditor, 0) - self._owes[creditor].get(debtor, 0)
    net += amount
    self._owes[debtor].pop(creditor, None)
    self._owes[creditor].pop(debtor, None)
    if net &gt; 0:   self._owes[debtor][creditor] = net
    elif net &lt; 0: self._owes[creditor][debtor] = -net</code></pre>
<ul>
  <li><code>_transfer</code> takes a signed amount, so settling is spending with a minus and a reversal falls out of the same six lines.</li>
  <li>Clearing both directions before writing keeps exactly one non zero entry per pair, which is why a settled pair disappears rather than showing two cancelling numbers.</li>
  <li>Simplify greedily matches the largest creditor against the largest debtor. Each transfer zeroes at least one person, which is why it reaches the minimum count.</li>
</ul>

<h3>Complexity</h3>
<ul>
  <li><code>add_expense</code>: O(p) in the participants.</li>
  <li><code>balances</code> and <code>net</code>: O(u) in the users, because it walks the other side once. Storing history instead would make this O(e) in the expense count.</li>
  <li><code>simplify</code>: O(u^2) as written, since each round rescans for the extremes. Two heaps make it O(u log u).</li>
  <li>Memory: O(u^2) worst case for the pair map, though in practice most pairs are empty.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Charging the payer their own share, so their balance is short by exactly one part.</li>
  <li>Using floats for money, which makes a group of three fail to balance.</li>
  <li>Applying part of an expense before discovering the shares do not add up.</li>
  <li>Leaving a zero balance in the output, which turns a settled group into noise.</li>
  <li>Simplifying pairwise, which produces correct but unnecessary transfers. If alice is owed 1000 by bob and bob is owed 1000 by carol, no payment between alice and bob should happen at all.</li>
</ul>

<h3>Follow ups the interviewer will reach for</h3>
<ul>
  <li><strong>Audit.</strong> Net balances cannot answer why. Keeping an append only expense log alongside the net map gives you both, at the cost of two things to keep in step.</li>
  <li><strong>Multiple currencies.</strong> Now a balance is a vector and simplify needs a rate at a point in time.</li>
  <li><strong>Groups.</strong> Scoping the ledger per group changes the pair map into a per group map and makes cross group settlement a real question.</li>
  <li><strong>Is greedy really minimal.</strong> The exact minimum number of transfers is NP hard in general. Greedy is optimal for the common case and worth knowing the limit of.</li>
  <li><strong>Concurrency.</strong> Two expenses landing at once on the same pair is a read modify write, so the pair entry needs a lock or an atomic increment.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  tests: cases as TestCase[],
}
