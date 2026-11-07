import type { Problem, TestCase } from '../types'
import referencePython from './expense-splitter.reference.py?raw'
import runnerPython from './expense-splitter.runner.py?raw'
import starterPython from './expense-splitter.starter.py?raw'

const description = `
<h3>The idea</h3>
<p>Friends on a trip share costs. One person pays for dinner, and everyone who
ate owes them a part of it. You build the ledger behind an app like Splitwise:
it records each bill, splits it, and tells each person who owes them and how
much.</p>

<p>This problem has two parts, like the real interview. Part 1 is the basic
ledger. Part 2 is the follow-up the interviewer asks next, and it opens once
Part 1 passes.</p>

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
    def net(self, user_id) -&gt; int</code></pre>

<h3>Money is in cents</h3>
<ul>
  <li>All money is a whole number of cents. <code>1000</code> is ten dollars. No floats.</li>
  <li>When a bill does not divide evenly, the leftover cents go to the people
  at the front of the list, one cent each. <code>1001</code> split 3 ways is
  <code>[334, 334, 333]</code>.</li>
</ul>

<h3>Split rules</h3>
<p>A split rule (the Strategy pattern) decides how one bill is divided.
<code>shares(amount, participants)</code> returns one share per person, in the
same order as <code>participants</code>. The tests also pass in a split rule of
their own. It has a <code>shares</code> method but does not inherit from any of
your classes.</p>

<h3>Rules for every part</h3>
<ul>
  <li><code>amount</code> is a positive integer.</li>
  <li><code>participants</code> is a non-empty list of different user ids.</li>
  <li><code>values</code> and <code>percentages</code> are lists of non-negative integers.</li>
  <li>User ids are non-empty strings such as <code>'alice'</code>.</li>
  <li>The tests check what every method returns and the exact message of every <code>ValueError</code>.</li>
</ul>
`

export const expenseSplitter: Problem = {
  slug: 'expense-splitter',
  title: 'Shared Expense Ledger',
  difficulty: 'Hard',
  budgetMinutes: 55,
  category: 'classic',
  group: 'pluggable',
  topics: ['Ledger', 'Strategy', 'Integer money', 'Greedy'],
  oopFocus: [
    'Keep the split rule out of the object that stores balances',
    'Validate at the boundary so any rule can be plugged in',
    'Store one netted number per pair instead of a list of events',
  ],
  summary:
    'Split bills three ways and keep a ledger of who owes whom in whole cents, then settle the whole group in a few payments.',
  description,
  levels: [
    {
      level: 1,
      minutes: 40,
      title: 'Split bills, track debts',
      goal: 'Split rules, add_expense, settle, balances, net',
      description: 'Three split rules and a ledger that nets every debt between two people.',
      statement: `
<h3>Part 1: split bills and track who owes whom</h3>
<p>Build the three split rules and the ledger.</p>

<h3>EqualSplit</h3>
<p>Everyone pays the same. Each share starts at
<code>amount // len(participants)</code>, then the leftover cents go to the
front. <code>1001</code> over 3 people is <code>[334, 334, 333]</code>.</p>

<h3>ExactSplit(values)</h3>
<ul>
  <li><code>shares</code> returns <code>values</code> as given.</li>
  <li>If there are not exactly as many values as participants, <code>shares</code> raises <code>ValueError('wrong number of values')</code>.</li>
  <li>It does not check that the values add up to <code>amount</code>. The ledger does that.</li>
</ul>

<h3>PercentSplit(percentages)</h3>
<ul>
  <li><code>percentages</code> are whole percents, like <code>[50, 30, 20]</code>.</li>
  <li>If they do not add up to 100, the constructor raises <code>ValueError('percentages must add up to 100')</code>.</li>
  <li>Wrong count: <code>shares</code> raises <code>ValueError('wrong number of values')</code>, like ExactSplit.</li>
  <li>Each share starts at <code>amount * pct // 100</code>, then the leftover cents go to the front.</li>
</ul>

<h3>add_user(user_id)</h3>
<p>Register a user. A user id that is already registered raises
<code>ValueError('duplicate user: &lt;user_id&gt;')</code>, for example
<code>'duplicate user: alice'</code>.</p>

<h3>add_expense(paid_by, amount, participants, strategy)</h3>
<p><code>paid_by</code> paid <code>amount</code> for <code>participants</code>,
split by <code>strategy</code>. Check in this order:</p>
<ul>
  <li>An unregistered <code>paid_by</code> raises <code>ValueError('unknown user: &lt;id&gt;')</code>, for example <code>'unknown user: dave'</code>.</li>
  <li>Then the same error for the first unregistered participant.</li>
  <li>Then call <code>strategy.shares(amount, participants)</code>. If it raises, let the error through unchanged.</li>
  <li>If the shares do not add up to <code>amount</code>, raise <code>ValueError('shares do not add up')</code>.</li>
</ul>
<p>Otherwise each participant now owes <code>paid_by</code> their share.</p>
<ul>
  <li>The payer does not owe their own share. They already paid it.</li>
  <li>The payer does not have to be a participant. Paying for other people is fine.</li>
  <li>A rejected expense changes nothing.</li>
  <li>Only call <code>strategy.shares</code>. Do not check the strategy's class or read its fields.</li>
</ul>

<h3>settle(payer, payee, amount)</h3>
<p><code>payer</code> hands <code>payee</code> some money.</p>
<ul>
  <li>An unregistered user raises <code>ValueError('unknown user: &lt;id&gt;')</code>. Check <code>payer</code> first.</li>
  <li>It lowers what <code>payer</code> owes <code>payee</code> by <code>amount</code>.</li>
  <li>If <code>amount</code> is more than that debt, the debt is cleared and
  now <code>payee</code> owes <code>payer</code> the difference. With no debt
  at all, <code>payee</code> owes <code>payer</code> the whole amount.</li>
</ul>

<h3>balances(user_id)</h3>
<p>Return what each other user owes <code>user_id</code>, as
<code>'&lt;other&gt;=&lt;cents&gt;'</code> pairs joined by one space, like
<code>'bob=1000 carol=-250'</code>.</p>
<ul>
  <li>Debts both ways between two people cancel out into one number.</li>
  <li>Positive means the other user owes <code>user_id</code>. Negative means <code>user_id</code> owes them.</li>
  <li>Pairs are sorted by the other user id. Anyone at 0 is left out.</li>
  <li>If every pair is 0, return <code>'-'</code>.</li>
  <li>An unregistered <code>user_id</code> raises <code>ValueError('unknown user: &lt;id&gt;')</code>.</li>
</ul>

<h3>net(user_id)</h3>
<p>Return the sum of the numbers in <code>balances(user_id)</code>. Positive
means the group owes this user overall. An unregistered user raises the same
error.</p>

<h3>Example</h3>
<pre><code>app = ExpenseSharing()
app.add_user('alice')
app.add_user('bob')
app.add_expense('alice', 1000, ['alice', 'bob'], EqualSplit())
app.balances('alice')            # 'bob=500'
app.net('alice')                 # 500
app.settle('bob', 'alice', 200)
app.balances('alice')            # 'bob=300'</code></pre>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'Settle up in a few payments',
      goal: 'Suggest payments that clear the group',
      description: 'The follow-up: one more method that pays everyone back at the end of the trip.',
      statement: `
<h3>Part 2: settle up in a few payments</h3>
<p>The interviewer's follow-up: "The trip is over and everyone wants to settle
up. Alice paid for bob, and bob paid for carol, so right now that is two
payments. Can the app suggest a shorter list of payments that clears
everyone?"</p>

<pre><code>def simplify(self) -&gt; list[str]</code></pre>

<h3>What changes</h3>
<p><code>simplify()</code> returns a list of payments, each as
<code>'&lt;debtor&gt; pays &lt;creditor&gt; &lt;cents&gt;'</code>, for example
<code>'carol pays alice 1000'</code>. Build it like this:</p>
<ul>
  <li>Start from <code>net(user)</code> for every user. A positive net is owed money (a creditor). A negative net owes money (a debtor).</li>
  <li>While there is at least one creditor and one debtor: take the creditor with the largest net and the debtor with the most negative net.</li>
  <li>The debtor pays the creditor the smaller of the two amounts. Record that payment and update both nets.</li>
  <li>A tie on either side goes to the lower user id.</li>
  <li>A group where everyone is at 0 returns <code>[]</code>.</li>
  <li><code>simplify()</code> only suggests payments. The ledger does not change, so calling it twice gives the same list.</li>
</ul>

<h3>Why this is harder</h3>
<p>Everything in Part 1 works pair by pair: bob owes alice, carol owes bob. If
you build the payments from those pairs, you get one payment per pair. But bob
is even overall: he owes 1000 and is owed 1000. The short answer is a payment
between carol and alice, two people who never shared a bill. You have to step
back from the pairs to one number per person, and match people from there.</p>

<h3>Example</h3>
<pre><code>app = ExpenseSharing()
app.add_user('alice')
app.add_user('bob')
app.add_user('carol')
app.add_expense('alice', 1000, ['bob'], EqualSplit())    # bob owes alice 1000
app.add_expense('bob', 1000, ['carol'], EqualSplit())    # carol owes bob 1000
app.balances('bob')   # 'alice=-1000 carol=1000'
app.simplify()        # ['carol pays alice 1000']
app.balances('bob')   # 'alice=-1000 carol=1000', nothing moved</code></pre>
`,
    },
  ],
  hints: [
    'Write the leftover cent handout once, as a helper, and let both EqualSplit and PercentSplit use it.',
    'Keep the ledger as a debt from one person to another and net it on every write. Then balances is a lookup, not a walk through history.',
    'The payer never owes their own share. Forgetting that is the usual cause of a balance off by exactly one share.',
    'Check that the shares add up inside add_expense, before anything changes. That one check is what makes a split rule you have never seen safe to accept.',
    'settle is an expense in the other direction. If one helper moves a signed amount between two people, paying too much just flips the debt.',
    'Part 2: work from net(user) for everyone, not from the pairs. Copy the nets into a dict and update the copy, so the ledger itself never changes.',
  ],
  editorial: `
<h3>Part 1: split rules and a netted ledger</h3>
<p>This is two problems in one. A set of swappable split rules is the
<strong>Strategy</strong> pattern. The ledger is where correctness lives, and
it must never lose a cent. The ledger never computes a share, and no split rule
ever sees a balance.</p>

<pre><code>def spread(amount, raw):
    leftover = amount - sum(raw)        # always 0 &lt;= leftover &lt; len(raw)
    return [v + (1 if i &lt; leftover else 0) for i, v in enumerate(raw)]</code></pre>

<ul>
  <li>Three people splitting 10.00 owe 3.34, 3.33 and 3.33. Round each share on its own and the total drifts. Floor everyone, then hand out the leftover cents in a fixed order.</li>
  <li>EqualSplit and PercentSplit both end in <code>spread</code>. ExactSplit has no rounding at all.</li>
</ul>

<p>Store one number per pair, and net it on every write:</p>

<pre><code>def _transfer(self, debtor, creditor, amount):
    net = self._owes[debtor].get(creditor, 0) - self._owes[creditor].get(debtor, 0)
    net += amount
    self._owes[debtor].pop(creditor, None)
    self._owes[creditor].pop(debtor, None)
    if net &gt; 0:
        self._owes[debtor][creditor] = net
    elif net &lt; 0:
        self._owes[creditor][debtor] = -net</code></pre>

<ul>
  <li>The amount is signed. <code>settle</code> is <code>_transfer(payer, payee, -amount)</code>, so paying too much flips the debt with no extra code.</li>
  <li>Clearing both directions before writing keeps at most one entry per pair. A settled pair disappears instead of showing two numbers that cancel.</li>
  <li>The sum check in <code>add_expense</code> runs before any transfer. That is what makes a rejected expense change nothing, and what makes the judge's own split rule safe to accept.</li>
</ul>

<p>Common traps: charging the payer their own share, using floats, applying
part of an expense before finding out the shares do not add up, and printing
pairs that are at zero.</p>

<h3>Part 2: settle up from the nets</h3>
<p>The pairs are the wrong place to start. If bob owes alice 1000 and carol
owes bob 1000, paying pair by pair takes two payments. Bob's net is 0, so one
payment from carol to alice clears everyone.</p>

<pre><code>def simplify(self):
    left = {user: self.net(user) for user in self._owes}
    transfers = []
    while True:
        creditors = sorted((-v, u) for u, v in left.items() if v &gt; 0)
        debtors = sorted((v, u) for u, v in left.items() if v &lt; 0)
        if not creditors or not debtors:
            return transfers
        creditor, debtor = creditors[0][1], debtors[0][1]
        amount = min(left[creditor], -left[debtor])
        left[creditor] -= amount
        left[debtor] += amount
        transfers.append('%s pays %s %d' % (debtor, creditor, amount))</code></pre>

<ul>
  <li>Sorting on <code>(amount, user id)</code> picks the biggest amount and breaks ties on the lower id in one step.</li>
  <li>Every payment brings at least one person to 0, so there are at most n - 1 payments for n people.</li>
  <li>It works on a copy of the nets, so the ledger stays as it was.</li>
  <li>Greedy is a good answer, not always the best one. Finding the true fewest payments is NP hard in general, and it is worth saying so.</li>
  <li>Cost: O(n^2 log n) as written, because each round sorts again. Two heaps bring it to O(n log n).</li>
</ul>

<h3>What else they might ask</h3>
<ul>
  <li><strong>History.</strong> Net balances cannot answer "why do I owe this?". Keep an append only list of expenses next to the netted pairs.</li>
  <li><strong>Groups.</strong> One ledger per group turns the pair map into a map per group, and settling across groups becomes a real question.</li>
  <li><strong>Several currencies.</strong> A balance becomes one number per currency, and settling up needs an exchange rate.</li>
  <li><strong>Two expenses at once.</strong> Updating one pair is read, change, write, so it needs a lock or an atomic update.</li>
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
          'which payments settle everyone up'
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
