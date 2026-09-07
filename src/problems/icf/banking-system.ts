import type { Problem, TestCase } from '../types'
import referencePython from './banking-system.reference.py?raw'
import runnerPython from './banking-system.runner.py?raw'
import starterPython from './banking-system.starter.py?raw'

const description = `
<p>Design a banking backend. It grows across four levels, each one adding a concept the previous level has to survive.</p>
<p>Implement the <code>Bank</code> class. Level 1 gives you the first three methods, and each later level adds the ones listed on it:</p>
<pre><code>def create_account(self, timestamp: int, account_id: str) -> bool
def deposit(self, timestamp: int, account_id: str, amount: int) -> int | None
def transfer(self, timestamp: int, source_id: str, target_id: str, amount: int) -> int | None
def top_spenders(self, timestamp: int, n: int) -> list[str]
def pay(self, timestamp: int, account_id: str, amount: int) -> str | None
def get_payment_status(self, timestamp: int, account_id: str, payment: str) -> str | None
def merge_accounts(self, timestamp: int, account_id_1: str, account_id_2: str) -> bool
def get_balance(self, timestamp: int, account_id: str, time_at: int) -> int | None</code></pre>
<p>The timestamp is not decoration. From level 3 on, time itself changes balances, so every entry point has to bring the world up to date before it does anything else.</p>

<h3>Constraints</h3>
<ul>
  <li><code>timestamp</code> is an <code>int</code> in whole seconds. Timestamps never go backwards, and two calls may share one.</li>
  <li>All money is an <code>int</code>. There are no floats and no cents, and balances never go negative. The 2 percent cashback at level 3 is <code>amount * 2 // 100</code>.</li>
  <li>Account ids and payment ids are <code>str</code>. An id that has been used is never available again.</li>
  <li>Nothing raises. A method that cannot do what was asked returns <code>None</code> or <code>False</code>, whichever its signature says, and the two are not interchangeable.</li>
</ul>
`

export const bankingSystem: Problem = {
  slug: 'banking-system',
  title: 'Banking System',
  difficulty: 'Hard',
  category: 'icf',
  group: 'simulation',
  topics: ['Simulation', 'Scheduling', 'Ranking'],
  oopFocus: [
    'Give the account its own behaviour instead of mutating dicts',
    'Introduce time without rewriting the earlier levels',
    'Keep a derived total correct through every path that changes it',
  ],
  summary:
    'A four level banking backend: accounts and transfers, a spending leaderboard, payments with delayed cashback, then account merges and balance history.',
  description,
  levels: [
    {
      level: 1,
      title: 'Accounts and transfers',
      goal: 'Create, deposit, move money',
      description: 'The ledger every later level is built on.',
      statement: `
<h4>Methods this level</h4>
<pre><code>def create_account(self, timestamp: int, account_id: str) -> bool
def deposit(self, timestamp: int, account_id: str, amount: int) -> int | None
def transfer(self, timestamp: int, source_id: str, target_id: str, amount: int) -> int | None</code></pre>
<ul>
  <li><code>create_account</code> returns a <code>bool</code>: <code>True</code>, or <code>False</code> when that id has been used before. It never returns <code>None</code>.</li>
  <li><code>deposit</code> returns the new balance as an <code>int</code>, or <code>None</code> when there is no such account. It never returns <code>False</code>.</li>
  <li><code>transfer</code> moves money and returns the source balance afterwards as an <code>int</code>. It returns <code>None</code> when either account is missing, when the two ids are the same, or when the source cannot cover the amount. A partial transfer never happens.</li>
</ul>
<p>Depositing zero is legal, which makes it a convenient way to read a balance before level 4 gives you a real query.</p>
<p>Decide now whether an account is an integer in a dictionary or an object. Level 2 gives it a running total, level 3 gives it scheduled money, and level 4 gives it a history.</p>
`,
    },
    {
      level: 2,
      title: 'Top spenders',
      goal: 'Rank accounts by money sent out',
      description: 'A derived total that has to stay correct forever.',
      statement: `
<h4>New method this level</h4>
<pre><code>def top_spenders(self, timestamp: int, n: int) -> list[str]</code></pre>
<p>Returns a <code>list</code> of at most <code>n</code> strings shaped <code>'acc1(2500)'</code>, the account id and its total in brackets, where the total is everything that has ever left that account. It is a list of formatted strings, not tuples and not a dict, and no accounts gives <code>[]</code>.</p>
<ul>
  <li>Sort by the total descending, then by account id ascending.</li>
  <li>Every existing account appears, including the ones that have never sent anything.</li>
</ul>
<p>Money received and money deposited are not spending. Only what leaves counts, and from level 3 a payment leaving counts too.</p>
`,
    },
    {
      level: 3,
      title: 'Payments and cashback',
      goal: 'Money that arrives later',
      description: 'A scheduled refund that must land at the right second.',
      statement: `
<h4>New methods this level</h4>
<pre><code>def pay(self, timestamp: int, account_id: str, amount: int) -> str | None
def get_payment_status(self, timestamp: int, account_id: str, payment: str) -> str | None</code></pre>
<ul>
  <li><code>pay</code> withdraws the amount immediately and returns a <code>str</code> id shaped <code>'payment1'</code>, numbered from 1 across the whole bank. It returns <code>None</code> when the account does not exist or cannot cover the amount. The amount counts as spending.</li>
  <li>Cashback is 2 percent of the amount, rounded down, and it is credited back exactly 86400 seconds after the payment. A cashback of zero is still a cashback.</li>
  <li><code>get_payment_status</code> returns one of the two literal strings <code>'IN_PROGRESS'</code> or <code>'CASHBACK_RECEIVED'</code>, uppercase exactly as written. It returns <code>None</code> when the account does not exist, the payment id does not exist, or that payment belongs to a different account.</li>
</ul>
<p>Cashback lands whether or not anybody asks. Every method has to apply the refunds that have come due before it looks at a balance, otherwise a payment made and never queried would silently stay unpaid.</p>
`,
    },
    {
      level: 4,
      title: 'Merges and history',
      goal: 'Fold one account into another and read the past',
      description: 'Everything the earlier levels track has to move together.',
      statement: `
<h4>New methods this level</h4>
<pre><code>def merge_accounts(self, timestamp: int, account_id_1: str, account_id_2: str) -> bool
def get_balance(self, timestamp: int, account_id: str, time_at: int) -> int | None</code></pre>
<h4>Merging</h4>
<p>The second account is folded into the first and then ceases to exist. Its balance is added, its spending total is added, and any cashback still owed to it is now owed to the first account. Payment ids stay valid and belong to the first account from that moment on. Returns <code>False</code> when either account is missing or the two ids are the same.</p>
<p>A merged away id is never free again, so creating it returns <code>False</code>.</p>
<h4>History</h4>
<p><code>get_balance</code> returns the balance the account held at <code>time_at</code>, which is never later than <code>timestamp</code>. It returns <code>None</code> when the account never existed, when <code>time_at</code> is before it was created, or when the account had already been merged away by then. A cashback counts from the second it was due, not from the moment somebody noticed.</p>
`,
    },
  ],
  hints: [
    'Write one private method that applies every cashback that has come due, and call it as the first line of every public method.',
    'Apply a due cashback at its own due time, not at the time of the call that noticed it. Level 4 reads that number back.',
    'Keep the spending total on the account and change it in exactly one place, the method that takes money out.',
    'Store the history as a list of time and balance pairs, appending on every change and overwriting the last entry when the timestamp repeats.',
    'A payment should hold a reference to its account object, not an id. Then a merge only has to repoint that reference.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Can a transfer be partial?</strong> No. It either moves the whole amount or nothing.</li>
  <li><strong>Is a transfer to the same account legal?</strong> No. Ask, because implementations that allow it either invent or lose money.</li>
  <li><strong>What counts as spending?</strong> Only what leaves: transfers out and payments. Deposits and money received never do.</li>
  <li><strong>Does cashback land if nobody calls anything?</strong> Conceptually yes. It is applied lazily but must be credited at its due second, not at the moment somebody noticed.</li>
  <li><strong>What happens to a merged account id?</strong> It stays taken forever, so its history can never be overwritten by a new account.</li>
  <li><strong>Can time go backwards?</strong> No, timestamps are non decreasing, and two calls may share one. This is what makes the lazy scheme safe.</li>
</ul>

<h3>How to approach a multi level assessment</h3>
<ul>
  <li>These assessments are not testing algorithms. They test whether the thing you wrote in the first fifteen minutes can absorb three more requirements without a rewrite.</li>
  <li>Read all four levels first, then design for level 4 and implement level 1.</li>
  <li>Write down what each level adds: state, then a derived total, then scheduled state, then a structural change plus history.</li>
  <li>Every level here changes what an account is. That is the signal that an account has to be an object.</li>
</ul>

<h3>Entities and who owns what</h3>
<table>
  <tr><th>Class</th><th>Owns</th><th>Answers</th></tr>
  <tr><td>Account</td><td>balance, spending total, creation time, merge time, balance history</td><td>credit me, debit me, what was I worth then</td></tr>
  <tr><td>Payment</td><td>an account reference, amount, cashback, due time, applied flag</td><td>am I still in progress, who do I belong to now</td></tr>
  <tr><td>Bank</td><td>live accounts, every account ever, payments, the pending queue</td><td>the public API, plus advancing time</td></tr>
</table>
<p>Note that Payment holds an Account object, not an id. That single choice turns the merge from a search into a pointer update.</p>

<h3>Time is a method, not a field</h3>
<ul>
  <li>The cleanest way to handle level 3 is one advance step at the top of every entry point. It drains whatever cashback has come due and does nothing else.</li>
  <li>Every method then works with an up to date world and never has to think about scheduling again.</li>
  <li>Skipping it in a read only method like top_spenders or get_balance is the usual bug, and it only shows up in a case where nobody wrote anything for a day.</li>
</ul>

<h3>Record at the due time</h3>
<ul>
  <li>The temptation is to credit a cashback at the timestamp of the call that noticed it. It gives the right balance now and the wrong answer to every level 4 history query.</li>
  <li>Credit it at its due time instead. Because a cashback is always applied at the first call on or after that second, and timestamps never go backwards, the history stays sorted.</li>
  <li>That ordering argument is worth saying out loud in an interview. It is the reason a simple append works and a sorted insert is not needed.</li>
</ul>

<h3>The code that carries the idea</h3>
<pre><code>def _advance(self, timestamp):
    due = [p for p in self._pending if p.due_at &lt;= timestamp]
    due.sort(key=lambda p: (p.due_at, p.ordinal))       # deterministic order
    for payment in due:
        payment.account.credit(payment.due_at, payment.cashback)   # at its own second
        payment.applied = True
        self._pending.remove(payment)


def record(self, timestamp):                # on Account
    if self.history[-1][0] == timestamp:
        self.history[-1] = (timestamp, self.balance)   # same second, overwrite
    else:
        self.history.append((timestamp, self.balance))


def merge_accounts(self, timestamp, target_id, source_id):
    target.balance += source.balance
    target.outgoing += source.outgoing
    target.record(timestamp)
    for payment in self._payments.values():
        if payment.account is source:
            payment.account = target        # pending cashback follows the money
    source.merged_at = timestamp
    del self._live[source_id]</code></pre>
<ul>
  <li><code>_advance</code> is the first line of every public method. That is the whole of level 3 as far as the rest of the class is concerned.</li>
  <li>Overwriting the last history entry when the timestamp repeats is what keeps the history a function of time rather than a list of duplicates.</li>
  <li>The merge moves four things: balance, spending, pending cashback ownership, and the account's own existence. Missing any one is a distinct failing case.</li>
</ul>

<h3>Complexity</h3>
<ul>
  <li><code>create_account</code>, <code>deposit</code>, <code>transfer</code>: O(1) plus the cost of advance.</li>
  <li><code>_advance</code>: O(p) in the pending payments as written, because it scans the list. A min heap keyed by due time makes it O(k log p) for the k that actually fire.</li>
  <li><code>top_spenders</code>: O(a log a) in the accounts. A heap of size n makes it O(a log n) when n is small.</li>
  <li><code>merge_accounts</code>: O(P) in all payments ever, since it scans to repoint. Keeping a per account payment list makes it O(p) in that account's payments.</li>
  <li><code>get_balance</code>: O(h) linear scan of history. Binary search makes it O(log h), which is the natural follow up.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Letting a transfer to the same account succeed, which invents money in some implementations and loses it in others.</li>
  <li>Counting deposits or incoming transfers as spending.</li>
  <li>Freeing a merged id, so a later create wipes out the history the previous account left behind.</li>
  <li>Returning the payment status from a lookup by payment id alone, without checking the account it belongs to.</li>
  <li>Recomputing the spending total by walking a transaction log, which stops matching the moment a merge happens.</li>
  <li>Skipping advance in a read only method, so a query reports a stale balance.</li>
</ul>

<h3>Follow ups the interviewer will reach for</h3>
<ul>
  <li><strong>Durability.</strong> A balance plus a history is already event sourcing in miniature. Ask whether the log or the balance is the source of truth.</li>
  <li><strong>Scheduled transfers.</strong> Same machinery as cashback, which is a good argument for making the pending queue generic rather than cashback specific.</li>
  <li><strong>Idempotency.</strong> A retried transfer must not move money twice, which needs a request id on the operation.</li>
  <li><strong>Concurrency.</strong> Two transfers touching the same pair of accounts need a consistent lock order or you get a deadlock.</li>
  <li><strong>History at scale.</strong> An unbounded per account history is a real memory cost. Compaction or snapshots plus a delta log is where it goes.</li>
</ul>
`,
  classMap: {
    nodes: [
      {
        name: 'Bank',
        owns: [
          'accounts by id',
          'every payment, and the ones still pending'
        ],
        answers: [
          'does this id exist',
          'who are the top spenders',
          'what has come due by now'
        ]
      },
      {
        name: 'Payment',
        owns: [
          'its amount, cashback and due time',
          'the account it belongs to'
        ],
        answers: [
          'has my cashback landed yet'
        ]
      },
      {
        name: 'Account',
        owns: [
          'its balance and its history',
          'what it has spent'
        ],
        answers: [
          'what was my balance at that time',
          'can I afford this'
        ]
      }
    ],
    edges: [
      {
        from: 'Bank',
        to: 'Payment',
        label: 'owns n'
      },
      {
        from: 'Bank',
        to: 'Account',
        label: 'owns n'
      },
      {
        from: 'Payment',
        to: 'Account',
        label: 'credits 1'
      }
    ],
    flows: {
      deposit: [
        'Bank',
        'Account'
      ],
      transfer: [
        'Bank',
        'Account'
      ],
      pay: [
        'Bank',
        'Payment',
        'Account'
      ],
      merge_accounts: [
        'Bank',
        'Account'
      ]
    }
  },
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./banking-system.tests.json').then((module) => module.default as TestCase[]),
}
