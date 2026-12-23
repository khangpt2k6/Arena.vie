import type { Problem } from '../types'
import { testsFrom } from '../tests'
import referencePython from './gemini-wallet-ledger.reference.py?raw'
import runnerPython from './gemini-wallet-ledger.runner.py?raw'
import starterPython from './gemini-wallet-ledger.starter.py?raw'

const description = `
<h3>Your task</h3>
<p>Build <code>Ledger</code> to track coin balances and transaction history. Later levels make retries safe and add temporary holds for withdrawals.</p>
<h3>Addresses, ids, and amounts</h3>
<ul>
<li>Addresses and transaction ids (txids) are non-empty strings without spaces and are case sensitive. An unused address has balance <code>"0"</code> and history <code>[]</code>.</li>
<li>Amounts are valid positive decimal strings with at most 8 decimal places. Use exact arithmetic, such as <code>Decimal</code>, so 0.1 + 0.2 is exactly 0.3.</li>
<li>Return amounts as plain decimal strings, removing trailing zeros and the unused decimal point. For example: <code>"30.1"</code>, <code>"100"</code>, and <code>"0"</code>. Never use exponent notation.</li>
<li>No method raises exceptions. Rejected requests return the specified error string.</li>
</ul>
<pre><code>class Ledger:
    def __init__(self)</code></pre>
<p>Each level builds on the earlier levels. Implement the public methods shown in the starter; helper classes and internal structure are your choice.</p>
<p class="note">Levels 1 and 2 are the core. Level 3 is a stretch level.</p>
`

const source = `
<p>From 2017 to 2023 Gemini's backend take-home was the Jobcoin mixer, built on
a tiny ledger API. Addresses were arbitrary strings, amounts were sent as
strings to preserve precision, and a transfer without enough coins came back as
<code>422 Insufficient Funds</code>. One 2021 candidate was turned down because
the "tests were not enough". Gemini's Money team owns the ledger behind every
balance on the exchange. This problem is the live coding sized version of that
ledger.</p>
`

export const geminiWalletLedger: Problem = {
  slug: 'gemini-wallet-ledger',
  title: 'Wallet Ledger: Idempotency and Holds',
  difficulty: 'Medium',
  companies: ['gemini'],
  budgetMinutes: 35,
  category: 'icf',
  group: 'simulation',
  topics: ['Simulation', 'Idempotency', 'Decimal arithmetic'],
  oopFocus: [
    'Give each address an account object that owns its balance and history',
    'Route every keyed request through one replay check instead of copying it into each method',
    'Keep balances as running totals so no query has to rescan the past',
  ],
  summary:
    'A three level coin ledger from the Gemini interview loop: mint and transfer with exact decimals, idempotent retries keyed by txid, then holds that reserve funds before they settle.',
  description,
  source,
  levels: [
    {
      level: 1,
      minutes: 20,
      title: 'Mint, transfer, balance',
      goal: 'Move coins between addresses',
      description: 'Exact decimals and a history per address.',
      statement: `
<h3>Your task</h3>
<p>Create coins, transfer them, and report each address's balance and history. Transaction ids are unique at this level.</p>
<pre><code>class Ledger:
    def mint(self, txid: str, to: str, amount: str) -&gt; str
    def transfer(self, txid: str, frm: str, to: str, amount: str) -&gt; str
    def balance(self, addr: str) -&gt; str
    def history(self, addr: str) -&gt; list[str]</code></pre>
<h3>Methods</h3>
<ul>
<li><code>mint(txid, to, amount)</code>: add new coins to the address and return <code>"OK"</code>. A mint always succeeds.</li>
<li><code>transfer(txid, frm, to, amount)</code>: move coins and return <code>"OK"</code>. Equal addresses return <code>"ERROR same address"</code>. Otherwise insufficient balance returns <code>"ERROR insufficient funds"</code>. A rejected transfer changes neither balances nor history.</li>
<li><code>balance(addr)</code>: return the total balance as an amount string. Sending the whole balance leaves <code>"0"</code>.</li>
<li><code>history(addr)</code>: return entries in application order. Incoming coins use <code>"txid +amount"</code>; outgoing coins use <code>"txid -amount"</code>. Format amounts as above. Failed requests leave no entry.</li>
</ul>
<h3>Scale</h3>
<ul>
<li>Tests may send tens of thousands of requests while repeatedly checking balances.</li>
</ul>
<h3>Constraints</h3>
<ul>
  <li>In level 1 tests every txid is unique.</li>
  <li>The largest test sends tens of thousands of requests and reads balances throughout.</li>
</ul>
<h3>Example</h3>
<pre><code>ledger = Ledger()

ledger.mint("t1", "alice", "50")                  # "OK"
ledger.mint("t2", "bob", "0.5")                   # "OK"
ledger.transfer("t3", "alice", "bob", "30.10")    # "OK"
ledger.transfer("t4", "bob", "carol", "100")      # "ERROR insufficient funds"
ledger.transfer("t5", "bob", "bob", "1")          # "ERROR same address"
ledger.balance("alice")                           # "19.9"
ledger.balance("bob")                             # "30.6"
ledger.balance("carol")                           # "0"
ledger.history("alice")                           # ["t1 +50", "t3 -30.1"]
ledger.history("carol")                           # []</code></pre>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'Idempotent requests',
      goal: 'Make a retry safe',
      description: 'The same txid twice must never move money twice.',
      statement: `
<h3>Your task</h3>
<p>Make mint and transfer safe to retry by remembering the first request and its result for each transaction id. No new methods are added.</p>
<h3>Replay rules</h3>
<ul>
<li>Same txid, same method, same arguments: return the first result without applying anything again or adding history. Remember failures too, even if the request would succeed now.</li>
<li>Same txid but a different method or arguments: return <code>"ERROR txid conflict"</code> and change nothing. Keep the original request so it can still be replayed.</li>
<li>Compare amounts by numeric value: <code>"1.5"</code> and <code>"1.50"</code> are equal. Compare addresses exactly. A conflict does not replace the stored original.</li>
</ul>
<h3>Constraints</h3>
<ul>
  <li>Level 2 tests only call the level 1 methods.</li>
</ul>
<h3>Example</h3>
<pre><code>ledger = Ledger()

ledger.mint("m1", "alice", "10")                  # "OK"
ledger.transfer("p1", "alice", "bob", "25")       # "ERROR insufficient funds"
ledger.mint("m2", "alice", "20")                  # "OK"
ledger.transfer("p1", "alice", "bob", "25")       # "ERROR insufficient funds"  (replay)
ledger.transfer("p2", "alice", "bob", "25")       # "OK"
ledger.transfer("p2", "alice", "bob", "25.00")    # "OK"  (replay, nothing moves)
ledger.transfer("p2", "alice", "bob", "26")       # "ERROR txid conflict"
ledger.mint("p2", "alice", "25")                  # "ERROR txid conflict"
ledger.balance("alice")                           # "5"
ledger.balance("bob")                             # "25"
ledger.history("bob")                             # ["p2 +25"]</code></pre>
`,
    },
    {
      level: 3,
      minutes: 20,
      stretch: true,
      title: 'Holds',
      goal: 'Reserve funds before they leave',
      description: 'A pending withdrawal that completes or is cancelled later.',
      statement: `
<h3>Your task</h3>
<p>Stretch: reserve coins for a pending withdrawal, then either settle it or release the reservation.</p>
<pre><code>class Ledger:
    def hold(self, txid: str, addr: str, amount: str) -&gt; str
    def settle(self, txid: str) -&gt; str
    def release(self, txid: str) -&gt; str
    def available(self, addr: str) -&gt; str</code></pre>
<h3>Available balance</h3>
<ul>
<li>Available balance is total balance minus active holds. Both transfer and hold now check this amount. The existing balance method still includes held coins.</li>
<li>Holds do not change total balance or history until settled. Tests may keep thousands of holds active while reading available balances.</li>
</ul>
<h3>New methods</h3>
<ul>
<li><code>hold(txid, addr, amount)</code>: reserve coins and return <code>"OK"</code>, or <code>"ERROR insufficient funds"</code> unchanged. It shares the txid space and replay/conflict rules with mint and transfer. Replaying a completed hold never creates a new one.</li>
<li><code>settle(txid)</code>: complete an active hold, deduct its amount from total balance, remove it, and append <code>"txid -amount"</code> to history. Return <code>"OK"</code>.</li>
<li><code>release(txid)</code>: remove an active hold without changing balance or history and return <code>"OK"</code>.</li>
<li>Settle and release return <code>"ERROR unknown hold"</code> unless that txid names an active successful hold. They name the hold rather than create retryable requests; repeating either after completion returns this error.</li>
<li><code>available(addr)</code>: return the available balance as an amount string.</li>
</ul>
<h3>Constraints</h3>
<ul>
  <li>The largest test keeps thousands of holds open at once and asks for available balances throughout.</li>
</ul>
<h3>Example</h3>
<pre><code>ledger = Ledger()

ledger.mint("m1", "alice", "100")                 # "OK"
ledger.hold("w1", "alice", "70")                  # "OK"
ledger.balance("alice")                           # "100"
ledger.available("alice")                         # "30"
ledger.transfer("t1", "alice", "bob", "50")       # "ERROR insufficient funds"
ledger.release("w1")                              # "OK"
ledger.transfer("t2", "alice", "bob", "50")       # "OK"
ledger.hold("w2", "alice", "40")                  # "OK"
ledger.settle("w2")                               # "OK"
ledger.settle("w2")                               # "ERROR unknown hold"
ledger.balance("alice")                           # "10"
ledger.available("alice")                         # "10"
ledger.history("alice")                           # ["m1 +100", "t2 -50", "w2 -40"]</code></pre>
`,
    },
  ],
  hints: [
    'Parse every amount with Decimal once, at the top of the method. Strings in, Decimal inside, strings out.',
    'format(d.normalize(), "f") prints a Decimal without trailing zeros and without an exponent. normalize() on its own turns 100 into 1E+2.',
    'Store a running balance per address. Summing the history on every balance call is correct and far too slow for the big test.',
    'For level 2, keep one table from txid to (request key, result). Build the key from the method name and the arguments, with the amount as a Decimal so 1.5 and 1.50 compare equal.',
    'Store the result of a failed request too, and do not store a conflict. Then one helper wrapped around mint, transfer and hold covers every replay rule.',
    'For level 3, keep a running sum of active holds per address next to the balance, and a table of active holds by txid. Settle and release pop from that table.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>What does a failed request leave behind?</strong> Nothing in the balances or the history. In level 2 it does leave its result in the txid table, which is the whole point of an idempotency key.</li>
  <li><strong>Which check comes first in a transfer?</strong> Same address, then funds. Ask, because a transfer to yourself with no funds is the case that tells the two orders apart.</li>
  <li><strong>Is 1.50 the same amount as 1.5?</strong> Yes for comparing requests, and both print as <code>1.5</code>.</li>
  <li><strong>Does a replayed failure get a second chance?</strong> No. The client asked the same question and gets the same answer.</li>
  <li><strong>Does a conflict overwrite the original?</strong> No. Otherwise a buggy client could rewrite history by reusing a txid.</li>
</ul>

<h3>The data model</h3>
<table>
  <tr><th>Class</th><th>Owns</th><th>Answers</th></tr>
  <tr><td>Account</td><td>total balance, sum of active holds, history lines</td><td>what can I spend, credit me, debit me</td></tr>
  <tr><td>Hold</td><td>the account it reserves on, the amount</td><td>how much to give back or take out</td></tr>
  <tr><td>Ledger</td><td>accounts by address, the txid table, active holds by txid</td><td>the public API and the replay rule</td></tr>
</table>
<p>Say this out loud before you code. The interviewer is listening for what is
stored per address, per txid and per hold, and for the word Decimal.</p>

<h3>The code that carries the idea</h3>
<pre><code>def format_amount(amount):
    if amount == 0:
        return "0"
    return format(amount.normalize(), "f")      # never 1E+2, never 30.10


def _once(self, txid, key, apply):
    previous = self._seen.get(txid)
    if previous is not None:
        return previous[1] if previous[0] == key else "ERROR txid conflict"
    outcome = apply()
    self._seen[txid] = (key, outcome)           # failures are stored too
    return outcome


def transfer(self, txid, frm, to, amount):
    value = Decimal(amount)

    def apply():
        if frm == to:
            return "ERROR same address"
        source = self._account(frm)
        if source.available() &lt; value:
            return "ERROR insufficient funds"
        source.debit(txid, value)
        self._account(to).credit(txid, value)
        return "OK"

    return self._once(txid, ("TRANSFER", frm, to, value), apply)</code></pre>
<ul>
  <li>The key holds the amount as a <code>Decimal</code>. <code>Decimal("1.5") == Decimal("1.50")</code> is true, and so is their hash, so the tuple compares by value. In Java, <code>BigDecimal.equals</code> includes the scale and gets this wrong; compare with <code>compareTo</code> or key on <code>stripTrailingZeros()</code>.</li>
  <li><code>hold</code> goes through the same <code>_once</code>. <code>settle</code> and <code>release</code> do not: they pop from the active holds table, so a double settle, a settle after a release and a settle of a mint all fall out as <code>"ERROR unknown hold"</code> with no special cases.</li>
  <li>Level 3 changes one line of <code>transfer</code>: it asks the account for its available balance. That works because the check was written as a question to the account from the start.</li>
</ul>

<h3>Complexity</h3>
<ul>
  <li><code>mint</code>, <code>transfer</code>, <code>hold</code>, <code>settle</code>, <code>release</code>: O(1) dictionary work plus the cost of parsing and formatting the amount.</li>
  <li><code>balance</code> and <code>available</code>: O(1), because both totals are kept as running sums.</li>
  <li><code>history</code>: O(h) in the lines returned.</li>
  <li>Memory: O(n) in the requests seen, for the txid table and the history.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Floats anywhere. <code>0.1 + 0.2</code> prints <code>0.30000000000000004</code>.</li>
  <li>Printing <code>1E+2</code>, <code>0E-8</code> or <code>30.10</code>.</li>
  <li>Writing a history line or moving one side of a transfer before the funds check.</li>
  <li>Not storing failed requests, so a retried failure succeeds once coins arrive.</li>
  <li>Comparing amounts as strings, so <code>"1.50"</code> after <code>"1.5"</code> is reported as a conflict.</li>
  <li>Letting a conflicting request replace the stored original.</li>
  <li>Checking the total balance instead of the available balance once holds exist.</li>
  <li>Summing history for every balance, or scanning every open hold for every available balance. The scale cases time out on both.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Concurrency.</strong> One lock per account, and a transfer takes both locks in a fixed order, by address, so two opposite transfers cannot deadlock. The txid check and the apply must be one atomic step, for example a unique constraint on the txid inside the same database transaction as the balance update.</li>
  <li><strong>Double entry.</strong> Model every movement as a debit and a matching credit. A mint debits an issuance account instead of coming from nowhere, and a settle credits an external withdrawal account. The sum over all accounts is always zero, which makes audits simple.</li>
  <li><strong>Cached balance or derived balance.</strong> The journal is the source of truth. A cached balance is fast to read but has to change in the same transaction as the journal, and a periodic job can recompute balances from the journal to catch drift.</li>
  <li><strong>Key lifetime.</strong> Idempotency keys cannot be kept forever. Real systems expire them after a window and scope them per client.</li>
  <li><strong>Holds that never settle.</strong> Give a hold an expiry and release it automatically.</li>
  <li><strong>Precision.</strong> Python's default Decimal context keeps 28 significant digits. Exchanges usually store integer base units instead, for example 1 unit = 0.00000001.</li>
</ul>
`,
  classMap: {
    nodes: [
      {
        name: 'Ledger',
        owns: ['accounts by address', 'the result of every txid', 'active holds by txid'],
        answers: ['is this txid a replay or a conflict', 'is this an active hold'],
      },
      {
        name: 'Hold',
        owns: ['the reserved amount', 'the account it reserves on'],
        answers: ['how much to free or take out'],
      },
      {
        name: 'Account',
        owns: ['its total balance', 'the sum of its active holds', 'its history'],
        answers: ['how much can I spend', 'what happened to me, in order'],
      },
    ],
    edges: [
      { from: 'Ledger', to: 'Account', label: 'owns n' },
      { from: 'Ledger', to: 'Hold', label: 'owns n' },
      { from: 'Hold', to: 'Account', label: 'reserves on 1' },
    ],
    flows: {
      mint: ['Ledger', 'Account'],
      transfer: ['Ledger', 'Account'],
      hold: ['Ledger', 'Account'],
      settle: ['Ledger', 'Hold', 'Account'],
      release: ['Ledger', 'Hold', 'Account'],
    },
  },
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: testsFrom('gemini-wallet-ledger'),
}
