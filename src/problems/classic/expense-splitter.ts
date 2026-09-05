import type { Problem, TestCase } from '../types'
import cases from './expense-splitter.tests.json'
import referencePython from './expense-splitter.reference.py?raw'
import runnerPython from './expense-splitter.runner.py?raw'
import starterPython from './expense-splitter.starter.py?raw'

const description = `
<p>A group shares expenses and wants to know who owes whom. This is the Splitwise design question, and it is really two problems bolted together: a set of interchangeable split rules, and a ledger that never lets a rounding cent go missing.</p>
<p>All money is an integer number of cents. Nothing here uses floats.</p>

<h3>Split rules</h3>
<p>Every rule answers one question: <code>shares(amount, participants)</code> returns one integer per participant, in the same order, and they must add up to the amount exactly.</p>
<ul>
  <li><code>EqualSplit()</code> divides evenly. When it does not divide, the leftover cents go one each to the participants at the front of the list.</li>
  <li><code>ExactSplit(values)</code> hands back the values it was given. A count that does not match the participants raises <code>ValueError('wrong number of values')</code>.</li>
  <li><code>PercentSplit(percentages)</code> takes whole percents. If they do not add up to 100 the constructor raises <code>ValueError('percentages must add up to 100')</code>. Each share is <code>amount * pct // 100</code>, and the rounding leftover is handed out from the front, the same way as an equal split.</li>
</ul>

<h3>ExpenseSharing</h3>
<ul>
  <li><code>add_user(user_id)</code> registers someone. A repeat raises <code>ValueError('duplicate user: alice')</code>.</li>
  <li><code>add_expense(paid_by, amount, participants, strategy)</code> asks the strategy for the shares and moves the ledger. The payer does not owe their own share. The payer does not have to be one of the participants.</li>
  <li><code>settle(payer, payee, amount)</code> records a real payment. It may clear a debt exactly, leave part of it, or overshoot and turn it around.</li>
  <li><code>balances(user_id)</code> returns <code>bob=1000 carol=-250</code>, sorted by the other user id, skipping anyone at zero, and <code>-</code> when nothing is outstanding. A positive number means that person owes the user.</li>
  <li><code>net(user_id)</code> is the sum of those numbers.</li>
  <li><code>simplify()</code> returns the transfers that clear every debt in the fewest payments, each shaped <code>carol pays alice 1000</code>.</li>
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
<p>Two things are being tested. Whether the split rule is a separate object, and whether you thought about the cent that does not divide.</p>
<h3>The rounding cent</h3>
<p>Three people splitting 10.00 owe 3.34, 3.33 and 3.33. Any approach that rounds each share independently loses or invents money, and a ledger that does not balance is worse than no ledger. Compute the floor for everybody, then hand the remainder out one cent at a time in a fixed order. It is deterministic, it always adds up, and it is what real systems do.</p>
<h3>Net on write</h3>
<p>Storing every expense and recomputing balances on demand works and is what most first attempts do. Keeping one netted number per pair is better here: <code>balances</code> becomes a read, a debt that reverses direction cannot show up twice, and settling is the same operation as spending with the sign flipped.</p>
<h3>Simplify is about net positions</h3>
<p>If alice is owed 1000 by bob, and bob is owed 1000 by carol, no payment between alice and bob should happen at all. Once you work from the net vector, greedily matching the largest creditor against the largest debtor clears one person per transfer, which is the fewest possible.</p>
<h3>Common traps</h3>
<ul>
  <li>Charging the payer their own share, so their balance is short by one part.</li>
  <li>Using floats for money, which makes a group of three fail to balance.</li>
  <li>Applying part of an expense before discovering the shares do not add up.</li>
  <li>Letting a zero balance stay in the output, which turns a settled group into noise.</li>
  <li>Simplifying pairwise, which produces correct but unnecessary transfers.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  tests: cases as TestCase[],
}
