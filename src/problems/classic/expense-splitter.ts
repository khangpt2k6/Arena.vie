import type { Problem, TestCase } from '../types'
import referencePython from './expense-splitter.reference.py?raw'
import runnerPython from './expense-splitter.runner.py?raw'
import starterPython from './expense-splitter.starter.py?raw'

const description = `
<p>Design an expense sharing ledger for a group that needs to know who owes whom. It has two parts: a set of interchangeable split rules, and a ledger that never loses a cent to rounding.</p>

<h3>The split rules</h3>
<pre><code>def shares(self, amount: int, participants: list[str]) -> list[int]</code></pre>
<p><code>shares</code> returns one cent amount per participant, in the same order, summing to <code>amount</code> exactly.</p>
<ul>
  <li><code>EqualSplit()</code> divides evenly. Leftover cents go one each to the participants at the front of the list.</li>
  <li><code>ExactSplit(values)</code> hands back the cents it was given. A count that does not match the participants raises <code>ValueError('wrong number of values')</code>.</li>
  <li><code>PercentSplit(percentages)</code> takes whole percents, so <code>[50, 30, 20]</code> and never <code>[0.5, 0.3, 0.2]</code>. Each share is <code>amount * pct // 100</code>, and the leftover is handed out from the front. Percentages that do not add up to 100 raise <code>ValueError('percentages must add up to 100')</code>.</li>
</ul>

<h3>The ledger</h3>
<pre><code>ExpenseSharing()
def add_user(self, user_id: str) -> None
def add_expense(self, paid_by: str, amount: int, participants: list[str], strategy) -> None
def settle(self, payer: str, payee: str, amount: int) -> None
def balances(self, user_id: str) -> str
def net(self, user_id: str) -> int
def simplify(self) -> list[str]</code></pre>
<ul>
  <li><code>add_user(user_id)</code> registers someone. A repeat raises <code>ValueError('duplicate user: alice')</code>.</li>
  <li><code>add_expense(paid_by, amount, participants, strategy)</code> asks the strategy for the shares and moves the ledger by them. The payer does not owe their own share, and does not have to be one of the participants.</li>
  <li><code>settle(payer, payee, amount)</code> records a real payment. It may clear a debt exactly, leave part of it standing, or overshoot and reverse it.</li>
  <li><code>balances(user_id)</code> returns pairs joined by a space, sorted by the other user id, such as <code>'bob=1000 carol=-250'</code>. Anyone at zero is left out. A user who is settled up returns <code>'-'</code>. A positive number means that person owes the user, a negative one means the user owes them.</li>
  <li><code>net(user_id)</code> returns the sum of those numbers in cents. A positive result means the group owes the user.</li>
  <li><code>simplify()</code> returns the transfers that clear every debt in the fewest payments, each shaped <code>'carol pays alice 1000'</code>. It reports them without performing them, so the ledger is unchanged. A group that is already settled returns <code>[]</code>.</li>
</ul>

<h3>How simplify works</h3>
<p>Work from the net position of each user, not from the pairwise debts. Repeatedly take the largest creditor and the largest debtor, move the smaller of the two amounts between them, and record it. Break a tie on either side by the lower user id, so the output is deterministic.</p>

<h3>Extensibility requirement</h3>
<p>The judge supplies its own split rule. It inherits from nothing in the starter and has only a <code>shares</code> method. An <code>add_expense</code> that branches on the kind of rule it was handed fails that case.</p>

<h3>Validation</h3>
<ul>
  <li>An unknown user anywhere: <code>ValueError('unknown user: dave')</code>.</li>
  <li>An amount of zero or less: <code>ValueError('amount must be positive')</code>.</li>
  <li>No participants at all: <code>ValueError('no participants')</code>.</li>
  <li>Shares that do not add up to the amount: <code>ValueError('shares do not add up')</code>. The ledger performs this check, not the rule that produced the shares.</li>
</ul>
<p>A rejected expense leaves the ledger exactly as it was.</p>

<h3>Output format</h3>
<pre><code>balances pair  -> f'{other_id}={cents}'
balances       -> pairs joined by ' '
               -> '-' when settled up
simplify entry -> f'{payer} pays {payee} {cents}'</code></pre>

<h3>Constraints</h3>
<ul>
  <li>All money is an <code>int</code> number of cents, so <code>1000</code> means ten dollars and there is never a fractional cent.</li>
  <li>User ids are strings such as <code>'alice'</code>.</li>
</ul>
`

export const expenseSplitter: Problem = {
  slug: 'expense-splitter',
  title: 'Shared Expense Ledger',
  difficulty: 'Hard',
  category: 'classic',
  group: 'pluggable',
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

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Audit.</strong> Net balances cannot answer why. Keeping an append only expense log alongside the net map gives you both, at the cost of two things to keep in step.</li>
  <li><strong>Multiple currencies.</strong> Now a balance is a vector and simplify needs a rate at a point in time.</li>
  <li><strong>Groups.</strong> Scoping the ledger per group changes the pair map into a per group map and makes cross group settlement a real question.</li>
  <li><strong>Is greedy really minimal.</strong> The exact minimum number of transfers is NP hard in general. Greedy is optimal for the common case and worth knowing the limit of.</li>
  <li><strong>Concurrency.</strong> Two expenses landing at once on the same pair is a read modify write, so the pair entry needs a lock or an atomic increment.</li>
</ul>
`,
  classMap: {
    nodes: [
      {
        name: 'ExpenseSharing',
        owns: [
          'the users',
          'who owes whom, pair by pair'
        ],
        answers: [
          'what is my net',
          'what is the shortest set of transfers'
        ]
      },
      {
        name: 'SplitStrategy',
        owns: [
          'nothing, it is one method'
        ],
        answers: [
          'how does this amount divide over these people'
        ]
      },
      {
        name: 'EqualSplit',
        owns: [
          'nothing'
        ],
        answers: [
          'everyone the same, remainder to the front'
        ]
      },
      {
        name: 'ExactSplit',
        owns: [
          'the exact amounts it was handed'
        ],
        answers: [
          'these people owe exactly this'
        ]
      },
      {
        name: 'PercentSplit',
        owns: [
          'the percentages it was handed'
        ],
        answers: [
          'these shares of the total'
        ]
      }
    ],
    edges: [
      {
        from: 'ExpenseSharing',
        to: 'SplitStrategy',
        label: 'asks 1'
      },
      {
        from: 'SplitStrategy',
        to: 'EqualSplit',
        label: 'implemented by'
      },
      {
        from: 'SplitStrategy',
        to: 'ExactSplit',
        label: 'implemented by'
      },
      {
        from: 'SplitStrategy',
        to: 'PercentSplit',
        label: 'implemented by'
      }
    ],
    flows: {
      add_expense: [
        'ExpenseSharing',
        'SplitStrategy',
        'PercentSplit'
      ],
      net: [
        'ExpenseSharing'
      ],
      simplify: [
        'ExpenseSharing'
      ]
    }
  },
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./expense-splitter.tests.json').then((module) => module.default as TestCase[]),
}
