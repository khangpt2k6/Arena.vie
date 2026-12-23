import type { Problem } from '../types'
import { testsFrom } from '../tests'
import referencePython from './banking-system.reference.py?raw'
import runnerPython from './banking-system.runner.py?raw'
import starterPython from './banking-system.starter.py?raw'

const description = `
<h3>Your task</h3>
<p>Build <code>Bank</code>, an in-memory bank. Start with accounts and transfers, then add spending reports and delayed cashback. The last level adds account merging and balance history.</p>
<h3>Before you start</h3>
<ul>
<li>A new account has balance <code>0</code>. Account ids are non-empty strings without spaces.</li>
<li>Money is a non-negative integer. No currency conversion or floating point arithmetic is needed.</li>
<li>The first argument of every method is a timestamp in whole seconds. Calls arrive in time order; equal timestamps are allowed.</li>
<li>Use the same bank across calls. Return the value specified for each method; no method raises an exception. <code>None</code>, <code>False</code>, and <code>0</code> mean different things.</li>
</ul>
<pre><code>class Bank:
    def __init__(self)</code></pre>
<p>Each level builds on the earlier levels. Implement the public methods shown in the starter; helper classes and internal structure are your choice.</p>
<p class="note">Levels 1 to 3 are the core. Level 4 is a stretch level.</p>
`

const source = `
<p>This follows the four level format of the 90 minute CodeSignal assessment,
where clearing levels 1 and 2 plus part of level 3 is a typical pass.</p>
<p>ZipRecruiter uses a banking system as its CodeSignal OA too. 1point3acres
reports a
<a href="https://www.1point3acres.com/interview/thread/1152217" target="_blank" rel="noreferrer">four part banking system OA</a>
(Software Engineer, October 2025) and a
<a href="https://www.1point3acres.com/interview/thread/1192417" target="_blank" rel="noreferrer">C++ OA</a>
(October 2026) with account creation, deposits, transfers and merging. A
<a href="https://www.glassdoor.com/Interview/ZipRecruiter-Interview-E531004-RVW101305378.htm" target="_blank" rel="noreferrer">Glassdoor review</a>
from November 2025 names a banking or a restaurant system, with levels 3
and 4 medium to hard. These are full time reports; ZipRecruiter interns take
the same CodeSignal OA format.</p>
<p>Meta's CodeSignal OA, required for full time candidates since June 2025,
is very often a banking system: the
<a href="https://www.1point3acres.com/interview/problems/company/meta" target="_blank" rel="noreferrer">1point3acres Meta question bank</a>
lists 9 reports from February to May 2026, and a
<a href="https://leetcode.com/discuss/post/7013761/meta-oa-by-shubhijain106-h2mu/" target="_blank" rel="noreferrer">LeetCode Discuss post</a>
from July 2025 sketches one with cashback and prioritized processing. No
intern report mentions it.</p>
`

export const bankingSystem: Problem = {
  slug: 'banking-system',
  title: 'Banking System',
  difficulty: 'Hard',
  companies: ['hubspot', 'ziprecruiter', 'meta'],
  budgetMinutes: 55,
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
  source,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'Accounts and transfers',
      goal: 'Create, deposit, move money',
      description: 'The ledger every later level is built on.',
      statement: `
<h3>Your task</h3>
<p>Create accounts and move money between them.</p>
<pre><code>class Bank:
    def create_account(self, timestamp: int, account_id: str) -&gt; bool
    def deposit(self, timestamp: int, account_id: str, amount: int) -&gt; int | None
    def transfer(self, timestamp: int, source_id: str, target_id: str, amount: int) -&gt; int | None</code></pre>
<h3>Methods</h3>
<ul>
<li><code>create_account(timestamp, account_id)</code>: create an account with balance 0 and return <code>True</code>. If that id was created before, return <code>False</code>.</li>
<li><code>deposit(timestamp, account_id, amount)</code>: add the amount and return the new balance. Return <code>None</code> for a missing account. Depositing 0 is a valid way to read the balance.</li>
<li><code>transfer(timestamp, source_id, target_id, amount)</code>: move the amount and return the source account's remaining balance. Return <code>None</code> if either account is missing, the ids are the same, or the source cannot afford it. A rejected transfer changes neither account. Transferring the whole balance returns <code>0</code>.</li>
</ul>

<h3>Example</h3>
<pre><code>bank = Bank()

bank.create_account(1, "alice")          # True
bank.create_account(2, "bob")            # True
bank.deposit(3, "alice", 500)            # 500
bank.deposit(4, "alice", 200)            # 700
bank.deposit(5, "bob", 100)              # 100
bank.transfer(5, "alice", "bob", 200)    # 500</code></pre>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'Top spenders',
      goal: 'Rank accounts by money sent out',
      description: 'A derived total that has to stay correct forever.',
      statement: `
<h3>Your task</h3>
<p>Add a report of the accounts that have sent the most money. Keep the earlier methods working.</p>
<pre><code>class Bank:
    def top_spenders(self, timestamp: int, n: int) -&gt; list[str]</code></pre>
<h3>top_spenders(timestamp, n)</h3>
<ul>
<li>Return up to <code>n</code> strings in the form <code>"account_id(outgoing)"</code>, such as <code>"alice(300)"</code>. Include accounts that have sent 0.</li>
<li>Outgoing is the sum of successful transfers sent by the account. Deposits, received money, and rejected transfers do not count.</li>
<li>Sort by outgoing amount from largest to smallest, then by account id in ascending string order. Return <code>[]</code> if there are no accounts. <code>n &gt;= 1</code>.</li>
</ul>
<h3>Constraints</h3>
<ul>
  <li><code>n</code> is at least <code>1</code>.</li>
</ul>
<h3>Example</h3>
<pre><code>bank = Bank()

bank.create_account(1, "a")        # True
bank.create_account(1, "b")        # True
bank.create_account(1, "c")        # True
bank.deposit(2, "a", 1000)         # 1000
bank.deposit(2, "b", 1000)         # 1000
bank.deposit(2, "c", 1000)         # 1000
bank.transfer(3, "a", "b", 300)    # 700
bank.transfer(4, "b", "c", 100)    # 1200
bank.transfer(5, "c", "a", 500)    # 600
bank.top_spenders(6, 3)            # ["c(500)", "a(300)", "b(100)"]</code></pre>
`,
    },
    {
      level: 3,
      minutes: 25,
      title: 'Payments and cashback',
      goal: 'Money that arrives later',
      description: 'A scheduled refund that must land at the right second.',
      statement: `
<h3>Your task</h3>
<p>Add payments that return 2% cashback one day later. Payments also count as outgoing spending.</p>
<pre><code>class Bank:
    def pay(self, timestamp: int, account_id: str, amount: int) -&gt; str | None
    def get_payment_status(self, timestamp: int, account_id: str, payment: str) -&gt; str | None</code></pre>
<h3>New methods</h3>
<ul>
<li><code>pay(timestamp, account_id, amount)</code>: deduct the amount and return <code>"payment1"</code>, <code>"payment2"</code>, and so on across the whole bank. Return <code>None</code> for a missing account or insufficient funds. A rejection changes nothing and uses no payment number.</li>
<li><code>get_payment_status(timestamp, account_id, payment)</code>: return <code>"IN_PROGRESS"</code> before cashback is credited and <code>"CASHBACK_RECEIVED"</code> afterwards. Return <code>None</code> if the account or payment is missing, or the payment belongs to someone else.</li>
</ul>
<h3>When cashback happens</h3>
<ul>
<li>A payment made at <code>t</code> earns <code>amount * 2 // 100</code> at exactly <code>t + 86400</code>. Even a cashback of 0 changes the payment status.</li>
<li>Before any method does its normal work, credit all cashback due at or before that call's timestamp. This also applies to the earlier methods. No call is needed at the exact due second.</li>
<li>Cashback increases the balance but does not increase outgoing spending. For example, paying 5000 at tick 3 returns 100 at tick 86403.</li>
</ul>

<h3>Example</h3>
<pre><code>bank = Bank()

bank.create_account(1, "a")                    # True
bank.deposit(2, "a", 10000)                    # 10000
bank.pay(3, "a", 5000)                         # "payment1"
bank.deposit(4, "a", 0)                        # 5000
bank.get_payment_status(5, "a", "payment1")    # "IN_PROGRESS"</code></pre>
<p>The cashback of <code>100</code> is credited at <code>86403</code>.</p>
`,
    },
    {
      level: 4,
      minutes: 30,
      stretch: true,
      title: 'Merges and history',
      goal: 'Fold one account into another and read the past',
      description: 'Everything the earlier levels track has to move together.',
      statement: `
<h3>Your task</h3>
<p>Stretch: merge a second account into a first account, and answer questions about past balances.</p>
<pre><code>class Bank:
    def merge_accounts(self, timestamp: int, account_id_1: str, account_id_2: str) -&gt; bool
    def get_balance(self, timestamp: int, account_id: str, time_at: int) -&gt; int | None</code></pre>
<h3>merge_accounts(timestamp, account_id_1, account_id_2)</h3>
<ul>
<li>Return <code>False</code> without changing anything if either account is missing or the ids are equal. Otherwise return <code>True</code>.</li>
<li>Add the second account's balance and outgoing total to the first. Transfer ownership of all its payments, including pending cashback, to the first.</li>
<li>Remove the second account from current operations and rankings. Its id cannot be created again. Payment status queries must now use the first account's id.</li>
</ul>
<h3>get_balance(timestamp, account_id, time_at)</h3>
<ul>
<li>Return the balance after all changes at or before <code>time_at</code>. The query time is never later than the call's timestamp.</li>
<li>Return <code>None</code> if the account did not exist at that time: it was not yet created, never existed, or had already been merged away. An earlier balance of a merged-away account can still be queried.</li>
<li>Record cashback at its original due time, even if a later call processes it. Record a merge at the merge timestamp.</li>
</ul>
<h3>Constraints</h3>
<ul>
  <li><code>time_at</code> is never later than <code>timestamp</code>.</li>
</ul>
<h3>Example</h3>
<pre><code>bank = Bank()

bank.create_account(1, "a")         # True
bank.create_account(1, "b")         # True
bank.deposit(2, "a", 1000)          # 1000
bank.deposit(2, "b", 500)           # 500
bank.transfer(3, "a", "b", 100)     # 900
bank.transfer(4, "b", "a", 50)      # 550
bank.merge_accounts(5, "a", "b")    # True
bank.deposit(6, "a", 0)             # 1500
bank.deposit(6, "b", 0)             # None
bank.top_spenders(7, 5)             # ["a(150)"]
bank.get_balance(8, "a", 3)         # 900</code></pre>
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
  loadTests: testsFrom('banking-system'),
}
