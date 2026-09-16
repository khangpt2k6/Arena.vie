import type { Problem, TestCase } from '../types'
import referencePython from './banking-system.reference.py?raw'
import runnerPython from './banking-system.runner.py?raw'
import starterPython from './banking-system.starter.py?raw'

const description = `
<p>Design a banking backend that keeps account balances, moves money between accounts, and records what each account has spent.</p>
<p>The requirements arrive in four levels, all on the same <code>Bank</code> class. Each level's methods and rules appear once the level before it is cleared.</p>
<p>Every method takes <code>timestamp</code> as its first argument. From level 3 on, time itself moves money, so a method has to bring the bank up to date for that timestamp before it reads or writes anything.</p>

<h3>Constraints</h3>
<ul>
  <li><code>timestamp</code> is an <code>int</code> in whole seconds. Timestamps never go backwards, and two calls may share one.</li>
  <li>All money is an <code>int</code>. There are no floats and no cents, and a balance never goes negative.</li>
  <li>Account ids are <code>str</code>. An id that has been used is never available again.</li>
  <li>No method raises. A method that cannot do what was asked returns the failure value its own signature names, and <code>None</code> never stands in for <code>False</code>.</li>
</ul>
`

export const bankingSystem: Problem = {
  slug: 'banking-system',
  title: 'Banking System',
  difficulty: 'Hard',
  budgetMinutes: 75,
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
<p>Implement the <code>Bank</code> class:</p>
<pre><code>def create_account(self, timestamp: int, account_id: str) -> bool
def deposit(self, timestamp: int, account_id: str, amount: int) -> int | None
def transfer(self, timestamp: int, source_id: str, target_id: str, amount: int) -> int | None</code></pre>

<h4>Behaviour</h4>
<ul>
  <li><code>create_account(timestamp, account_id)</code> opens an account with a balance of <code>0</code> and returns <code>True</code>. It returns <code>False</code> when that id has been used before, and it never returns <code>None</code>.</li>
  <li><code>deposit(timestamp, account_id, amount)</code> adds the amount and returns the new balance. It returns <code>None</code> when there is no such account, and it never returns <code>False</code>. A deposit of <code>0</code> is legal and returns the unchanged balance.</li>
  <li><code>transfer(timestamp, source_id, target_id, amount)</code> moves the amount and returns the source balance afterwards. It returns <code>None</code> when either account is missing, when the two ids are equal, or when the source balance is smaller than the amount.</li>
</ul>
<p>A transfer either moves the whole amount or moves nothing. There is no partial transfer.</p>
`,
    },
    {
      level: 2,
      title: 'Top spenders',
      goal: 'Rank accounts by money sent out',
      description: 'A derived total that has to stay correct forever.',
      statement: `
<p>This level adds to the <code>Bank</code> class:</p>
<pre><code>def top_spenders(self, timestamp: int, n: int) -> list[str]</code></pre>

<h4>Behaviour</h4>
<p><code>top_spenders(timestamp, n)</code> returns at most <code>n</code> entries, each the account id followed by its outgoing total in brackets, such as <code>'acc1(2500)'</code>. They are formatted strings, not tuples and not a dict. A bank with no accounts returns <code>[]</code>.</p>
<p>The outgoing total is everything that has ever left the account. Money deposited into it and money received by it are not part of that total.</p>

<h4>Ordering</h4>
<ol>
  <li>Outgoing total descending.</li>
  <li>Account id ascending, between accounts with equal totals.</li>
</ol>
<p>Every existing account appears in the ranking, including accounts that have never sent anything, which report <code>0</code>.</p>

<h4>Output format</h4>
<pre><code>top_spenders entry -> f'{account_id}({outgoing})'</code></pre>
`,
    },
    {
      level: 3,
      title: 'Payments and cashback',
      goal: 'Money that arrives later',
      description: 'A scheduled refund that must land at the right second.',
      statement: `
<p>This level adds to the <code>Bank</code> class:</p>
<pre><code>def pay(self, timestamp: int, account_id: str, amount: int) -> str | None
def get_payment_status(self, timestamp: int, account_id: str, payment: str) -> str | None</code></pre>

<h4>Behaviour</h4>
<ul>
  <li><code>pay(timestamp, account_id, amount)</code> withdraws the amount at once and returns a payment id shaped <code>'payment1'</code>, numbered from <code>1</code> across the whole bank. It returns <code>None</code> when the account does not exist or its balance is smaller than the amount. The amount counts towards the account's outgoing total.</li>
  <li><code>get_payment_status(timestamp, account_id, payment)</code> returns the literal string <code>'IN_PROGRESS'</code> or <code>'CASHBACK_RECEIVED'</code>, uppercase exactly as written. It returns <code>None</code> when the account does not exist, when the payment id does not exist, or when that payment belongs to a different account.</li>
</ul>

<h4>Cashback</h4>
<ul>
  <li>Cashback is <code>amount * 2 // 100</code>, so 2 percent rounded down. A cashback of <code>0</code> is still a cashback.</li>
  <li>It is credited exactly <code>86400</code> seconds after the payment. At <code>t + 86400</code> the money is already in the account and the status is <code>'CASHBACK_RECEIVED'</code>.</li>
  <li>Cashback lands whether or not anything asks about it, so every method credits the refunds that have come due before it reads a balance or a total.</li>
</ul>

<h4>Output format</h4>
<pre><code>pay                -> f'payment{n}'
get_payment_status -> 'IN_PROGRESS' or 'CASHBACK_RECEIVED'</code></pre>
`,
    },
    {
      level: 4,
      title: 'Merges and history',
      goal: 'Fold one account into another and read the past',
      description: 'Everything the earlier levels track has to move together.',
      statement: `
<p>This level adds to the <code>Bank</code> class:</p>
<pre><code>def merge_accounts(self, timestamp: int, account_id_1: str, account_id_2: str) -> bool
def get_balance(self, timestamp: int, account_id: str, time_at: int) -> int | None</code></pre>

<h4>Merging</h4>
<p><code>merge_accounts(timestamp, account_id_1, account_id_2)</code> folds the second account into the first and returns <code>True</code>. It returns <code>False</code> when either account is missing or the two ids are equal.</p>
<ul>
  <li>The second balance is added to the first, and so is its outgoing total.</li>
  <li>Cashback still owed to the second account becomes owed to the first.</li>
  <li>Payment ids issued by the second account stay valid and belong to the first from that moment on.</li>
  <li>The second account stops existing, and its id is never available again, so <code>create_account</code> on it returns <code>False</code>.</li>
</ul>

<h4>History</h4>
<p><code>get_balance(timestamp, account_id, time_at)</code> returns the balance the account held at <code>time_at</code>, which is never later than <code>timestamp</code>. It returns <code>None</code> when the account never existed, when <code>time_at</code> is before it was created, or when the account had already been merged away by then.</p>
<p>A cashback counts from the second it was due, so a balance read at a later <code>time_at</code> includes cashback that was due at that time.</p>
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

<h3>How to approach a multi-level assessment</h3>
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
  <li>Every method then works with an up-to-date world and never has to think about scheduling again.</li>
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
  <li><code>get_balance</code>: O(h) linear scan of history. Binary search makes it O(log h), which is the natural follow-up.</li>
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

<h3>Follow-ups the interviewer will reach for</h3>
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
