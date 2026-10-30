import type { Problem, TestCase } from '../types'
import referencePython from './expense-splitter.reference.py?raw'
import runnerPython from './expense-splitter.runner.py?raw'
import starterPython from './expense-splitter.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Implement an expense sharing ledger for a group. A <strong>split rule</strong> decides how an expense is divided. The ledger records who owes whom and never loses a cent to rounding.</p>

<p>The tests also pass in their own split rule. It does not inherit from any class in the starter and has exactly one method:</p>

<pre><code>strategy.shares(amount, participants)   # returns list[int]</code></pre>

<p>Implement the following classes:</p>

<pre><code>class SplitStrategy:
    def shares(self, amount, participants) -&gt; list[int]


class EqualSplit(SplitStrategy):
    def shares(self, amount, participants) -&gt; list[int]


class ExactSplit(SplitStrategy):
    def __init__(self, values)
    def shares(self, amount, participants) -&gt; list[int]


class PercentSplit(SplitStrategy):
    def __init__(self, percentages)
    def shares(self, amount, participants) -&gt; list[int]


class ExpenseSharing:
    def __init__(self)
    def add_user(self, user_id) -&gt; None
    def add_expense(self, paid_by, amount, participants, strategy) -&gt; None
    def settle(self, payer, payee, amount) -&gt; None
    def balances(self, user_id) -&gt; str
    def net(self, user_id) -&gt; int
    def simplify(self) -&gt; list[str]</code></pre>

<h3>Money</h3>
<ul>
  <li>All money is an integer number of cents. <code>1000</code> is ten dollars.</li>
  <li><code>shares(amount, participants)</code> returns one share per participant, in the same order as <code>participants</code>.</li>
  <li><strong>Handing out leftover cents from the front</strong> means the first <code>leftover</code> participants each get 1 extra cent.</li>
</ul>

<h3>EqualSplit.shares(amount, participants)</h3>
<p>Return equal shares that sum to <code>amount</code>.</p>
<p>Requirements:</p>
<ul>
  <li>Each share starts as <code>amount // len(participants)</code>.</li>
  <li>The leftover cents are handed out from the front. <code>1001</code> over 3 people is <code>[334, 334, 333]</code>.</li>
</ul>

<h3>ExactSplit(values)</h3>
<p><code>shares(amount, participants)</code> returns <code>values</code> as given.</p>
<p>Requirements:</p>
<ul>
  <li>If <code>len(values)</code> differs from <code>len(participants)</code>, <code>shares</code> raises <code>ValueError('wrong number of values')</code>.</li>
  <li><code>ExactSplit</code> does not check that the values sum to <code>amount</code>. The ledger checks that.</li>
</ul>

<h3>PercentSplit(percentages)</h3>
<p><code>percentages</code> are whole percents, such as <code>[50, 30, 20]</code>.</p>
<p>Requirements:</p>
<ul>
  <li>If the percentages do not sum to 100, the constructor raises <code>ValueError('percentages must add up to 100')</code>.</li>
  <li>If <code>len(percentages)</code> differs from <code>len(participants)</code>, <code>shares</code> raises <code>ValueError('wrong number of values')</code>.</li>
  <li>Each share starts as <code>amount * pct // 100</code>. The leftover cents are handed out from the front.</li>
</ul>

<h3>ExpenseSharing.add_user(user_id)</h3>
<p>Register a user.</p>
<p>Requirements:</p>
<ul>
  <li>If <code>user_id</code> is already registered, raise <code>ValueError('duplicate user: &lt;user_id&gt;')</code>, for example <code>'duplicate user: alice'</code>.</li>
</ul>

<h3>ExpenseSharing.add_expense(paid_by, amount, participants, strategy)</h3>
<p>Record that <code>paid_by</code> paid <code>amount</code> for <code>participants</code>, split by <code>strategy</code>.</p>
<p>Requirements, checked in this order:</p>
<ul>
  <li>If <code>paid_by</code> is not registered, raise <code>ValueError('unknown user: &lt;id&gt;')</code>, for example <code>'unknown user: dave'</code>.</li>
  <li>If any participant is not registered, raise the same error for the first unknown participant.</li>
  <li>Call <code>strategy.shares(amount, participants)</code>. An error it raises passes through unchanged.</li>
  <li>If the shares do not sum to <code>amount</code>, raise <code>ValueError('shares do not add up')</code>.</li>
  <li>Otherwise each participant now owes <code>paid_by</code> their share.</li>
  <li>The payer does not owe their own share. The payer does not have to be a participant.</li>
  <li>A rejected expense leaves the ledger unchanged.</li>
  <li>The ledger must use only <code>strategy.shares</code>. It works with any object that has that method.</li>
</ul>

<h3>ExpenseSharing.settle(payer, payee, amount)</h3>
<p>Record a payment of <code>amount</code> from <code>payer</code> to <code>payee</code>.</p>
<p>Requirements:</p>
<ul>
  <li>If <code>payer</code> or <code>payee</code> is not registered, raise <code>ValueError('unknown user: &lt;id&gt;')</code>. <code>payer</code> is checked first.</li>
  <li>The payment reduces what <code>payer</code> owes <code>payee</code> by <code>amount</code>.</li>
  <li>If <code>amount</code> is more than that debt, the debt is cleared and <code>payee</code> now owes <code>payer</code> the difference. With no debt at all, <code>payee</code> owes <code>payer</code> the whole amount.</li>
</ul>

<h3>ExpenseSharing.balances(user_id)</h3>
<p>Return what each other user owes <code>user_id</code>, as <code>'&lt;other&gt;=&lt;cents&gt;'</code> pairs joined by one space.</p>
<p>Requirements:</p>
<ul>
  <li>If <code>user_id</code> is not registered, raise <code>ValueError('unknown user: &lt;id&gt;')</code>.</li>
  <li>Debts in both directions between two users are netted into one number.</li>
  <li>A positive number means the other user owes <code>user_id</code>. A negative number means <code>user_id</code> owes the other user.</li>
  <li>Pairs are sorted by the other user id. Users at 0 are left out.</li>
  <li>If every pair is 0, return <code>'-'</code>.</li>
  <li>Example: <code>'bob=1000 carol=-250'</code>.</li>
</ul>

<h3>ExpenseSharing.net(user_id)</h3>
<p>Return the sum of the numbers in <code>balances(user_id)</code>. A positive result means the group owes the user.</p>
<p>Requirements:</p>
<ul>
  <li>If <code>user_id</code> is not registered, raise <code>ValueError('unknown user: &lt;id&gt;')</code>.</li>
</ul>

<h3>ExpenseSharing.simplify()</h3>
<p>Return a list of transfers that would settle the whole group, each as <code>'&lt;debtor&gt; pays &lt;creditor&gt; &lt;cents&gt;'</code>, for example <code>'carol pays alice 1000'</code>.</p>
<p>Requirements:</p>
<ul>
  <li>Start from <code>net(user)</code> for every user. A positive net is a creditor, a negative net is a debtor.</li>
  <li>Repeat while there is at least one creditor and one debtor: take the creditor with the largest net and the debtor with the most negative net, move the smaller of the two amounts between them, and record the transfer.</li>
  <li>A tie on either side goes to the lower user id.</li>
  <li>The ledger does not change. Calling <code>simplify()</code> twice returns the same list.</li>
  <li>A settled group returns <code>[]</code>.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li><code>amount</code> is a positive integer in <code>add_expense</code> and <code>settle</code>.</li>
  <li><code>participants</code> is a non-empty list of distinct user ids.</li>
  <li><code>values</code> and <code>percentages</code> are lists of non-negative integers.</li>
  <li>User ids are non-empty strings such as <code>'alice'</code>.</li>
</ul>

<h3>Important</h3>
<p>The tests check the output of <code>balances</code>, <code>net</code> and <code>simplify</code>, and the exact message of every <code>ValueError</code>.</p>
<p>One test passes a split rule defined by the tests. <code>add_expense</code> must not check the strategy's class or read its fields.</p>

<h3>Example</h3>
<pre><code>app = ExpenseSharing()
app.add_user('alice')
app.add_user('bob')
app.add_expense('alice', 1000, ['alice', 'bob'], EqualSplit())
app.balances('alice')  # 'bob=500'
app.net('alice')       # 500
app.settle('bob', 'alice', 200)
app.simplify()         # ['bob pays alice 300']</code></pre>
`

export const expenseSplitter: Problem = {
  slug: 'expense-splitter',
  title: 'Shared Expense Ledger',
  difficulty: 'Hard',
  budgetMinutes: 60,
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
