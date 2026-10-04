import type { Problem, TestCase } from '../types'
import referencePython from './gemini-wallet-ledger.reference.py?raw'
import runnerPython from './gemini-wallet-ledger.runner.py?raw'
import starterPython from './gemini-wallet-ledger.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Build a small coin ledger on one class, <code>Ledger</code>. The requirements
come in three levels. Each level adds methods or rules to the same class.</p>

<p>Implement the following class:</p>

<pre><code>class Ledger:
    def __init__(self)</code></pre>

<p>Each level lists the methods it adds.</p>

<p class="note">Levels 1 and 2 are the core of a live round. Level 3 is
stretch: interviewers usually only talk it through. Code it afterwards for
extra practice.</p>

<p>Test your class yourself before you submit: an exact balance, one unit
short, an address nobody has used.</p>

<h3>Addresses and txids</h3>
<ul>
  <li>Addresses and transaction ids (txids) are non-empty strings without spaces. Case matters: <code>Alice</code> and <code>alice</code> are different addresses.</li>
  <li>An address that was never used has a balance of <code>"0"</code> and an empty history.</li>
</ul>

<h3>Amounts</h3>
<ul>
  <li>Every amount arrives as a string: a positive decimal with at most 8 decimal places, such as <code>"50"</code>, <code>"0.00000001"</code>, <code>"30.10"</code> or <code>"1.50000000"</code>. Input is always well formed.</li>
  <li>Use exact decimal arithmetic, <code>decimal.Decimal</code> in Python. <code>0.1 + 0.2</code> must come out as <code>0.3</code>.</li>
  <li>Every amount a method returns is a string in plain decimal form: trailing zeros removed, no exponent. <code>30.10</code> is <code>"30.1"</code>, <code>100</code> is <code>"100"</code> and never <code>"1E+2"</code>, and zero is <code>"0"</code>.</li>
</ul>

<h3>Return values</h3>
<p>No method raises an exception. A request that cannot be done returns an
error string that starts with <code>ERROR</code>, and the exact strings are
listed with each method.</p>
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
<h3>Objective</h3>
<p>Create coins, move them between addresses, and report balances and
history.</p>

<p>This level adds:</p>

<pre><code>class Ledger:
    def mint(self, txid: str, to: str, amount: str) -&gt; str
    def transfer(self, txid: str, frm: str, to: str, amount: str) -&gt; str
    def balance(self, addr: str) -&gt; str
    def history(self, addr: str) -&gt; list[str]</code></pre>

<h3>Ledger.mint(txid, to, amount)</h3>
<p>Create <code>amount</code> new coins at the address <code>to</code> and
return <code>"OK"</code>. A mint always succeeds.</p>

<h3>Ledger.transfer(txid, frm, to, amount)</h3>
<p>Move <code>amount</code> from <code>frm</code> to <code>to</code> and
return <code>"OK"</code>.</p>
<p>Requirements:</p>
<ul>
  <li>Return <code>"ERROR same address"</code> if <code>frm</code> and <code>to</code> are the same address.</li>
  <li>Otherwise return <code>"ERROR insufficient funds"</code> if the balance of <code>frm</code> is less than <code>amount</code>.</li>
  <li>The same address check comes first.</li>
  <li>A transfer that returns an error changes nothing: no balance moves and no history line is written.</li>
  <li>Sending the whole balance is valid and leaves <code>"0"</code>.</li>
</ul>

<h3>Ledger.balance(addr)</h3>
<p>Return the balance of <code>addr</code> as an amount string.</p>

<h3>Ledger.history(addr)</h3>
<p>Return the list of transactions applied to <code>addr</code>, in the order
they were applied.</p>
<ul>
  <li>Coins coming in, from a mint or a transfer in, are written <code>"txid +amount"</code>.</li>
  <li>Coins going out are written <code>"txid -amount"</code>.</li>
  <li>The amount uses the same plain decimal form as every other output. A transfer of <code>"30.10"</code> is written <code>"t3 -30.1"</code>.</li>
  <li>Requests that returned an error never appear.</li>
  <li>Return <code>[]</code> for an address with no history.</li>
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
<h3>Objective</h3>
<p>Make <code>mint</code> and <code>transfer</code> safe to retry.</p>
<p>A client that times out cannot tell whether its request went through, so
it sends the same request again with the same txid. Gemini's public API works
the same way: an order carries a <code>client_order_id</code>, and every
private request carries a nonce, so a retry cannot be applied twice.</p>

<p>This level adds no methods. It changes the rules of <code>mint</code> and
<code>transfer</code>.</p>

<h3>Replays</h3>
<ul>
  <li>If a txid was already used by the same method with the same arguments, the request is a replay. Return exactly what the first request returned and change nothing.</li>
  <li>That includes an error. A transfer that failed with <code>"ERROR insufficient funds"</code> returns the same error on replay, even if coins have arrived since.</li>
  <li>A replay writes no history line.</li>
</ul>

<h3>Conflicts</h3>
<ul>
  <li>If a txid was already used by a different method or with different arguments, return <code>"ERROR txid conflict"</code> and change nothing.</li>
  <li>The original request stays stored. A later exact replay of the original still gets the original result.</li>
  <li>A request rejected as a conflict is not stored.</li>
</ul>

<h3>Comparing requests</h3>
<ul>
  <li>Amounts are compared by value: <code>"1.5"</code>, <code>"1.50"</code> and <code>"1.50000000"</code> are the same amount.</li>
  <li>Addresses are compared exactly.</li>
  <li>Every request that reached the ledger is stored under its txid, including ones that failed with <code>"ERROR same address"</code> or <code>"ERROR insufficient funds"</code>.</li>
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
<h3>Objective</h3>
<p>Support pending withdrawals. A withdrawal first reserves funds with a hold,
and later either settles, when the funds leave, or is released, when they are
free again.</p>

<p>This level adds:</p>

<pre><code>class Ledger:
    def hold(self, txid: str, addr: str, amount: str) -&gt; str
    def settle(self, txid: str) -&gt; str
    def release(self, txid: str) -&gt; str
    def available(self, addr: str) -&gt; str</code></pre>

<h3>Available balance</h3>
<ul>
  <li>The available balance of an address is its balance minus the sum of its active holds.</li>
  <li>From this level on, <code>transfer</code> and <code>hold</code> both check the available balance, not the total. A transfer for more than the available balance returns <code>"ERROR insufficient funds"</code>.</li>
  <li><code>balance</code> still returns the total balance, holds included.</li>
</ul>

<h3>Ledger.hold(txid, addr, amount)</h3>
<p>Reserve <code>amount</code> on <code>addr</code> and return
<code>"OK"</code>.</p>
<p>Requirements:</p>
<ul>
  <li>Return <code>"ERROR insufficient funds"</code> if the available balance of <code>addr</code> is less than <code>amount</code>.</li>
  <li>A hold does not change the balance and does not write a history line.</li>
  <li>Hold txids follow the level 2 replay and conflict rules, and share one txid space with <code>mint</code> and <code>transfer</code>.</li>
  <li>Replaying a hold after it was settled or released returns its original <code>"OK"</code> and creates nothing.</li>
</ul>

<h3>Ledger.settle(txid)</h3>
<p>Complete the active hold with this txid and return <code>"OK"</code>. The
held amount leaves the system: the balance drops by it, the hold is removed,
and the address's history gets <code>"txid -amount"</code> at that point.</p>

<h3>Ledger.release(txid)</h3>
<p>Cancel the active hold with this txid and return <code>"OK"</code>. The
funds are available again. No history line is written.</p>

<h3>Errors for settle and release</h3>
<ul>
  <li>Return <code>"ERROR unknown hold"</code> if <code>txid</code> is not an active hold: never used, a hold that failed, a mint or a transfer, or a hold already settled or released.</li>
  <li><code>settle</code> and <code>release</code> are not keyed by txid the way requests are. They name the hold's txid, so a second <code>settle</code> of the same hold returns <code>"ERROR unknown hold"</code>.</li>
</ul>

<h3>Ledger.available(addr)</h3>
<p>Return the available balance of <code>addr</code> as an amount string.</p>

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
  loadTests: () =>
    import('./gemini-wallet-ledger.tests.json').then((module) => module.default as TestCase[]),
}
