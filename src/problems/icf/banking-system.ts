import type { Problem, TestCase } from '../types'
import cases from './banking-system.tests.json'
import referencePython from './banking-system.reference.py?raw'
import runnerPython from './banking-system.runner.py?raw'
import starterPython from './banking-system.starter.py?raw'

const description = `
<p>Build a banking backend. This is the shape the industry assessments use most often, so it is worth doing more than once: four levels, each one adding a concept the previous level has to survive.</p>

<h3>Conventions</h3>
<ul>
  <li>Every method takes a <code>timestamp</code> in seconds as its first argument. Timestamps never go backwards, and two calls may share one.</li>
  <li>A method that cannot do what was asked returns <code>None</code> or <code>False</code>. Nothing here raises.</li>
  <li>All money is a whole number. Balances never go negative.</li>
  <li>Account ids are opaque strings, and an id that has been used is never available again.</li>
</ul>

<p>The timestamp is not decoration. From level 3 on, time itself changes balances, so every entry point has to bring the world up to date before it does anything else.</p>
`

export const bankingSystem: Problem = {
  slug: 'banking-system',
  title: 'Banking System',
  difficulty: 'Hard',
  category: 'icf',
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
<ul>
  <li><code>create_account(timestamp, account_id)</code> returns <code>True</code>, or <code>False</code> when that id has been used before.</li>
  <li><code>deposit(timestamp, account_id, amount)</code> returns the new balance, or <code>None</code> when there is no such account.</li>
  <li><code>transfer(timestamp, source_id, target_id, amount)</code> moves money and returns the source balance afterwards. It returns <code>None</code> when either account is missing, when the two ids are the same, or when the source cannot cover the amount. A partial transfer never happens.</li>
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
<p>Returns at most <code>n</code> strings shaped <code>account_id(total)</code>, where the total is everything that has ever left that account.</p>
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
  <li><code>pay</code> withdraws the amount immediately and returns an id shaped <code>payment1</code>, numbered from 1 across the whole bank. It returns <code>None</code> when the account does not exist or cannot cover the amount. The amount counts as spending.</li>
  <li>Cashback is 2 percent of the amount, rounded down, and it is credited back exactly 86400 seconds after the payment. A cashback of zero is still a cashback.</li>
  <li><code>get_payment_status</code> returns <code>IN_PROGRESS</code> or <code>CASHBACK_RECEIVED</code>. It returns <code>None</code> when the account does not exist, the payment id does not exist, or that payment belongs to a different account.</li>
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
<p>These assessments are not testing algorithms. They are testing whether the thing you wrote in the first fifteen minutes can absorb three more requirements without a rewrite.</p>
<h3>Time is a method, not a field</h3>
<p>The cleanest way to handle level 3 is one <code>advance</code> step at the top of every entry point. It drains whatever cashback has come due and does nothing else. Every method then works with an up to date world and never has to think about scheduling again. Skipping it in a read only method like <code>top_spenders</code> or <code>get_balance</code> is the usual bug, and it only shows up in a case where nobody wrote anything for a day.</p>
<h3>The account has to be an object</h3>
<p>By level 4 an account carries a balance, a spending total, a creation time, a merge time and a history. A dictionary of dictionaries can hold all of that, but the merge is where it falls apart: five parallel structures have to be moved in step, and a payment has to find its new owner. One <code>Account</code> object, referenced by the payments, turns the merge into a few lines.</p>
<h3>Record at the due time</h3>
<p>The temptation is to credit a cashback at the timestamp of the call that noticed it. It gives the right balance now and the wrong answer to every level 4 history query. Credit it at its due time, and because a cashback is always applied at the first call on or after that second, the history stays in order.</p>
<h3>Common traps</h3>
<ul>
  <li>Letting a transfer to the same account succeed, which invents money in some implementations and loses it in others.</li>
  <li>Counting deposits or incoming transfers as spending.</li>
  <li>Freeing a merged id, so a later create wipes out the history the previous account left behind.</li>
  <li>Returning the payment status from a lookup by payment id alone, without checking the account it belongs to.</li>
  <li>Recomputing the spending total by walking a transaction log, which stops matching the moment a merge happens.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  tests: cases as TestCase[],
}
